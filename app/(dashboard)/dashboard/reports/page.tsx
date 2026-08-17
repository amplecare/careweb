import Link from 'next/link';
import { BarChart3, Download, TrendingUp } from 'lucide-react';

const reportingModules = [
  'Visit completion rates',
  'Medication compliance reports',
  'Outstanding invoice reports',
  'Revenue reports',
  'Staff performance reports',
  'Occupancy and utilisation tracking',
];

const exportWorkflow = [
  'Export to PDF',
  'Export to CSV',
  'Scheduled report delivery via email',
  'CQC inspection readiness and KPI snapshots',
];

export default function ReportsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
          Phase 7 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Reporting & analytics
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Leaders can see performance, risk, and cashflow in plain English so they can act before
          issues become expensive problems.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <TrendingUp className="h-5 w-5 text-cyan-600" />
            <h2 className="text-lg font-semibold text-slate-900">Operational insights</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {reportingModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-cyan-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Download className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">Export and delivery</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {exportWorkflow.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-indigo-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <BarChart3 className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Executive reporting</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Daily and weekly performance summaries keep teams aligned on quality, cashflow,
          compliance risk, and care delivery across every branch.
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
          href="/dashboard/emar"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View eMAR
        </Link>
      </div>
    </div>
  );
}
