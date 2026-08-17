import Link from 'next/link';
import { FileWarning, ShieldAlert } from 'lucide-react';

const incidentFocus = [
  'Falls and medication errors',
  'Safeguarding concerns and escalation',
  'Near misses and complaint handling',
  'Responsible person tracking',
  'Review, closure, and follow-up workflow',
];

export default function IncidentsPage() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
          Phase 5 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Incident management
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Safeguarding, incident logging, and escalation ensure issues are documented,
          reviewed, and closed properly.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldAlert className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-900">Priority incident areas</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {incidentFocus.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
          <div className="flex items-center gap-2">
            <FileWarning className="h-5 w-5 text-slate-600" />
            <h2 className="text-lg font-semibold text-slate-900">Workflow</h2>
          </div>
          <p className="mt-3 text-sm text-slate-700">
            Log the incident, assign the responsible person, escalate where needed,
            capture evidence, and close it only after a managed review cycle.
          </p>
        </section>
      </div>

      <div className="flex gap-3">
        <Link
          href="/dashboard/care-plans"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Back to care plans
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Dashboard home
        </Link>
      </div>
    </div>
  );
}
