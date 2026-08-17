/**
 * CQC readiness gauge — the 0-100 score from
 * `get_organisation_compliance_score(org_id)` drawn as a progress ring.
 *
 * Bands (shared with the KPI tile's colour logic):
 *
 *   80-100  emerald  "Inspection ready"
 *   60-79   amber    "Some gaps"
 *    1-59   red      "Action needed"
 *      0    slate    "Not scored yet" — a brand-new org, not a failure
 *
 * The zero case matters: a freshly signed-up agency has no staff, clients or
 * policies, so the SQL function returns 0. Rendering that as a red "you are
 * failing" gauge would be both wrong and demoralising on day one, so it gets
 * a neutral, instructional state instead.
 *
 * Pure SVG — no chart library, no client JS. The ring is a circle whose
 * dash offset is driven by the score.
 */

import { ShieldCheck } from 'lucide-react';
import { cn } from '@/lib/utils';

interface ComplianceMeterProps {
  /** 0-100. Values outside the range are clamped. */
  score: number;
  /** ISO timestamp of the last calculation, shown as "Updated …". */
  updatedAt?: string;
}

interface Band {
  ring: string;
  text: string;
  chip: string;
  label: string;
  guidance: string;
}

function band(score: number): Band {
  if (score >= 80) {
    return {
      ring: 'stroke-emerald-500',
      text: 'text-emerald-700',
      chip: 'bg-emerald-50 text-emerald-700 border-emerald-200',
      label: 'Inspection ready',
      guidance: 'Strong position. Keep policy acknowledgements and DBS renewals current.',
    };
  }
  if (score >= 60) {
    return {
      ring: 'stroke-amber-500',
      text: 'text-amber-700',
      chip: 'bg-amber-50 text-amber-700 border-amber-200',
      label: 'Some gaps',
      guidance: 'A few areas need attention before you would be comfortable inspected.',
    };
  }
  if (score > 0) {
    return {
      ring: 'stroke-red-500',
      text: 'text-red-700',
      chip: 'bg-red-50 text-red-700 border-red-200',
      label: 'Action needed',
      guidance: 'Several compliance areas are incomplete. Prioritise these this week.',
    };
  }
  return {
    ring: 'stroke-slate-300',
    text: 'text-slate-500',
    chip: 'bg-slate-100 text-slate-600 border-slate-200',
    label: 'Not scored yet',
    guidance: 'Add your staff, clients and policies — your score builds as you go.',
  };
}

// Geometry for the ring. r=52 in a 120×120 box leaves room for a 10px stroke.
const RADIUS = 52;
const CIRCUMFERENCE = 2 * Math.PI * RADIUS;

export function ComplianceMeter({ score, updatedAt }: ComplianceMeterProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(score)));
  const b = band(clamped);
  const dashOffset = CIRCUMFERENCE * (1 - clamped / 100);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <ShieldCheck size={14} className="text-teal-700" aria-hidden />
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            CQC readiness
          </h2>
        </div>
        <span
          className={cn(
            'rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
            b.chip,
          )}
        >
          {b.label}
        </span>
      </div>

      <div className="mt-4 flex items-center gap-5">
        {/* Ring */}
        <div className="relative shrink-0">
          <svg
            width="120"
            height="120"
            viewBox="0 0 120 120"
            className="-rotate-90"
            role="img"
            aria-label={`Compliance score ${clamped} out of 100 — ${b.label}`}
          >
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              className="stroke-slate-100"
            />
            <circle
              cx="60"
              cy="60"
              r={RADIUS}
              fill="none"
              strokeWidth="10"
              strokeLinecap="round"
              strokeDasharray={CIRCUMFERENCE}
              strokeDashoffset={dashOffset}
              className={cn(b.ring, 'transition-[stroke-dashoffset] duration-700')}
            />
          </svg>

          {/* Score sits in the middle of the ring */}
          <div className="absolute inset-0 flex flex-col items-center justify-center">
            <span
              className={cn(
                'text-3xl font-bold tracking-tight tabular-nums',
                clamped > 0 ? 'text-slate-900' : 'text-slate-400',
              )}
            >
              {clamped > 0 ? clamped : '—'}
            </span>
            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
              out of 100
            </span>
          </div>
        </div>

        {/* Guidance */}
        <div className="min-w-0">
          <p className={cn('text-sm font-semibold', b.text)}>{b.label}</p>
          <p className="mt-1 text-xs leading-relaxed text-slate-500">{b.guidance}</p>
          {updatedAt && (
            <p className="mt-2 text-[10px] uppercase tracking-wider text-slate-400">
              Updated {new Date(updatedAt).toLocaleTimeString('en-GB', {
                hour: '2-digit',
                minute: '2-digit',
              })}
            </p>
          )}
        </div>
      </div>
    </section>
  );
}
