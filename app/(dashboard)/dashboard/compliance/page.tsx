import Link from 'next/link';
import { CheckCheck, FileText, ShieldCheck } from 'lucide-react';

const complianceModules = [
  'Compliance score breakdown',
  'Inspection evidence pack',
  'Policy acknowledgement tracking',
  'DoLS management and renewals',
  'Regulation reference mapping',
  'Daily compliance snapshots',
];

const controlAreas = [
  '170+ CQC-aligned policies and versioning',
  'Mandatory staff acceptance and review tracking',
  'Real-time readiness score across all sites',
  'Action list to improve risk and inspection gaps',
  'Evidence collection for inspections and audits',
  'Care quality targets and mitigation plans',
];

export default function CompliancePage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">
          Phase 6 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          CQC compliance suite
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          The agency can monitor standards, evidence inspections, and keep operational
          risk under immediate control before it becomes a regulator issue.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-semibold text-slate-900">CQC compliance suite</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {complianceModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <FileText className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-slate-900">Operational controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {controlAreas.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-emerald-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <CheckCheck className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Compliance readiness workflow</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Score checks, issue triage, action ownership, policy review, and evidence collection
          all feed into a live inspection-readiness picture for managers and directors.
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
          href="/dashboard/alerts"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View alerts engine
        </Link>
      </div>
    </div>
  );
}
