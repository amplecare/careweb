import Link from 'next/link';
import { BellRing, HeartHandshake, ShieldCheck } from 'lucide-react';

const familyModules = [
  'Live visit updates',
  'Visit history',
  'Medication alerts',
  'Notification preferences',
  'Secure messaging with agency',
  'Care plan access view only',
];

const portalControls = [
  'Family member management per service user',
  'Session tracking and access review',
  'Mobile-first experience',
  'Manager-reviewed weekly summaries',
];

export default function FamilyPortalPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-rose-700">
          Phase 9 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Family portal</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Families can stay connected to care in real time without losing control over privacy,
          consent, or communication quality.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <HeartHandshake className="h-5 w-5 text-rose-600" />
            <h2 className="text-lg font-semibold text-slate-900">Family access</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {familyModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-rose-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-emerald-600" />
            <h2 className="text-lg font-semibold text-slate-900">Privacy controls</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {portalControls.map((item) => (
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
          <BellRing className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Family communication workflow</h2>
        </div>
        <p className="mt-3 text-sm text-slate-700">
          The agency can share updates, respond to questions, and keep family members informed
          without exposing sensitive operational data or bypassing manager review.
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
          href="/dashboard/supported-living"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View supported living
        </Link>
      </div>
    </div>
  );
}
