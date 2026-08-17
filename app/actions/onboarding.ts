'use server';

/**
 * Server Actions for the post-signup onboarding wizard.
 *
 * Each action:
 *   1. Re-validates with the matching Zod schema (never trust the client).
 *   2. Reads the active session via `requireUser()` so RLS / admin-client
 *      decisions are made on the server's view of the world.
 *   3. Writes ONLY the columns owned by its step — no cross-step leakage.
 *   4. Returns `{ ok: true } | { ok: false, error, fieldErrors }` so client
 *      forms can surface inline messages without throwing.
 *
 * The wizard's "save-as-you-go" UX needs every step to be idempotent: calling
 * `saveOrganisationDetails` twice with the same payload must produce the same
 * end state, so we always use UPSERT-style queries and never assume the row
 * is fresh.
 */

import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { ZodError } from 'zod';
import { requireUser } from '@/lib/auth/rbac';
import { createAdminClient } from '@/lib/supabase/admin';
import { publicEnv } from '@/lib/env';
import {
  organisationDetailsSchema,
  firstBranchSchema,
  registeredManagerSchema,
  inviteTeamSchema,
  type TeamInviteInput,
} from '@/lib/validations/onboarding';
import type { AuthActionResult } from '@/types/auth';

// ===========================================================================
// Helpers
// ===========================================================================

function fieldErrorsFromZod(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

interface InviteOutcome {
  email: string;
  status: 'invited' | 'skipped_existing' | 'error';
  error?: string;
}

// ===========================================================================
// Step 1: Organisation details
// ===========================================================================

export async function saveOrganisationDetails(
  formData: FormData,
): Promise<AuthActionResult> {
  const ctx = await requireUser();

  const parsed = organisationDetailsSchema.safeParse({
    name: formData.get('name'),
    orgType: formData.get('orgType'),
    cqcLocationId: formData.get('cqcLocationId') ?? '',
    phone: formData.get('phone'),
    address: formData.get('address'),
    logoUrl: formData.get('logoUrl') ?? '',
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  const admin = createAdminClient();
  const { error } = await admin
    .from('organisations')
    .update({
      name: input.name,
      org_type: input.orgType,
      cqc_location_id: input.cqcLocationId,
      phone: input.phone,
      address: input.address,
      logo_url: input.logoUrl,
    })
    .eq('id', ctx.organisationId);

  if (error) {
    console.error('[onboarding.saveOrganisationDetails]', error);
    return { ok: false, error: 'Could not save your details. Please try again.' };
  }

  revalidatePath('/onboarding');
  return { ok: true };
}

// ===========================================================================
// Step 2: First branch
// ===========================================================================

export async function saveFirstBranch(formData: FormData): Promise<AuthActionResult> {
  const ctx = await requireUser();

  const parsed = firstBranchSchema.safeParse({
    name: formData.get('name'),
    address: formData.get('address'),
    phone: formData.get('phone'),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;
  const admin = createAdminClient();

  // The signup action already created an `is_main_branch=true` row for every
  // new org. Find it; if for any reason it's missing (data drift, manual
  // tampering), create one — `is_main_branch` is always locked to true here.
  const { data: existing } = await admin
    .from('branches')
    .select('id')
    .eq('organisation_id', ctx.organisationId)
    .eq('is_main_branch', true)
    .maybeSingle();

  if (existing) {
    const { error } = await admin
      .from('branches')
      .update({
        name: input.name,
        address: input.address,
        phone: input.phone,
      })
      .eq('id', existing.id);

    if (error) {
      console.error('[onboarding.saveFirstBranch] update', error);
      return { ok: false, error: 'Could not save the branch. Please try again.' };
    }
  } else {
    const { error } = await admin.from('branches').insert({
      organisation_id: ctx.organisationId,
      name: input.name,
      address: input.address,
      phone: input.phone,
      is_main_branch: true,
    });

    if (error) {
      console.error('[onboarding.saveFirstBranch] insert', error);
      return { ok: false, error: 'Could not create the branch. Please try again.' };
    }
  }

  revalidatePath('/onboarding');
  return { ok: true };
}

// ===========================================================================
// Step 3: Registered manager
// ===========================================================================

export async function saveRegisteredManager(formData: FormData): Promise<AuthActionResult> {
  const ctx = await requireUser();

  const parsed = registeredManagerSchema.safeParse({
    iAmRegisteredManager: formData.get('iAmRegisteredManager') === 'true',
    rmFirstName: formData.get('rmFirstName') ?? '',
    rmLastName: formData.get('rmLastName') ?? '',
    rmEmail: formData.get('rmEmail') ?? '',
    rmPhone: formData.get('rmPhone') ?? '',
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;
  const admin = createAdminClient();

  // Case A — admin is the registered manager. Make sure the FK points to
  // them (signup already does this, but the wizard might be re-run).
  if (input.iAmRegisteredManager) {
    const { error } = await admin
      .from('organisations')
      .update({ registered_manager: ctx.userId })
      .eq('id', ctx.organisationId);

    if (error) {
      console.error('[onboarding.saveRegisteredManager] self', error);
      return { ok: false, error: 'Could not save the registered manager. Please try again.' };
    }
    return { ok: true };
  }

  // Case B — someone else. Invite them as a manager and stamp the FK to
  // their auth user id. If they're already in public.users, just reuse them.
  const rmEmail = input.rmEmail as string;

  const { data: existingUser } = await admin
    .from('users')
    .select('id, organisation_id, role')
    .eq('email', rmEmail)
    .maybeSingle();

  let rmAuthId: string | null = null;

  if (existingUser) {
    if (existingUser.organisation_id !== ctx.organisationId) {
      return {
        ok: false,
        error: 'That email is already registered with a different agency.',
      };
    }
    rmAuthId = existingUser.id;
    if (existingUser.role !== 'manager' && existingUser.role !== 'admin') {
      await admin.from('users').update({ role: 'manager' }).eq('id', existingUser.id);
    }
  } else {
    const { data: invite, error: inviteError } = await admin.auth.admin.inviteUserByEmail(rmEmail, {
      data: { first_name: input.rmFirstName, last_name: input.rmLastName },
      redirectTo: `${publicEnv.NEXT_PUBLIC_APP_URL}/auth/callback`,
    });
    if (inviteError || !invite.user) {
      console.error('[onboarding.saveRegisteredManager] invite', inviteError);
      return { ok: false, error: 'Could not send the invite email. Please try again.' };
    }
    rmAuthId = invite.user.id;

    // Find the main branch so we can attach this user to it.
    const { data: branch } = await admin
      .from('branches')
      .select('id')
      .eq('organisation_id', ctx.organisationId)
      .eq('is_main_branch', true)
      .maybeSingle();

    const { error: userError } = await admin.from('users').insert({
      id: invite.user.id,
      organisation_id: ctx.organisationId,
      branch_id: branch?.id ?? null,
      email: rmEmail,
      first_name: input.rmFirstName as string,
      last_name: input.rmLastName as string,
      role: 'manager',
      phone: input.rmPhone,
      is_active: true,
      is_archive: false,
    });
    if (userError) {
      console.error('[onboarding.saveRegisteredManager] user insert', userError);
      // Best-effort cleanup so the email can be re-tried.
      await admin.auth.admin.deleteUser(invite.user.id).catch(() => {});
      return { ok: false, error: 'Could not create the manager record. Please try again.' };
    }
  }

  const { error: orgError } = await admin
    .from('organisations')
    .update({ registered_manager: rmAuthId })
    .eq('id', ctx.organisationId);

  if (orgError) {
    console.error('[onboarding.saveRegisteredManager] org update', orgError);
    return { ok: false, error: 'Could not update the organisation. Please try again.' };
  }

  return { ok: true };
}

// ===========================================================================
// Step 4: Invite team
// ===========================================================================

export async function inviteTeamMembers(
  members: TeamInviteInput[],
): Promise<AuthActionResult<{ outcomes: InviteOutcome[] }>> {
  const ctx = await requireUser();

  const parsed = inviteTeamSchema.safeParse({ members });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const admin = createAdminClient();

  // Pin everyone to the main branch — onboarding doesn't ask for branch
  // assignment yet; the agency can move people in Module 8 later.
  const { data: branch } = await admin
    .from('branches')
    .select('id')
    .eq('organisation_id', ctx.organisationId)
    .eq('is_main_branch', true)
    .maybeSingle();

  const outcomes: InviteOutcome[] = [];

  for (const m of parsed.data.members) {
    try {
      const { data: existing } = await admin
        .from('users')
        .select('id, organisation_id')
        .eq('email', m.email)
        .maybeSingle();

      if (existing) {
        outcomes.push({ email: m.email, status: 'skipped_existing' });
        continue;
      }

      const { data: invite, error: inviteError } = await admin.auth.admin.inviteUserByEmail(
        m.email,
        { redirectTo: `${publicEnv.NEXT_PUBLIC_APP_URL}/auth/callback` },
      );
      if (inviteError || !invite.user) {
        outcomes.push({
          email: m.email,
          status: 'error',
          error: inviteError?.message ?? 'invite failed',
        });
        continue;
      }

      const { error: userError } = await admin.from('users').insert({
        id: invite.user.id,
        organisation_id: ctx.organisationId,
        branch_id: branch?.id ?? null,
        email: m.email,
        first_name: null,
        last_name: null,
        role: m.role,
        is_active: true,
        is_archive: false,
      });
      if (userError) {
        await admin.auth.admin.deleteUser(invite.user.id).catch(() => {});
        outcomes.push({ email: m.email, status: 'error', error: userError.message });
        continue;
      }

      outcomes.push({ email: m.email, status: 'invited' });
    } catch (err) {
      outcomes.push({
        email: m.email,
        status: 'error',
        error: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  return { ok: true, data: { outcomes } };
}

// ===========================================================================
// Step 5: Complete
// ===========================================================================

export async function completeOnboarding(): Promise<void> {
  const ctx = await requireUser();
  const admin = createAdminClient();

  const { error } = await admin
    .from('organisations')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', ctx.organisationId);

  if (error) {
    console.error('[onboarding.completeOnboarding]', error);
    // If we can't write the timestamp the user is stuck — surface a hard
    // error rather than silently looping them back to /onboarding.
    throw new Error('Could not mark onboarding as complete. Please refresh and try again.');
  }

  revalidatePath('/', 'layout');
  redirect('/dashboard');
}
