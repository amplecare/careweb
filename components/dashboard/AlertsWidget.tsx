'use client';

/**
 * Unresolved alerts, most recent first, updating live.
 *
 * Same server-then-realtime handover as VisitTimeline: `initialAlerts` paints
 * immediately, `useRealtimeAlerts` takes over once its own fetch lands and
 * then pushes new rows in over the websocket.
 *
 * Resolving is optimistic — the row disappears the moment you click, and the
 * hook rolls it back if RLS rejects the write. That keeps a manager clearing
 * a morning's alerts feeling instant instead of round-trip-bound.
 */

import { useState } from 'react';
import { BellRing, Check, ShieldAlert } from 'lucide-react';
import { useRealtimeAlerts } from '@/hooks/useRealtimeAlerts';
import type { Alert } from '@/lib/realtime/alerts';
import { cn, formatRelativeTime } from '@/lib/utils';

interface AlertsWidgetProps {
  organisationId: string;
  initialAlerts: Alert[];
  limit?: number;
}

type Severity = Alert['severity'];

const SEVERITY_STYLES: Record<Severity, { pill: string; rail: string; label: string }> = {
  critical: { pill: 'bg-red-50 text-red-700 border-red-200',           rail: 'bg-red-500',    label: 'Critical' },
  high:     { pill: 'bg-orange-50 text-orange-700 border-orange-200',  rail: 'bg-orange-500', label: 'High' },
  medium:   { pill: 'bg-amber-50 text-amber-700 border-amber-200',     rail: 'bg-amber-500',  label: 'Medium' },
  low:      { pill: 'bg-sky-50 text-sky-700 border-sky-200',           rail: 'bg-sky-500',    label: 'Low' },
};

function severityStyle(severity: string) {
  return SEVERITY_STYLES[severity as Severity] ?? SEVERITY_STYLES.low;
}

/** `missed_medication` → `Missed medication`. */
function alertTypeLabel(alertType: string): string {
  const spaced = alertType.replace(/_/g, ' ');
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

export function AlertsWidget({
  organisationId,
  initialAlerts,
  limit = 6,
}: AlertsWidgetProps) {
  const { alerts, isLoading, markResolved } = useRealtimeAlerts(organisationId);

  // Rows mid-resolve — keeps the button disabled so a double-click can't fire
  // two UPDATEs for the same alert.
  const [resolving, setResolving] = useState<Set<string>>(new Set());

  const source = isLoading ? initialAlerts : alerts;
  const rows = source.slice(0, limit);
  const hidden = Math.max(0, source.length - rows.length);

  async function handleResolve(id: string) {
    setResolving((prev) => new Set(prev).add(id));
    try {
      await markResolved(id);
    } finally {
      setResolving((prev) => {
        const next = new Set(prev);
        next.delete(id);
        return next;
      });
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <header className="flex items-center justify-between gap-3 border-b border-slate-100 px-5 py-4">
        <div className="flex items-center gap-2">
          <BellRing size={14} className="text-teal-700" aria-hidden />
          <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Unresolved alerts
          </h2>
        </div>
        {source.length > 0 && (
          <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-bold tabular-nums text-slate-600">
            {source.length}
          </span>
        )}
      </header>

      {rows.length === 0 ? (
        <EmptyState />
      ) : (
        <ul className="divide-y divide-slate-50">
          {rows.map((alert) => {
            const s = severityStyle(alert.severity);
            const busy = resolving.has(alert.id);
            return (
              <li key={alert.id} className="group relative flex items-start gap-3 py-3 pl-5 pr-3">
                {/* Severity rail down the left edge */}
                <span
                  className={cn('absolute left-0 top-2 bottom-2 w-0.5 rounded-r', s.rail)}
                  aria-hidden
                />

                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span
                      className={cn(
                        'rounded-full border px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-wider',
                        s.pill,
                      )}
                    >
                      {s.label}
                    </span>
                    <span className="text-[11px] font-semibold text-slate-500">
                      {alertTypeLabel(alert.alert_type)}
                    </span>
                    <span className="text-[10px] text-slate-400">
                      · {formatRelativeTime(alert.created_at)}
                    </span>
                  </div>
                  <p className="mt-1 text-sm leading-snug text-slate-700">{alert.message}</p>
                </div>

                <button
                  type="button"
                  onClick={() => void handleResolve(alert.id)}
                  disabled={busy}
                  aria-label={`Resolve alert: ${alert.message}`}
                  className={cn(
                    'mt-0.5 shrink-0 rounded-lg border border-slate-200 p-1.5 text-slate-400',
                    'transition-colors hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-600',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                    'disabled:cursor-not-allowed disabled:opacity-40',
                  )}
                >
                  <Check size={13} strokeWidth={3} />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {hidden > 0 && (
        <footer className="border-t border-slate-100 px-5 py-3">
          <p className="text-xs text-slate-400">
            + {hidden} more unresolved
          </p>
        </footer>
      )}
    </section>
  );
}

function EmptyState() {
  return (
    <div className="px-5 py-10 text-center">
      <span
        className="mx-auto flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-600"
        aria-hidden
      >
        <ShieldAlert size={18} />
      </span>
      <p className="mt-3 text-sm font-semibold text-slate-900">Nothing needs you</p>
      <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
        Late visits, missed medication, expiring DBS checks and safeguarding
        concerns all surface here the moment they happen.
      </p>
    </div>
  );
}
