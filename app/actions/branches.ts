'use server';

/**
 * Server Actions for branch management (Phase 2 / Phase 9 admin).
 *
 * Access rules:
 *   - Reading branches: any signed-in user (the client forms need the list).
 *   - Creating / editing / deleting: manager or above.
 *   - Creating a SECOND branch requires the `multi_branch_management`
 *     feature (Enterprise). Every org gets one branch on signup, and editing
 *     that one is not a paid feature — you shouldn't have to upgrade to fix a
 *     typo in your own address.
 *
 * Two invariants this file owns, because the schema can't express them:
 *   1. Exactly one branch is `is_main_branch` at a time.
 *   2. The main branch cannot be deleted while other branches exist — there
 *      would be nowhere sensible to fall back to.
 */

import 'server-only';
import { revalidatePath } from 'next/cache';
import { requireRole } from '@/lib/auth/rbac';
import { getCurrentTier } from '@/lib/auth/tier';
import { hasFeature } from '@/lib/features/check';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { branchSchema, type BranchInput } from '@/lib/validations/branches';
import type { AuthActionResult } from '@/types/auth';
import type { BranchDetail } from '@/types/branches';

/**
 * Branches for the current org, main first then alphabetical, each with a
 * count of the clients and staff assigned to it. The counts drive the
 * "12 clients would be unassigned" warning on delete.
 */
export async function getBranches(): Promise<BranchDetail[]> {
  const ctx = await requireRole('carer');
  const supabase = createClient();

  const [branchesResp, clientsResp, staffResp] = await Promise.all([
    supabase
      .from('branches')
      .select('id, name, address, phone, cqc_location_id, is_main_branch, created_at')
      .eq('organisation_id', ctx.organisationId)
      .order('is_main_branch', { ascending: false })
      .order('name', { ascending: true }),
    supabase
      .from('service_users')
      .select('branch_id')
      .eq('organisation_id', ctx.organisationId),
    supabase.from('users').select('branch_id').eq('organisation_id', ctx.organisationId),
  ]);

  const clientCounts = countByBranch(clientsResp.data);
  const staffCounts = countByBranch(staffResp.data);

  return (branchesResp.data ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    address: b.address,
    phone: b.phone,
    cqcLocationId: b.cqc_location_id,
    isMain: b.is_main_branch,
    createdAt: b.created_at,
    clientCount: clientCounts.get(b.id) ?? 0,
    staffCount: staffCounts.get(b.id) ?? 0,
  }));
}

function countByBranch(rows: Array<{ branch_id: string | null }> | null): Map<string, number> {
  const counts = new Map<string, number>();
  for (const row of rows ?? []) {
    if (!row.branch_id) continue;
    counts.set(row.branch_id, (counts.get(row.branch_id) ?? 0) + 1);
  }
  return counts;
}

export async function createBranch(
  input: BranchInput,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const supabase = createClient();

  const parsed = branchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Check the highlighted fields',
    };
  }
  const branch = parsed.data;

  // Gate the second branch, not the first.
  const { count: existingCount, error: countError } = await supabase
    .from('branches')
    .select('id', { count: 'exact', head: true })
    .eq('organisation_id', ctx.organisationId);

  if (countError) {
    console.error('[branches.createBranch] count', countError);
    return { ok: false, error: 'Could not add branch. Please try again.' };
  }

  if ((existingCount ?? 0) >= 1) {
    const tier = (await getCurrentTier()) ?? 'basic';
    if (!hasFeature(tier, 'multi_branch_management')) {
      return {
        ok: false,
        error: 'Multiple branches are an Enterprise feature. Upgrade to add another location.',
      };
    }
  }

  // First branch of a brand-new org is the main one whether they ticked it
  // or not — an org with no main branch would break the branch selector.
  const shouldBeMain = branch.isMain || (existingCount ?? 0) === 0;
  if (shouldBeMain) {
    await demoteCurrentMain(supabase, ctx.organisationId);
  }

  const { data, error } = await supabase
    .from('branches')
    .insert({
      organisation_id: ctx.organisationId,
      name: branch.name,
      address: branch.address,
      phone: branch.phone,
      cqc_location_id: branch.cqcLocationId,
      is_main_branch: shouldBeMain,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[branches.createBranch]', error);
    return { ok: false, error: 'Could not add branch. Please try again.' };
  }

  await logBranchAudit(supabase, ctx.organisationId, ctx.userId, 'INSERT', data.id);
  revalidateBranchViews();
  return { ok: true, data: { id: data.id } };
}

export async function updateBranch(
  id: string,
  input: BranchInput,
): Promise<AuthActionResult> {
  const ctx = await requireRole('manager');
  const supabase = createClient();

  const parsed = branchSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'Check the highlighted fields',
    };
  }
  const branch = parsed.data;

  const { data: existing, error: readError } = await supabase
    .from('branches')
    .select('id, is_main_branch')
    .eq('id', id)
    .single();

  if (readError || !existing) {
    return { ok: false, error: 'That branch no longer exists' };
  }

  // Promoting this branch to main demotes the incumbent. Demoting the current
  // main directly is refused — the org would be left without one.
  if (branch.isMain && !existing.is_main_branch) {
    await demoteCurrentMain(supabase, ctx.organisationId);
  }
  const isMain = existing.is_main_branch ? true : branch.isMain;

  const { error } = await supabase
    .from('branches')
    .update({
      name: branch.name,
      address: branch.address,
      phone: branch.phone,
      cqc_location_id: branch.cqcLocationId,
      is_main_branch: isMain,
    })
    .eq('id', id);

  if (error) {
    console.error('[branches.updateBranch]', error);
    return { ok: false, error: 'Could not save changes. Please try again.' };
  }

  await logBranchAudit(supabase, ctx.organisationId, ctx.userId, 'UPDATE', id);
  revalidateBranchViews();
  return { ok: true };
}

export async function deleteBranch(id: string): Promise<AuthActionResult> {
  const ctx = await requireRole('manager');
  const supabase = createClient();

  const { data: branches, error: readError } = await supabase
    .from('branches')
    .select('id, is_main_branch')
    .eq('organisation_id', ctx.organisationId);

  if (readError || !branches) {
    return { ok: false, error: 'Could not remove branch. Please try again.' };
  }

  const target = branches.find((b) => b.id === id);
  if (!target) {
    return { ok: false, error: 'That branch no longer exists' };
  }
  if (target.is_main_branch && branches.length > 1) {
    return {
      ok: false,
      error: 'Make another branch the main one before removing this branch.',
    };
  }
  if (branches.length === 1) {
    return { ok: false, error: 'Your agency needs at least one branch.' };
  }

  // service_users.branch_id and users.branch_id are both ON DELETE SET NULL,
  // so clients and staff survive — they just become unassigned.
  const { error } = await supabase.from('branches').delete().eq('id', id);
  if (error) {
    console.error('[branches.deleteBranch]', error);
    return { ok: false, error: 'Could not remove branch. Please try again.' };
  }

  await logBranchAudit(supabase, ctx.organisationId, ctx.userId, 'DELETE', id);
  revalidateBranchViews();
  return { ok: true };
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

async function demoteCurrentMain(
  supabase: ReturnType<typeof createClient>,
  organisationId: string,
): Promise<void> {
  const { error } = await supabase
    .from('branches')
    .update({ is_main_branch: false })
    .eq('organisation_id', organisationId)
    .eq('is_main_branch', true);
  if (error) console.error('[branches.demoteCurrentMain]', error);
}

async function logBranchAudit(
  _supabase: ReturnType<typeof createClient>,
  organisationId: string,
  userId: string,
  action: 'INSERT' | 'UPDATE' | 'DELETE',
  branchId: string,
): Promise<void> {
  // Admin client — `audit_logs` is append-only (SELECT policy only).
  const { error } = await createAdminClient().from('audit_logs').insert({
    organisation_id: organisationId,
    user_id: userId,
    action,
    entity_type: 'branch',
    entity_id: branchId,
  });
  if (error) console.error('[branches.logBranchAudit]', error);
}

/** Branch changes show up in the selector, the client filters and the wizard. */
function revalidateBranchViews(): void {
  revalidatePath('/dashboard/settings/branches');
  revalidatePath('/dashboard/clients');
  revalidatePath('/dashboard/clients/new');
  revalidatePath('/dashboard');
}
