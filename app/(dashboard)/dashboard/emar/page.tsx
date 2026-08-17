import Link from 'next/link';
import { AlertTriangle, Clock3, Pill } from 'lucide-react';

const eMarModules = [
  'Dose recording',
  'Refusal logging with reason',
  'Missed medication alerts',
  'PRN medication tracking and requests',
  'Controlled drug recording',
  'Medication review dates',
];

const safetyWorkflow = [
  'Schedule and assign each medication task to the right visit',
  'Capture time, dose, method, and staff confirmation',
  'Escalate missed, refused, or high-risk medication events immediately',
  'Keep a full audit trail for CQC and internal review',
];

export default function EMARPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-emerald-700">
          Phase 7 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">eMAR</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Medication management is digitised end to end so the team can see what was given,
          what was refused, and what needs escalation before it becomes a risk.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Pill className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-slate-900">Medication management</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {eMarModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Clock3 className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-semibold text-slate-900">Safety workflow</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {safetyWorkflow.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-sky-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <AlertTriangle className="h-5 w-5 text-amber-600" />
          <h2 className="text-lg font-semibold text-slate-900">Risk escalation</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          High-risk medication, missed doses, and refusals are all flagged to the duty manager
          with the full history attached, so action is immediate and traceable.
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
          href="/dashboard/billing"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View billing & payroll
        </Link>
      </div>
    </div>
  );
}
