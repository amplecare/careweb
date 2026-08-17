'use server';

/**
 * Server Actions for tags & categorisation (Phase 2).
 *
 * Tags live in one polymorphic table (`entity_type` + `entity_id`), so the
 * same actions will serve staff, visits and documents later without a schema
 * change. Today only `service_user` is wired up.
 *
 * Same contract as the client actions: `requireUser()` for org context, Zod
 * re-validation server-side, RLS-bound cookie client (nothing here is
 * privileged), and an `audit_logs` row for every mutation — a tag like
 * "safeguarding" or "DoLS" is care-relevant metadata, so CQC will expect to
 * see who added it and when.
 */

import 'server-only';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { MAX_TAGS_PER_ENTITY, tagKey, tagSchema } from '@/lib/validations/tags';
import type { AuthActionResult } from '@/types/auth';
import type { EntityTag } from '@/types/clients';

/** The only entity wired up so far. Kept as a constant to avoid typos. */
const SERVICE_USER = 'service_user';

/** Tags for one client, oldest first so the list order is stable as you add. */
export async function getClientTags(serviceUserId: string): Promise<EntityTag[]> {
  await requireUser();
  const supabase = createClient();

  const { data, error } = await supabase
    .from('tags')
    .select('id, tag, created_at, created_by')
    .eq('entity_type', SERVICE_USER)
    .eq('entity_id', serviceUserId)
    .order('created_at', { ascending: true });

  if (error) {
    console.error('[tags.getClientTags]', error);
    return [];
  }
  return (data ?? []) as EntityTag[];
}

/**
 * Every distinct tag in the organisation, most-used first.
 *
 * Powers both the autocomplete on the profile and the tag filter on the list
 * screen. Postgres has no `SELECT DISTINCT ... COUNT` through PostgREST
 * without a view or RPC, so we pull the org's tag column and fold it here —
 * fine at agency scale (a few thousand rows), and worth revisiting with a
 * materialised view if it ever isn't.
 */
export async function getOrganisationTags(): Promise<Array<{ tag: string; count: number }>> {
  await requireUser();
  const supabase = createClient();

  const { data, error } = await supabase.from('tags').select('tag');

  if (error) {
    console.error('[tags.getOrganisationTags]', error);
    return [];
  }

  // Fold case-insensitively but keep the first-seen spelling for display.
  const counts = new Map<string, { tag: string; count: number }>();
  for (const row of data ?? []) {
    const key = tagKey(row.tag);
    const existing = counts.get(key);
    if (existing) existing.count += 1;
    else counts.set(key, { tag: row.tag, count: 1 });
  }

  return [...counts.values()].sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag),
  );
}

export async function addClientTag(
  serviceUserId: string,
  rawTag: string,
): Promise<AuthActionResult<{ id: string; tag: string }>> {
  const ctx = await requireUser();
  const supabase = createClient();

  const parsed = tagSchema.safeParse(rawTag);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues[0]?.message ?? 'That tag is not valid',
    };
  }
  const tag = parsed.data;

  // Read existing tags to enforce the cap and reject case-insensitive dupes.
  // A unique index can't express "unique per entity, case-insensitively"
  // without a functional index we haven't added, so the check lives here.
  const { data: existing, error: readError } = await supabase
    .from('tags')
    .select('id, tag')
    .eq('entity_type', SERVICE_USER)
    .eq('entity_id', serviceUserId);

  if (readError) {
    console.error('[tags.addClientTag] read', readError);
    return { ok: false, error: 'Could not add tag. Please try again.' };
  }

  const rows = existing ?? [];
  if (rows.some((r) => tagKey(r.tag) === tagKey(tag))) {
    return { ok: false, error: `"${tag}" is already on this client` };
  }
  if (rows.length >= MAX_TAGS_PER_ENTITY) {
    return {
      ok: false,
      error: `A client can have at most ${MAX_TAGS_PER_ENTITY} tags`,
    };
  }

  const { data, error } = await supabase
    .from('tags')
    .insert({
      organisation_id: ctx.organisationId,
      entity_type: SERVICE_USER,
      entity_id: serviceUserId,
      tag,
      created_by: ctx.userId,
    })
    .select('id, tag')
    .single();

  if (error || !data) {
    console.error('[tags.addClientTag] insert', error);
    return { ok: false, error: 'Could not add tag. Please try again.' };
  }

  await logTagAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'INSERT',
    entityId: serviceUserId,
  });

  revalidatePath(`/dashboard/clients/${serviceUserId}`);
  revalidatePath('/dashboard/clients');
  return { ok: true, data: { id: data.id, tag: data.tag } };
}

export async function removeClientTag(tagId: string): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  // Read first so we know which client page to revalidate, and so a tag from
  // another org 404s here rather than silently deleting nothing.
  const { data: existing, error: readError } = await supabase
    .from('tags')
    .select('id, entity_id, entity_type')
    .eq('id', tagId)
    .single();

  if (readError || !existing) {
    return { ok: false, error: 'That tag no longer exists' };
  }

  const { error } = await supabase.from('tags').delete().eq('id', tagId);
  if (error) {
    console.error('[tags.removeClientTag]', error);
    return { ok: false, error: 'Could not remove tag. Please try again.' };
  }

  await logTagAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'DELETE',
    entityId: existing.entity_id,
  });

  revalidatePath(`/dashboard/clients/${existing.entity_id}`);
  revalidatePath('/dashboard/clients');
  return { ok: true };
}

/**
 * Tag changes are audited against the tagged entity, not the tag row — a
 * manager reading a client's audit trail cares that the client was
 * recategorised, not that row `abc123` in `tags` was deleted.
 */
async function logTagAudit(
  _supabase: ReturnType<typeof createClient>,
  args: {
    organisationId: string;
    userId: string;
    action: 'INSERT' | 'DELETE';
    entityId: string;
  },
): Promise<void> {
  // Admin client: `audit_logs` is append-only and has no INSERT policy for
  // authenticated users, so an RLS-bound write is rejected. See the note on
  // `logAudit` in app/actions/clients.ts.
  const { error } = await createAdminClient().from('audit_logs').insert({
    organisation_id: args.organisationId,
    user_id: args.userId,
    action: args.action,
    entity_type: 'tag',
    entity_id: args.entityId,
  });
  // Never fail the user's action because the audit write failed — log it and
  // move on, same as the client actions do.
  if (error) console.error('[tags.logTagAudit]', error);
}
