import Link from 'next/link';
import { Coins, FileSpreadsheet, HandCoins } from 'lucide-react';

const payrollModules = [
  'Payroll calculation with shift rates',
  'Regular, overtime, and bank holiday rates',
  'Mileage and expenses',
  'Payroll export and review',
  'Staff payment summaries',
  'Multi-branch pay runs',
];

const payrollWorkflow = [
  'Use logged visit data to calculate time, extras, and bank holiday uplift',
  'Include mileage and approved expenses in the same pay run',
  'Export to finance tools or distribute payroll summaries for sign-off',
  'Track every run with a clean audit trail and review checklist',
];

export default function PayrollPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-amber-700">
          Phase 7 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Billing & payroll
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Payroll becomes a system, not a spreadsheet, with each run tied to real visits, rates,
          allowances, and expenses.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <HandCoins className="h-5 w-5 text-amber-600" />
            <h2 className="text-lg font-semibold text-slate-900">Payroll</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {payrollModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-amber-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Coins className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-semibold text-slate-900">Run workflow</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {payrollWorkflow.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-rose-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <FileSpreadsheet className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Pay run exports</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          The payroll layer turns operational data into clean, reviewable numbers for the finance
          team and a fair, consistent payment flow for carers.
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
          href="/dashboard/reports"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View reporting
        </Link>
      </div>
    </div>
  );
}
