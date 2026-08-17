/**
 * The four headline numbers at the top of the Agency Hub.
 *
 *   Visits today · Staff on duty · Open alerts · CQC readiness
 *
 * Purely presentational and server-rendered — the numbers arrive already
 * counted by `getDashboardData()`. Widgets that need to move without a page
 * refresh (timeline, alerts) subscribe to realtime themselves; these tiles
 * refresh on navigation, which is the right trade for four COUNT queries.
 *
 * Every tile follows the same anatomy so the row scans as one unit:
 * tinted icon chip → micro label → big number → one line of context.
 */

import Link from 'next/link';
import {
  CalendarCheck,
  UserRound,
  BellRing,
  ShieldCheck,
  type LucideIcon,
} from 'lucide-react';
import { cn } from '@/lib/utils';

/**
 * The slice of `DashboardStats` these tiles render. Declared locally rather
 * than imported from `lib/data/dashboard` so this component stays free of
 * the `server-only` import chain and can be reused anywhere.
 */
export interface KpiStats {
  visitsToday: number;
  visitsCompleted: number;
  staffOnDuty: number;
  unresolvedAlerts: number;
  criticalAlerts: number;
  activeClients: number;
  complianceScore: number;
}

type Tone = 'teal' | 'sky' | 'amber' | 'red' | 'emerald' | 'slate';

const TONES: Record<Tone, { chip: string; bar: string; value: string }> = {
  teal:    { chip: 'bg-teal-50 text-teal-700',       bar: 'bg-teal-500',    value: 'text-slate-900' },
  sky:     { chip: 'bg-sky-50 text-sky-700',         bar: 'bg-sky-500',     value: 'text-slate-900' },
  amber:   { chip: 'bg-amber-50 text-amber-700',     bar: 'bg-amber-500',   value: 'text-slate-900' },
  red:     { chip: 'bg-red-50 text-red-700',         bar: 'bg-red-500',     value: 'text-red-700'   },
  emerald: { chip: 'bg-emerald-50 text-emerald-700', bar: 'bg-emerald-500', value: 'text-slate-900' },
  slate:   { chip: 'bg-slate-100 text-slate-600',    bar: 'bg-slate-400',   value: 'text-slate-900' },
};

/** CQC readiness bands — mirrors the colour language of ComplianceMeter. */
function complianceTone(score: number): Tone {
  if (score >= 80) return 'emerald';
  if (score >= 60) return 'amber';
  if (score > 0) return 'red';
  return 'slate';
}

export function KpiCards({ stats }: { stats: KpiStats }) {
  const {
    visitsToday,
    visitsCompleted,
    staffOnDuty,
    unresolvedAlerts,
    criticalAlerts,
    activeClients,
    complianceScore,
  } = stats;

  // Guard the divide — a day with no visits scheduled is normal, not an error.
  const completionPct =
    visitsToday > 0 ? Math.round((visitsCompleted / visitsToday) * 100) : 0;

  return (
    <section
      aria-label="Key performance indicators"
      className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4"
    >
      <KpiCard
        icon={CalendarCheck}
        tone="teal"
        label="Visits today"
        value={visitsToday}
        footer={
          visitsToday > 0
            ? `${visitsCompleted} of ${visitsToday} completed`
            : 'Nothing scheduled yet'
        }
        progress={visitsToday > 0 ? completionPct : null}
      />

      <KpiCard
        icon={UserRound}
        tone="sky"
        label="Staff on duty"
        value={staffOnDuty}
        footer={
          staffOnDuty > 0
            ? staffOnDuty === 1
              ? '1 carer mid-visit'
              : `${staffOnDuty} carers mid-visit`
            : 'No visits in progress'
        }
      />

      <KpiCard
        icon={BellRing}
        tone={criticalAlerts > 0 ? 'red' : unresolvedAlerts > 0 ? 'amber' : 'emerald'}
        label="Open alerts"
        value={unresolvedAlerts}
        footer={
          criticalAlerts > 0
            ? `${criticalAlerts} critical — act now`
            : unresolvedAlerts > 0
              ? 'None critical'
              : 'All clear'
        }
      />

      <KpiCard
        icon={ShieldCheck}
        tone={complianceTone(complianceScore)}
        label="CQC readiness"
        value={complianceScore > 0 ? `${complianceScore}` : '—'}
        suffix={complianceScore > 0 ? '/100' : undefined}
        footer={
          complianceScore > 0
            ? `${activeClients} active ${activeClients === 1 ? 'client' : 'clients'} in scope`
            : 'Add clients and staff to score'
        }
        progress={complianceScore > 0 ? complianceScore : null}
      />
    </section>
  );
}

// ---------------------------------------------------------------------------
// Single tile
// ---------------------------------------------------------------------------

interface KpiCardProps {
  icon: LucideIcon;
  tone: Tone;
  label: string;
  value: number | string;
  /** Small unit rendered after the value, e.g. "/100". */
  suffix?: string;
  footer: string;
  /** 0–100. Renders a thin progress rail under the value when provided. */
  progress?: number | null;
  href?: string;
}

function KpiCard({
  icon: Icon,
  tone,
  label,
  value,
  suffix,
  footer,
  progress = null,
  href,
}: KpiCardProps) {
  const t = TONES[tone];

  const body = (
    <>
      <div className="flex items-start justify-between gap-2">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          {label}
        </p>
        <span className={cn('rounded-lg p-1.5 shrink-0', t.chip)} aria-hidden>
          <Icon size={14} strokeWidth={2.5} />
        </span>
      </div>

      <p className="mt-2 flex items-baseline gap-1">
        <span
          className={cn(
            'text-3xl sm:text-4xl font-bold tracking-tight tabular-nums',
            t.value,
          )}
        >
          {value}
        </span>
        {suffix && (
          <span className="text-sm font-semibold text-slate-400">{suffix}</span>
        )}
      </p>

      {progress !== null && (
        <div
          className="mt-2.5 h-1 w-full overflow-hidden rounded-full bg-slate-100"
          role="presentation"
        >
          <div
            className={cn('h-full rounded-full transition-[width] duration-500', t.bar)}
            style={{ width: `${Math.min(100, Math.max(0, progress))}%` }}
          />
        </div>
      )}

      <p className="mt-1.5 text-xs text-slate-400 leading-snug">{footer}</p>
    </>
  );

  const className = cn(
    'rounded-2xl border border-slate-200 bg-white p-4 sm:p-5',
    href && 'transition-colors hover:border-slate-300 focus-visible:outline-none ' +
      'focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2',
  );

  if (href) {
    return (
      <Link href={href} className={cn(className, 'block')}>
        {body}
      </Link>
    );
  }

  return <div className={className}>{body}</div>;
}
