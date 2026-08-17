/**
 * /dashboard/clients/[id] — full service-user profile.
 *
 * Loads the row + contacts + family + counts + audit + documents server-side
 * once, then hands everything to `<ClientProfile>` which owns tab state and
 * any inline edits. `getClient` returns null when the row isn't visible
 * (either it doesn't exist or it's in another tenant — RLS makes the two
 * indistinguishable from the caller's perspective, which is correct).
 */

import { notFound } from 'next/navigation';
import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { getClient } from '@/app/actions/clients';
import { ClientProfile } from '@/components/clients/ClientProfile';

export default async function ClientDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const ctx = await requireUser();
  const client = await getClient(params.id);
  if (!client) notFound();

  const supabase = createClient();

  // Pull the documents + the most recent 25 audit entries in parallel. Both
  // tabs render off this initial payload — they're cheap so we don't lazy
  // load.
  const [documentsResp, auditResp, branchesResp, tagsResp, orgTagsResp] = await Promise.all([
    supabase
      .from('documents')
      .select(
        'id, organisation_id, entity_type, entity_id, document_type, url, uploaded_by, expires_at, name, mime_type, size_bytes, created_at',
      )
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user')
      .eq('entity_id', client.id)
      .order('created_at', { ascending: false }),
    supabase
      .from('audit_logs')
      .select('id, action, user_id, created_at')
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user')
      .eq('entity_id', client.id)
      .order('created_at', { ascending: false })
      .limit(25),
    supabase
      .from('branches')
      .select('id, name, is_main_branch')
      .eq('organisation_id', ctx.organisationId)
      .order('is_main_branch', { ascending: false }),
    // This client's tags…
    supabase
      .from('tags')
      .select('id, tag, created_at, created_by')
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user')
      .eq('entity_id', client.id)
      .order('created_at', { ascending: true }),
    // …and every tag the agency uses, for the autocomplete suggestions.
    supabase.from('tags').select('tag').eq('organisation_id', ctx.organisationId),
  ]);

  // Fold the org's tags into a distinct, most-used-first list. Case-insensitive
  // so "Falls risk" and "falls risk" don't both show up as suggestions.
  const suggestionCounts = new Map<string, { tag: string; count: number }>();
  for (const row of orgTagsResp.data ?? []) {
    const key = row.tag.replace(/\s+/g, ' ').trim().toLowerCase();
    const existing = suggestionCounts.get(key);
    if (existing) existing.count += 1;
    else suggestionCounts.set(key, { tag: row.tag, count: 1 });
  }
  const tagSuggestions = [...suggestionCounts.values()]
    .sort((a, b) => b.count - a.count || a.tag.localeCompare(b.tag))
    .map((t) => t.tag);

  return (
    <ClientProfile
      client={client}
      documents={documentsResp.data ?? []}
      audit={auditResp.data ?? []}
      branches={(branchesResp.data ?? []).map((b) => ({
        id: b.id,
        name: b.name,
        isMain: b.is_main_branch,
      }))}
      tags={tagsResp.data ?? []}
      tagSuggestions={tagSuggestions}
      currentUserId={ctx.userId}
    />
  );
}
