'use client';

/**
 * Today's visits, newest-first down a vertical timeline.
 *
 * Data flow:
 *
 *   server (getDashboardData) ──► initialVisits ──► first paint, no spinner
 *                                                        │
 *   supabase realtime ──► useRealtimeVisits ─────────────┘ takes over once
 *                                                          its own fetch lands
 *
 * That handover is why `isLoading` picks the source instead of rendering a
 * skeleton: the server already handed us a correct list, so showing a
 * loading state on top of it would be a downgrade.
 *
 * Visit rows only carry `service_user_id`, so names come from the
 * `clientNames` map built server-side. A visit that arrives over the
 * websocket for a client already in the map renders their name instantly.
 */

import { useMemo } from 'react';
import Link from 'next/link';
import { CalendarDays, Clock, ArrowRight } from 'lucide-react';
import { useRealtimeVisits } from '@/hooks/useRealtimeVisits';
import type { Visit } from '@/lib/realtime/visits';
import type { VisitStatus } from '@/types/global';
import { cn } from '@/lib/utils';

interface VisitTimelineProps {
  organisationId: string;
  /** Server-rendered first paint, already ordered by `scheduled_start`. */
  initialVisits: Visit[];
  /** `service_users.id` → "First Last". */
  clientNames: Record<string, string>;
  /** Cap the list so a 200-visit day doesn't blow out the page. */
  limit?: number;
}

const STATUS_STYLES: Record<VisitStatus, { pill: string; dot: string; label: string }> = {
  scheduled:   { pill: 'bg-slate-100 text-slate-600 border-slate-200',       dot: 'bg-slate-300',   label: 'Scheduled' },
  in_progress: { pill: 'bg-teal-50 text-teal-700 border-teal-200',           dot: 'bg-teal-500',    label: 'In progress' },
  completed:   { pill: 'bg-emerald-50 text-emerald-700 border-emerald-200',  dot: 'bg-emerald-500', label: 'Completed' },
  missed:      { pill: 'bg-red-50 text-red-700 border-red-200',              dot: 'bg-red-500',     label: 'Missed' },
  cancelled:   { pill: 'bg-slate-100 text-slate-400 border-slate-200',       dot: 'bg-slate-300',   label: 'Cancelled' },
};

/** Unknown statuses (a future enum value) fall back to neutral rather than crashing. */
function styleFor(status: string) {
  return STATUS_STYLES[status as VisitStatus] ?? STATUS_STYLES.scheduled;
}

function timeOf(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function VisitTimeline({
  organisationId,
  initialVisits,
  clientNames,
  limit = 8,
}: VisitTimelineProps) {
  const { visits, isLoading } = useRealtimeVisits(organisationId);

  // Until the hook's own fetch resolves, trust the server payload.
  const source = isLoading ? initialVisits : visits;

  const rows = useMemo(
    () =>
      [...source]
        .sort(
          (a, b) =>
            new Date(a.scheduled_start).getTime() - new Date(b.scheduled_start).getTime(),
        )
        .slice(0, limit),
    [source, limit],
  );

  const hidden = Math.max(0, source.length - rows.length);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <CalendarDays size={14} className="text-teal-700" aria-hidden />
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Today&apos;s visits
          </h2>
        </div>
        {source.length > 0 && (
          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 tabular-nums">
            {source.length} scheduled
          </span>
        )}
      </header>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <ol className="divide-y divide-slate-50">
          {rows.map((visit) => {
            const s = styleFor(visit.status);
            const name = clientNames[visit.service_user_id] ?? 'Unnamed client';
            return (
              <li key={visit.id} className="flex items-center gap-3.5 px-5 py-3">
                {/* Time rail */}
                <div className="w-12 shrink-0 text-right">
                  <p className="text-xs font-bold text-slate-900 tabular-nums">
                    {timeOf(visit.scheduled_start)}
                  </p>
                  <p className="text-[10px] text-slate-400 tabular-nums">
                    {timeOf(visit.scheduled_end)}
                  </p>
                </div>

                {/* Status dot + connector */}
                <span
                  className={cn(
                    'h-2 w-2 shrink-0 rounded-full',
                    s.dot,
                    visit.status === 'in_progress' && 'animate-pulse',
                  )}
                  aria-hidden
                />

                {/* Client + type */}
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-slate-900">{name}</p>
                  <p className="truncate text-xs capitalize text-slate-400">
                    {visit.visit_type?.replace(/_/g, ' ') || 'Care visit'}
                  </p>
                </div>

                <span
                  className={cn(
                    'shrink-0 rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-wider',
                    s.pill,
                  )}
                >
                  {s.label}
                </span>
              </li>
            );
          })}
        </ol>
      )}

      {hidden > 0 && (
        <footer className="border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-400">
            + {hidden} more {hidden === 1 ? 'visit' : 'visits'} later today
          </p>
        </footer>
      )}
    </section>
  );
}

/**
 * Empty state. A day with no visits is the normal state for a brand-new
 * agency, so this points at the next useful action instead of apologising.
 */
function EmptyState() {
  return (
    <div className="px-5 py-10 text-center">
      <span
        className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-slate-50 text-slate-400"
        aria-hidden
      >
        <Clock size={18} />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-900">No visits today</p>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
        Once your rota is built, every visit for today appears here in order,
        updating live as carers check in and out.
      </p>
      <Link
        href="/dashboard/clients"
        className="mt-4 inline-flex items-center gap-1.5 text-xs font-bold text-teal-700 hover:text-teal-800"
      >
        Add your clients first
        <ArrowRight size={12} />
      </Link>
    </div>
  );
}
