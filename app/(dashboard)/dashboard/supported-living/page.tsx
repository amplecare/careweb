import Link from 'next/link';
import { ClipboardCheck, HousePlus, ShieldAlert } from 'lucide-react';

const supportedLivingModules = [
  'Outcome tracking',
  'Tenancy and maintenance management',
  'DoLS and MCA workflows',
  'Behaviour support plans',
  'Daily living support logs',
  'Supported living specific reporting',
];

const liveSupportControls = [
  'Outcome progress logs with timestamps',
  'Maintenance requests and resolution tracking',
  'Behaviour incident logging with patterns',
  'Property and tenancy evidence for inspections',
];

export default function SupportedLivingPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          Phase 9 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Supported living</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Supported living teams need deeper outcome tracking, property governance, and lawful
          care recording than a standard domiciliary workflow can provide.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <HousePlus className="h-5 w-5 text-teal-600" />
            <h2 className="text-lg font-semibold text-slate-900">Supported living core</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {supportedLivingModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-teal-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ClipboardCheck className="h-5 w-5 text-indigo-600" />
            <h2 className="text-lg font-semibold text-slate-900">Operational controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {liveSupportControls.map((item) => (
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
          <ShieldAlert className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Legal and quality safeguards</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          Supported living operations need strong safeguards for rights, tenancy, safeguarding,
          and evidence retention so support stays lawful and person-centred.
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
          href="/dashboard/admin"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View admin & settings
        </Link>
      </div>
    </div>
  );
}
