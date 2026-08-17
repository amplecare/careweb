import Link from 'next/link';
import { Gauge, ReceiptText, ShieldCheck } from 'lucide-react';

const billingModules = [
  'Auto-generated invoices',
  'Council billing support',
  'Private and NHS billing flows',
  'Payment recording and status tracking',
  'Invoice line-item breakdowns',
  'Credit notes and corrections',
];

const financeControls = [
  'Billing rates management across branches and care types',
  'Xero and QuickBooks export readiness',
  'Revenue and outstanding invoice tracking',
  'Multi-branch billing for Enterprise organisations',
];

export default function BillingPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-violet-700">
          Phase 7 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Billing & payroll
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          The agency can turn visit data and staffing patterns into invoices and payroll without
          manual spreadsheets or missed payments.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ReceiptText className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-semibold text-slate-900">Billing</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {billingModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-semibold text-slate-900">Finance controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {financeControls.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-teal-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <Gauge className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Finance overview</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Each invoice and each payroll run traces back to actual visit data, mileage, and care
          rates, which makes the numbers clean and the finance team much calmer.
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
          href="/dashboard/payroll"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View payroll
        </Link>
      </div>
    </div>
  );
}
