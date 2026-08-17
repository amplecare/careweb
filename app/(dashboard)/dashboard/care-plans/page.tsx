import Link from 'next/link';
import { AlertTriangle, ClipboardCheck, FileText, ShieldCheck } from 'lucide-react';

const carePlanModules = [
  'Digital person-centred care plans',
  'Care plan versioning & change history',
  'Manager review & approval workflow',
  'Carer read & acknowledge workflow',
  'Task checklists linked to each visit',
  'Goals, outcomes, and support-level tracking',
];

const riskModules = [
  'Falls assessment',
  'Environmental risk reviews',
  'Moving & handling risk scoring',
  'COSHH and safeguarding risk notes',
  'Version history and review scheduling',
  'Manager approval trail',
];

const incidentModules = [
  'Incident reporting',
  'Safeguarding concern logging',
  'Escalation and follow-up workflow',
  'Responsible person tracking',
  'Review and closure timeline',
  'Evidence, witness, and action history',
];

export default function CarePlansPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          Phase 5 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Care Plans
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Clinical documentation, risk reviews, and incident workflows are the next
          operational layer after scheduling and visit logging.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-3">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-semibold text-slate-900">Care Plans</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {carePlanModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-teal-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-semibold text-slate-900">Risk assessments</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {riskModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-sky-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-900">Incident management</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {incidentModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <FileText className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Care plan review workflow</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Planned workflow: assessment, review, manager approval, carer acknowledgement,
          and scheduled re-evaluation. This is the backbone for CQC-ready clinical records.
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
          href="/dashboard/incidents"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View incidents
        </Link>
      </div>
    </div>
  );
}
