/**
 * Agency Hub — Dashboard landing page.
 *
 * Layout:
 *
 *   ┌──────────────────────────────────────────────────────┐
 *   │ Greeting                                             │
 *   ├────────────┬────────────┬────────────┬───────────────┤
 *   │ Visits     │ Staff      │ Alerts     │ CQC score     │  KpiCards
 *   ├────────────┴────────────┴────┬───────┴───────────────┤
 *   │ Today's visits  (realtime)   │ CQC readiness ring    │
 *   │                              ├───────────────────────┤
 *   │ Recent activity              │ Alerts     (realtime) │
 *   └──────────────────────────────┴───────────────────────┘
 *
 * Every number comes from one `getDashboardData()` call — ten queries
 * dispatched in parallel, cached for 60s per organisation. The two realtime
 * widgets take that payload as their first paint and then subscribe to their
 * own postgres-changes channels.
 *
 * Auth + tenancy are enforced TWICE on purpose: middleware redirects guests,
 * AND `requireOrgContext()` re-validates server-side so a misconfigured
 * matcher can't accidentally leak this page.
 */

import Link from 'next/link';
import { ArrowRight } from 'lucide-react';
import { requireOrgContext } from '@/lib/auth/rbac';
import { getCurrentTier } from '@/lib/auth/tier';
import { getDashboardData, type DashboardData } from '@/lib/data/dashboard';
import { TIER_PRICING } from '@/types/global';
import { featuresForTier } from '@/lib/features/flags';
import { KpiCards } from '@/components/dashboard/KpiCards';
import { ComplianceMeter } from '@/components/dashboard/ComplianceMeter';
import { VisitTimeline } from '@/components/dashboard/VisitTimeline';
import { AlertsWidget } from '@/components/dashboard/AlertsWidget';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';

/**
 * Zeroed payload. If the dashboard query fails (DB blip, cold pooler) we'd
 * rather render an honest all-zeros hub than throw the whole page to the
 * error boundary — the manager can still navigate everywhere else.
 */
const EMPTY_DASHBOARD: DashboardData = {
  stats: {
    visitsToday: 0,
    visitsCompleted: 0,
    staffOnDuty: 0,
    unresolvedAlerts: 0,
    criticalAlerts: 0,
    activeClients: 0,
    activeCarePlans: 0,
    complianceScore: 0,
  },
  todayVisits: [],
  recentAlerts: [],
  recentActivity: [],
  clientNames: {},
  staffNames: {},
  fetchedAt: new Date().toISOString(),
};

export default async function DashboardPage() {
  const ctx = await requireOrgContext();
  const tier = (await getCurrentTier()) ?? 'basic';
  const tierMeta = TIER_PRICING[tier];
  const features = featuresForTier(tier);

  let data = EMPTY_DASHBOARD;
  let degraded = false;
  try {
    data = await getDashboardData(ctx.organisationId);
  } catch (error) {
    // Logged server-side; the UI degrades quietly rather than 500-ing.
    console.error('[dashboard] getDashboardData failed', error);
    degraded = true;
  }

  const greeting = (() => {
    const h = new Date().getHours();
    if (h < 12) return 'Good morning';
    if (h < 17) return 'Good afternoon';
    return 'Good evening';
  })();

  const today = new Date().toLocaleDateString('en-GB', {
    weekday: 'long',
    day: 'numeric',
    month: 'long',
  });

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      {/* Greeting */}
      <header className="space-y-1.5">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
          {today}
        </p>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
          {greeting}, {ctx.firstName ?? 'there'}.
        </h1>
        <p className="text-sm text-slate-500">
          Here&apos;s what&apos;s happening across {ctx.organisationName} today.
        </p>
      </header>

      {degraded && (
        <div
          role="alert"
          className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800"
        >
          We couldn&apos;t reach your live data just now, so these figures show
          zero. Refresh in a moment — nothing has been lost.
        </div>
      )}

      {/* Headline numbers */}
      <KpiCards stats={data.stats} />

      {/* Main grid */}
      <div className="grid gap-4 lg:grid-cols-3">
        <div className="space-y-4 lg:col-span-2">
          <VisitTimeline
            organisationId={ctx.organisationId}
            initialVisits={data.todayVisits}
            clientNames={data.clientNames}
          />
          <ActivityFeed entries={data.recentActivity} staffNames={data.staffNames} />
        </div>

        <div className="space-y-4">
          <ComplianceMeter score={data.stats.complianceScore} updatedAt={data.fetchedAt} />
          <AlertsWidget
            organisationId={ctx.organisationId}
            initialAlerts={data.recentAlerts}
          />

          {/* Plan summary */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Your plan
            </p>
            <div className="mt-2 flex items-baseline gap-2">
              <h2 className="text-xl font-bold text-slate-900">{tierMeta.label}</h2>
              <p className="text-xs text-slate-500">
                {tierMeta.monthlyGbp != null
                  ? `£${tierMeta.monthlyGbp.toFixed(2)}/mo`
                  : 'Custom pricing'}
              </p>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {features.length} features unlocked · {data.stats.activeClients} active{' '}
              {data.stats.activeClients === 1 ? 'client' : 'clients'}
            </p>
            <Link
              href="/dashboard/clients"
              className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
            >
              Manage clients
              <ArrowRight size={12} />
            </Link>
          </section>
        </div>
      </div>
    </div>
  );
}
