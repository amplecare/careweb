import Link from 'next/link';
import { BellRing, Clock3, ShieldAlert } from 'lucide-react';

const alertsModules = [
  'Late visit',
  'Missed visit',
  'Missed medication',
  'Medication refusal',
  'Safeguarding concern',
  'DBS expiry',
  'Training expiry',
  'Right to work expiry',
  'Compliance score drop',
];

const engineFeatures = [
  'Escalation chains',
  'Alert resolution tracking',
  'Real-time push notifications',
  'Email notifications',
  'Escalation logs and ownership',
  'Configurable thresholds and routes',
];

export default function AlertsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
          Phase 6 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Alerts & notifications engine
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Critical issues are detected early, routed to the right people, and tracked all the
          way through resolution so nothing slips through the cracks.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <BellRing className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-900">Alert types</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {alertsModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-red-600" />
            <h2 className="text-lg font-semibold text-slate-900">Response controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {engineFeatures.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-red-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <Clock3 className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Escalation workflow</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Trigger, triage, notify, escalate, resolve, and log every action. The agency gets a
          single source of truth for ongoing operational risk and compliance issues.
        </p>
      </section>

      <div className="flex gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to dashboard
        </Link>
        <Link
          href="/dashboard/compliance"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View compliance suite
        </Link>
      </div>
    </div>
  );
}
