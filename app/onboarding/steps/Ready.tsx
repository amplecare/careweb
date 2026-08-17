'use client';

/**
 * Step 5 — Ready.
 *
 * Summary card recapping what got set up, three suggested next actions to
 * land on once the dashboard opens, and a "Coming soon" video walkthrough
 * placeholder. The Finish button calls `completeOnboarding()` which stamps
 * `organisations.onboarding_completed_at` and redirects to /dashboard.
 */

import Link from 'next/link';
import type { OnboardingState } from '../components/Wizard';

interface Props {
  state: OnboardingState;
  onFinish: () => void;
  finishing?: boolean;
}

const NEXT_STEPS = [
  {
    title: 'Add your first client',
    body: 'Create a service-user profile, capture needs, and start scheduling visits.',
    href: '/dashboard/service-users/new',
    label: 'Add client',
  },
  {
    title: 'Add your first carer',
    body: 'Set up a carer profile, upload their DBS, and assign their first visits.',
    href: '/dashboard/staff/new',
    label: 'Add carer',
  },
  {
    title: 'Review your policies',
    body: '170+ CQC-aligned policies are ready in your compliance suite — give them a once-over.',
    href: '/dashboard/compliance/policies',
    label: 'Review policies',
  },
];

export function Ready({ state, onFinish, finishing }: Props) {
  const team = state.team;
  const orgType = state.organisation.orgType
    .replace('_', ' ')
    .replace(/\b\w/g, (c) => c.toUpperCase());

  return (
    <div className="space-y-8">
      <header className="space-y-1">
        <h2 className="text-xl font-bold text-slate-900">All set, {state.currentUser.firstName || 'there'}.</h2>
        <p className="text-sm text-slate-500">
          Quick recap of what we set up, plus three things to do first.
        </p>
      </header>

      {/* Summary */}
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-4">
          Summary
        </p>
        <dl className="grid sm:grid-cols-2 gap-y-4 gap-x-6 text-sm">
          <div>
            <dt className="text-xs text-slate-500">Agency</dt>
            <dd className="font-medium text-slate-900">{state.organisation.name}</dd>
            <dd className="text-xs text-slate-500 mt-0.5">{orgType}</dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Main branch</dt>
            <dd className="font-medium text-slate-900">{state.branch.name}</dd>
            <dd className="text-xs text-slate-500 mt-0.5 whitespace-pre-line">
              {state.branch.address}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Registered manager</dt>
            <dd className="font-medium text-slate-900">
              {state.registeredManager.iAmRegisteredManager
                ? `${state.currentUser.firstName} ${state.currentUser.lastName}`.trim() ||
                  state.currentUser.email
                : 'Invite sent — pending'}
            </dd>
          </div>
          <div>
            <dt className="text-xs text-slate-500">Team</dt>
            <dd className="font-medium text-slate-900">
              {team.length === 0
                ? 'You can invite later from Settings'
                : `${team.length} member${team.length === 1 ? '' : 's'} on board`}
            </dd>
            {team.length > 0 && (
              <dd className="text-xs text-slate-500 mt-1 truncate">
                {team
                  .slice(0, 3)
                  .map((m) => m.email)
                  .join(', ')}
                {team.length > 3 ? ` +${team.length - 3} more` : ''}
              </dd>
            )}
          </div>
        </dl>
      </div>

      {/* Next steps */}
      <div>
        <p className="text-xs font-semibold uppercase tracking-wider text-teal-700 mb-3">
          Three things to do first
        </p>
        <div className="grid sm:grid-cols-3 gap-3">
          {NEXT_STEPS.map((s, i) => (
            <Link
              key={s.title}
              href={s.href}
              className="group rounded-xl border border-slate-200 bg-white p-4 hover:border-teal-400 hover:shadow-sm transition-all"
            >
              <p className="text-xs font-mono text-slate-400">
                {String(i + 1).padStart(2, '0')}
              </p>
              <p className="mt-2 text-sm font-semibold text-slate-900">{s.title}</p>
              <p className="mt-1 text-xs text-slate-500 leading-relaxed">{s.body}</p>
              <p className="mt-3 text-xs font-medium text-teal-700 group-hover:underline">
                {s.label} →
              </p>
            </Link>
          ))}
        </div>
      </div>

      {/* Video walkthrough placeholder */}
      <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 flex items-center gap-4">
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-white border border-slate-200 text-slate-400 text-lg font-bold">
          ▶
        </div>
        <div className="flex-1 min-w-0">
          <p className="text-sm font-semibold text-slate-900">
            Video walkthrough — coming soon
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            A 4-minute tour of the dashboard, scheduling, and your first care plan.
          </p>
        </div>
        <span className="text-[10px] font-mono uppercase tracking-wider bg-white border border-slate-200 rounded px-2 py-1 text-slate-500">
          Soon
        </span>
      </div>

      {/* Finish */}
      <div className="pt-4 flex justify-end">
        <button
          type="button"
          onClick={onFinish}
          disabled={finishing}
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 text-white px-7 py-3.5 text-base font-bold hover:bg-teal-600 transition-colors shadow-sm disabled:opacity-60"
        >
          {finishing ? 'Finishing…' : 'Go to Dashboard'}
          <span className="text-white/70">→</span>
        </button>
      </div>
    </div>
  );
}
