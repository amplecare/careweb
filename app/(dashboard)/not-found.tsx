/**
 * Not-found page for everything inside the Agency Hub.
 *
 * The sidebar ships the full product map from day one — Scheduling, eMAR,
 * Payroll and the rest — but those routes arrive in Phases 3-10. Without this
 * page every one of them dropped the user on Next's bare default 404, inside
 * a dashboard, with no way back.
 *
 * Showing the roadmap instead is the honest answer to "why is this empty?",
 * and it keeps the shell (sidebar, header) wrapped around the user because
 * this file lives inside the `(dashboard)` route group.
 */

import Link from 'next/link';
import { ArrowLeft, Compass } from 'lucide-react';

/**
 * Which phase builds what. Mirrors `10phases.md` — if that file changes, this
 * list should follow, because a wrong promise is worse than no promise.
 */
const ROADMAP: Array<{ label: string; phase: string }> = [
  { label: 'Staff & HR, DBS tracking, training', phase: 'Phase 3' },
  { label: 'Scheduling, rostering, visit logging', phase: 'Phase 4' },
  { label: 'Care plans, risk assessments, incidents', phase: 'Phase 5' },
  { label: 'CQC compliance suite & alert rules', phase: 'Phase 6' },
  { label: 'eMAR, billing, payroll, reporting', phase: 'Phase 7' },
  { label: 'The AI layer', phase: 'Phase 8' },
  { label: 'Family portal, supported living, admin', phase: 'Phase 9' },
  { label: 'Homecareconnect directory', phase: 'Phase 10' },
];

export default function DashboardNotFound() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 sm:p-8">
        <span
          className="flex h-11 w-11 items-center justify-center rounded-full bg-teal-50 text-teal-700"
          aria-hidden
        >
          <Compass size={20} />
        </span>

        <h1 className="mt-4 text-xl font-bold tracking-tight text-slate-900">
          This part isn&apos;t built yet
        </h1>
        <p className="mt-1.5 max-w-lg text-sm leading-relaxed text-slate-500">
          AmpleCare AI ships in ten phases. The navigation shows the whole
          product so you can see where everything will live — but this screen
          is still on the way.
        </p>

        <p className="mt-6 text-[10px] font-bold uppercase tracking-widest text-slate-500">
          What&apos;s coming
        </p>
        <ul className="mt-2 divide-y divide-slate-100">
          {ROADMAP.map((item) => (
            <li key={item.phase} className="flex items-center justify-between gap-3 py-2">
              <span className="text-sm text-slate-700">{item.label}</span>
              <span className="shrink-0 rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                {item.phase}
              </span>
            </li>
          ))}
        </ul>

        <div className="mt-6 flex flex-wrap gap-2">
          <Link
            href="/dashboard"
            className="inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-800"
          >
            <ArrowLeft size={14} />
            Back to dashboard
          </Link>
          <Link
            href="/dashboard/clients"
            className="inline-flex items-center rounded-lg border border-slate-200 px-3.5 py-2 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50"
          >
            Go to clients
          </Link>
        </div>
      </div>
    </div>
  );
}
