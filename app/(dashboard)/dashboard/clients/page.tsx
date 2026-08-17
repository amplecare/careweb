/**
 * /dashboard/clients — server-rendered listing.
 *
 * Filters are URL-driven (multi-select dimensions are comma-separated) so
 * the list state is deep-linkable + shareable, and the back button works.
 * All filter parsing happens here in the server component; the page then
 * passes the parsed bag to both `getClients` (data) and `ClientList` (UI).
 */

import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { getClients } from '@/app/actions/clients';
import { ClientList } from '@/components/clients/ClientList';
import type { ClientListItem, GetClientsFilters } from '@/types/clients';

interface SearchParams {
  q?: string;
  status?: string;
  funding?: string;
  branch?: string;
  tag?: string;
  gender?: string;
  hasCarePlan?: string;
  from?: string;
  to?: string;
  sort?: string;
  dir?: string;
  page?: string;
}

function csv<T extends string>(raw: string | undefined, allowed: readonly T[]): T[] {
  if (!raw) return [];
  return raw
    .split(',')
    .map((s) => s.trim())
    .filter((s): s is T => (allowed as readonly string[]).includes(s));
}

function parseFilters(sp: SearchParams): GetClientsFilters {
  const statusValues = ['active', 'on_hold', 'discharged', 'deceased'] as const;
  const fundingValues = ['council', 'private', 'nhs', 'mixed', 'self_funded'] as const;
  const sortValues = ['name', 'created', 'status'] as const;
  const dirValues = ['asc', 'desc'] as const;
  const genderValues = ['any', 'male', 'female', 'no_preference'] as const;
  const planValues = ['any', 'yes', 'no'] as const;

  return {
    search: sp.q ?? '',
    statuses: csv<ClientListItem['status']>(sp.status, statusValues),
    fundingTypes: csv<ClientListItem['funding_type']>(sp.funding, fundingValues),
    branchIds: sp.branch ? sp.branch.split(',').filter(Boolean) : [],
    // Tags are free text, so there's no allow-list to validate against —
    // `getClients` compares them case-insensitively and an unknown tag simply
    // matches nothing.
    tags: sp.tag
      ? sp.tag
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean)
      : [],
    preferredCarerGender: (genderValues as readonly string[]).includes(sp.gender ?? '')
      ? (sp.gender as GetClientsFilters['preferredCarerGender'])
      : 'any',
    hasActiveCarePlan: (planValues as readonly string[]).includes(sp.hasCarePlan ?? '')
      ? (sp.hasCarePlan as GetClientsFilters['hasActiveCarePlan'])
      : 'any',
    addedFrom: sp.from && /^\d{4}-\d{2}-\d{2}$/.test(sp.from) ? sp.from : undefined,
    addedTo: sp.to && /^\d{4}-\d{2}-\d{2}$/.test(sp.to) ? sp.to : undefined,
    sortBy: (sortValues as readonly string[]).includes(sp.sort ?? '')
      ? (sp.sort as GetClientsFilters['sortBy'])
      : 'name',
    sortDir: (dirValues as readonly string[]).includes(sp.dir ?? '')
      ? (sp.dir as GetClientsFilters['sortDir'])
      : undefined,
    page: Math.max(1, parseInt(sp.page ?? '1', 10) || 1),
    pageSize: 20,
  };
}

export default async function ClientsPage({
  searchParams,
}: {
  searchParams: SearchParams;
}) {
  const ctx = await requireUser();
  const filters = parseFilters(searchParams);

  const supabase = createClient();

  const [{ rows, total, page, pageSize }, branchesResp, tagsResp] = await Promise.all([
    getClients(filters),
    supabase
      .from('branches')
      .select('id, name, is_main_branch')
      .eq('organisation_id', ctx.organisationId)
      .order('is_main_branch', { ascending: false })
      .order('name', { ascending: true }),
    supabase
      .from('tags')
      .select('tag')
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user'),
  ]);

  const branches = (branchesResp.data ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    isMain: b.is_main_branch,
  }));

  // Distinct tag list for the filter sheet, most-used first. Folded
  // case-insensitively, keeping the first-seen spelling for display.
  const tagCounts = new Map<string, { tag: string; count: number }>();
  for (const row of tagsResp.data ?? []) {
    const key = row.tag.replace(/\s+/g, ' ').trim().toLowerCase();
    const existing = tagCounts.get(key);
    if (existing) existing.count += 1;
    else tagCounts.set(key, { tag: row.tag, count: 1 });
  }
  const availableTags = [...tagCounts.values()].sort(
    (a, b) => b.count - a.count || a.tag.localeCompare(b.tag),
  );

  return (
    <ClientList
      initialRows={rows}
      initialTotal={total}
      initialFilters={filters}
      page={page}
      pageSize={pageSize}
      branches={branches}
      availableTags={availableTags}
    />
  );
}
