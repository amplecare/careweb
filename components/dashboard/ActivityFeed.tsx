/**
 * Recent activity — the last handful of `audit_logs` rows turned into plain
 * English sentences ("Aisha Bello updated a care plan · 12m ago").
 *
 * Every mutation the platform makes is already written to `audit_logs` by
 * database triggers, so this widget needs no new writes anywhere — it is a
 * read over infrastructure Phase 1 put in place.
 *
 * Server-rendered. Audit rows are append-only history; nothing here needs to
 * move without a page load, so it stays out of the realtime budget.
 */

import { FilePlus2, FilePen, Trash2, Bot, History, type LucideIcon } from 'lucide-react';
import { cn, formatRelativeTime } from '@/lib/utils';

/**
 * Minimal shape this widget reads. Structurally satisfied by the full
 * `audit_logs` row, so callers can pass `data.recentActivity` straight in.
 */
export interface ActivityLogRow {
  id: string;
  user_id: string | null;
  action: string;
  entity_type: string;
  created_at: string;
}

interface ActivityFeedProps {
  entries: ActivityLogRow[];
  /** `users.id` → "First Last". Misses fall back to "A team member". */
  staffNames: Record<string, string>;
  limit?: number;
}

const ACTION_STYLES: Record<string, { icon: LucideIcon; chip: string; verb: string }> = {
  INSERT: { icon: FilePlus2, chip: 'bg-emerald-50 text-emerald-600', verb: 'added' },
  UPDATE: { icon: FilePen,   chip: 'bg-sky-50 text-sky-600',         verb: 'updated' },
  DELETE: { icon: Trash2,    chip: 'bg-red-50 text-red-600',         verb: 'removed' },
};

/** Anything the triggers write that isn't a plain CRUD verb — cron jobs, AI runs. */
const SYSTEM_STYLE = { icon: Bot, chip: 'bg-slate-100 text-slate-500', verb: 'ran' };

/** `service_user` reads as jargon in a sentence; everywhere else drops the underscores. */
const ENTITY_LABELS: Record<string, string> = {
  service_user: 'a client',
  visit: 'a visit',
  care_plan: 'a care plan',
  medication_administration: 'a medication record',
  incident: 'an incident',
  document: 'a document',
  user: 'a staff member',
};

function entityLabel(entityType: string): string {
  return ENTITY_LABELS[entityType] ?? entityType.replace(/_/g, ' ');
}

function actionStyle(action: string) {
  return ACTION_STYLES[action] ?? {
    ...SYSTEM_STYLE,
    verb: action.toLowerCase().replace(/_/g, ' '),
  };
}

export function ActivityFeed({ entries, staffNames, limit = 6 }: ActivityFeedProps) {
  const rows = entries.slice(0, limit);

  return (
    <section className="rounded-2xl border border-slate-200 bg-white">
      <header className="flex items-center gap-2 border-b border-slate-100 px-5 py-4">
        <History size={14} className="text-teal-700" aria-hidden />
        <h2 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Recent activity
        </h2>
      </header>

      {rows.length === 0 ? (
        <div className="px-5 py-10 text-center">
          <p className="text-sm font-semibold text-slate-900">Nothing logged yet</p>
          <p className="mx-auto mt-1 max-w-xs text-xs leading-relaxed text-slate-500">
            Every change your team makes — clients, care plans, medication,
            incidents — is recorded here with a full audit trail for CQC.
          </p>
        </div>
      ) : (
        <ul className="divide-y divide-slate-50">
          {rows.map((entry) => {
            const s = actionStyle(entry.action);
            const Icon = s.icon;
            const actor =
              (entry.user_id ? staffNames[entry.user_id] : null) ??
              (entry.user_id ? 'A team member' : 'CareMango');

            return (
              <li key={entry.id} className="flex items-center gap-3 px-5 py-3">
                <span
                  className={cn('shrink-0 rounded-lg p-1.5', s.chip)}
                  aria-hidden
                >
                  <Icon size={13} strokeWidth={2.5} />
                </span>

                <p className="min-w-0 flex-1 truncate text-sm text-slate-700">
                  <span className="font-semibold text-slate-900">{actor}</span>{' '}
                  {s.verb} {entityLabel(entry.entity_type)}
                </p>

                <span className="shrink-0 text-[10px] tabular-nums text-slate-400">
                  {formatRelativeTime(entry.created_at)}
                </span>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
