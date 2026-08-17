/**
 * Parallel data fetch for the Agency Hub dashboard.
 *
 *   - One server-side function (`getDashboardData`) gathers every widget's
 *     initial payload in parallel using Promise.all — minimum latency,
 *     single hop to the DB.
 *   - The whole bundle is cached via `unstable_cache` for 60 seconds; widgets
 *     that need fresher data subscribe to realtime channels on top of it,
 *     so the cache freshness only matters for "first paint" performance.
 *   - Returns a typed `DashboardData` object — callers get IntelliSense
 *     instead of pulling shape knowledge out of supabase types.
 *
 * `unstable_cache` keys include `organisationId` so cross-tenant cache
 * lookups can never collide. Tags let server actions invalidate slices of
 * the cache (e.g., a new visit calls `revalidateTag('visits:<orgId>')`).
 */

import 'server-only';
import { unstable_cache } from 'next/cache';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Database } from '@/types/database';

type Visit = Database['public']['Tables']['visits']['Row'];
type Alert = Database['public']['Tables']['alerts']['Row'];
type AuditLog = Database['public']['Tables']['audit_logs']['Row'];

export interface DashboardStats {
  visitsToday: number;
  visitsCompleted: number;
  staffOnDuty: number;
  unresolvedAlerts: number;
  criticalAlerts: number;
  activeClients: number;
  activeCarePlans: number;
  complianceScore: number;
}

export interface DashboardData {
  stats: DashboardStats;
  todayVisits: Visit[];
  recentAlerts: Alert[];
  recentActivity: AuditLog[];
  /**
   * `service_users.id` → display name, for every client in the org.
   *
   * Visit rows only carry `service_user_id`, and the realtime payload never
   * includes a join. Shipping the whole (small, bounded) map to the client
   * once means a visit that arrives over the websocket can render its
   * client's name immediately, with no extra round-trip.
   */
  clientNames: Record<string, string>;
  /** `users.id` → display name, for attributing rows in the activity feed. */
  staffNames: Record<string, string>;
  /** ISO timestamp the data was fetched at — useful for "Last updated" UI. */
  fetchedAt: string;
}

/** Upper bound on the name maps — an agency past this needs pagination anyway. */
const NAME_MAP_LIMIT = 2000;

const CACHE_TTL_SECONDS = 60;

/** Cache tag helpers — server actions can call `revalidateTag(visitsTag(orgId))`. */
export const visitsTag       = (orgId: string) => `visits:${orgId}`;
export const alertsTag       = (orgId: string) => `alerts:${orgId}`;
export const activityTag     = (orgId: string) => `activity:${orgId}`;
export const dashboardTag    = (orgId: string) => `dashboard:${orgId}`;

/**
 * Public entry point. Wraps the actual fetch in `unstable_cache` keyed by
 * the organisation id. Callers should always pass the org of the signed-in
 * user — never of another tenant.
 */
export function getDashboardData(organisationId: string): Promise<DashboardData> {
  return unstable_cache(
    () => fetchDashboardData(organisationId),
    ['dashboard', organisationId],
    {
      revalidate: CACHE_TTL_SECONDS,
      tags: [
        dashboardTag(organisationId),
        visitsTag(organisationId),
        alertsTag(organisationId),
        activityTag(organisationId),
      ],
    },
  )();
}

// ---------------------------------------------------------------------------
// The actual fetch — `unstable_cache` wraps this.
// ---------------------------------------------------------------------------

async function fetchDashboardData(organisationId: string): Promise<DashboardData> {
  const supabase = createAdminClient();

  const startOfToday = (() => {
    const d = new Date();
    d.setHours(0, 0, 0, 0);
    return d.toISOString();
  })();
  const endOfToday = (() => {
    const d = new Date();
    d.setHours(23, 59, 59, 999);
    return d.toISOString();
  })();
  const now = new Date().toISOString();

  const [
    todayVisitsResp,
    visitsCompletedResp,
    staffOnDutyResp,
    alertsResp,
    criticalAlertsResp,
    activeClientsResp,
    activeCarePlansResp,
    recentAlertsResp,
    recentActivityResp,
    complianceScoreResp,
    clientNamesResp,
    staffNamesResp,
  ] = await Promise.all([
    supabase
      .from('visits')
      .select('*')
      .eq('organisation_id', organisationId)
      .gte('scheduled_start', startOfToday)
      .lte('scheduled_start', endOfToday)
      .order('scheduled_start', { ascending: true }),
    supabase
      .from('visits')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .gte('scheduled_start', startOfToday)
      .lte('scheduled_start', endOfToday)
      .eq('status', 'completed'),
    supabase
      .from('visits')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .lte('scheduled_start', now)
      .gte('scheduled_end', now)
      .eq('status', 'in_progress'),
    supabase
      .from('alerts')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .eq('resolved', false),
    supabase
      .from('alerts')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .eq('resolved', false)
      .eq('severity', 'critical'),
    supabase
      .from('service_users')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .eq('status', 'active'),
    supabase
      .from('care_plans')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', organisationId)
      .eq('status', 'active'),
    supabase
      .from('alerts')
      .select('*')
      .eq('organisation_id', organisationId)
      .eq('resolved', false)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase
      .from('audit_logs')
      .select('*')
      .eq('organisation_id', organisationId)
      .order('created_at', { ascending: false })
      .limit(10),
    supabase.rpc('get_organisation_compliance_score', { org_id: organisationId }),
    // Name lookups are appended LAST on purpose: the widgets above depend on
    // the positional order of this array, so new queries go on the end.
    supabase
      .from('service_users')
      .select('id, first_name, last_name')
      .eq('organisation_id', organisationId)
      .limit(NAME_MAP_LIMIT),
    supabase
      .from('users')
      .select('id, first_name, last_name')
      .eq('organisation_id', organisationId)
      .limit(NAME_MAP_LIMIT),
  ]);

  const todayVisits = (todayVisitsResp.data ?? []) as Visit[];

  return {
    stats: {
      visitsToday:        todayVisits.length,
      visitsCompleted:    visitsCompletedResp.count ?? 0,
      staffOnDuty:        staffOnDutyResp.count ?? 0,
      unresolvedAlerts:   alertsResp.count ?? 0,
      criticalAlerts:     criticalAlertsResp.count ?? 0,
      activeClients:      activeClientsResp.count ?? 0,
      activeCarePlans:    activeCarePlansResp.count ?? 0,
      complianceScore:    Number(complianceScoreResp.data ?? 0),
    },
    todayVisits,
    recentAlerts:    (recentAlertsResp.data ?? []) as Alert[],
    recentActivity:  (recentActivityResp.data ?? []) as AuditLog[],
    clientNames:     toNameMap(clientNamesResp.data),
    staffNames:      toNameMap(staffNamesResp.data),
    fetchedAt:       new Date().toISOString(),
  };
}

/**
 * Folds `[{ id, first_name, last_name }]` into `{ id: 'First Last' }`.
 * Rows with no name at all are skipped so callers can rely on a hit in the
 * map meaning "we know who this is".
 */
function toNameMap(
  rows: Array<{ id: string; first_name: string | null; last_name: string | null }> | null,
): Record<string, string> {
  const map: Record<string, string> = {};
  for (const row of rows ?? []) {
    const name = [row.first_name, row.last_name].filter(Boolean).join(' ').trim();
    if (name) map[row.id] = name;
  }
  return map;
}
