import Link from 'next/link';
import { KeyRound, Settings2, Users } from 'lucide-react';

const adminModules = [
  'Organisation profile management',
  'Branch and user management',
  'Billing and subscription management',
  'Data export and audit retrieval',
  'API and webhook access',
  'SSO and configuration controls',
];

const systemControls = [
  'Granular roles and permissions',
  'Xero and QuickBooks connection management',
  'Maps API and notification configuration',
  'Platform usage and AI token tracking',
];

export default function AdminPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-sky-700">
          Phase 9 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Admin & settings</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          The platform admin layer keeps everything configurable, auditable, and operationally
          safe as the organisation grows.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Settings2 className="h-5 w-5 text-sky-600" />
            <h2 className="text-lg font-semibold text-slate-900">Administration</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {adminModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-sky-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Users className="h-5 w-5 text-violet-600" />
            <h2 className="text-lg font-semibold text-slate-900">System controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {systemControls.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-violet-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Platform governance</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          The admin layer is the control plane for the whole organisation — the rules, the access,
          the integrations, and the operational metrics that keep the platform stable and compliant.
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
          href="/dashboard/family-portal"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View family portal
        </Link>
      </div>
    </div>
  );
}
