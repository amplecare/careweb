'use client';

/**
 * Audit trail tab — chronological list of changes against this service-user
 * row. CQC inspectors live for this view, so it stays read-only and never
 * folds rows together. Each entry shows the action verb, who triggered it,
 * and when — full diff drilldown is a Phase 6 add-on.
 */

import { Pencil, Plus, Trash2, Archive, Clock } from 'lucide-react';

export interface AuditEntry {
  id: string;
  action: string;
  user_id: string | null;
  created_at: string;
}

const ACTION_STYLES: Record<string, { Icon: typeof Pencil; label: string; tone: string }> = {
  INSERT:  { Icon: Plus,    label: 'Created',  tone: 'bg-emerald-50 text-emerald-700 border-emerald-200' },
  UPDATE:  { Icon: Pencil,  label: 'Updated',  tone: 'bg-sky-50 text-sky-700 border-sky-200' },
  DELETE:  { Icon: Trash2,  label: 'Deleted',  tone: 'bg-red-50 text-red-700 border-red-200' },
  ARCHIVE: { Icon: Archive, label: 'Archived', tone: 'bg-amber-50 text-amber-700 border-amber-200' },
};

export function AuditTrailTab({ entries }: { entries: AuditEntry[] }) {
  if (entries.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white py-12 px-6 text-center">
        <Clock size={28} className="mx-auto text-slate-400" aria-hidden />
        <p className="mt-3 text-sm font-bold text-slate-900">
          No audit entries yet
        </p>
        <p className="mt-1 text-xs text-slate-500">
          Every change to this client&apos;s record lands here. CQC-ready,
          immutable, signed by the system.
        </p>
      </div>
    );
  }

  return (
    <ol className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100">
      {entries.map((entry) => {
        const style = ACTION_STYLES[entry.action] ?? {
          Icon: Pencil,
          label: entry.action,
          tone: 'bg-slate-100 text-slate-700 border-slate-200',
        };
        const Icon = style.Icon;
        return (
          <li key={entry.id} className="flex items-center gap-3 px-4 py-3">
            <span className={`flex h-8 w-8 items-center justify-center rounded-full border ${style.tone}`}>
              <Icon size={13} aria-hidden />
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-semibold text-slate-900">
                {style.label}
              </p>
              <p className="text-xs text-slate-500">
                {formatStamp(entry.created_at)}
                {entry.user_id && (
                  <span className="text-slate-400">
                    {' '}· by user{' '}
                    <span className="font-mono">{entry.user_id.slice(0, 8)}</span>
                  </span>
                )}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}

function formatStamp(iso: string) {
  const d = new Date(iso);
  return d.toLocaleString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}
