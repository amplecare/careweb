import Link from 'next/link';
import {
  ArrowUpRight,
  Building2,
  Globe,
  Sparkles,
  WalletCards,
} from 'lucide-react';

const directoryModules = [
  'Consumer directory',
  'Agency search by postcode, care type, and budget',
  'Verified agency profiles and CQC badge display',
  'Referral partner and social worker discovery',
  'Lead capture and distribution',
  'Connect reviews and trust signals',
];

const launchReadiness = [
  '14-day free trial flow',
  'Stripe billing and subscription management',
  'Agency profile management',
  'Lead analytics dashboard for Business and Enterprise',
  'Referral partner portal',
  'Launch checklist and operational handoff',
];

export default function HomecareconnectPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-cyan-700">
          Phase 10 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Homecareconnect</h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Homecareconnect turns AmpleCare AI into a growth engine by connecting care agencies with
          families, local authorities, and referral partners through a trusted consumer directory.
        </p>
      </header>

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <Globe className="h-5 w-5 text-cyan-600" />
            <h2 className="text-lg font-semibold text-slate-900">Consumer directory</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            {directoryModules.map((item) => (
              <li key={item} className="flex items-start gap-3">
                <span className="mt-1.5 h-2 w-2 rounded-full bg-cyan-500" aria-hidden />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </section>

        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-3 flex items-center gap-2">
            <ArrowUpRight className="h-5 w-5 text-orange-600" />
            <h2 className="text-lg font-semibold text-slate-900">Lead capture and distribution</h2>
          </div>
          <ul className="space-y-2 text-sm text-slate-700">
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-orange-500" aria-hidden />
              <span>Source tracking across organic, paid, partner, and referral channels</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-orange-500" aria-hidden />
              <span>Instant lead delivery to the agency dashboard with assignment workflow</span>
            </li>
            <li className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-orange-500" aria-hidden />
              <span>Connect referral partner portal for social workers and care navigators</span>
            </li>
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <Building2 className="h-5 w-5 text-violet-600" />
          <h2 className="text-lg font-semibold text-slate-900">Agency profile management</h2>
        </div>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {[
            'Public bio and specialisms',
            'CQC rating and verified badge',
            'Review display and response rate',
            'Placement logic by tier',
            'Lead analytics dashboard',
            'Multi-branch profile management',
          ].map((item) => (
            <div key={item} className="rounded-xl border border-slate-200 bg-slate-50 p-3 text-sm text-slate-700">
              {item}
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
        <div className="flex items-center gap-2">
          <Sparkles className="h-5 w-5 text-slate-600" />
          <h2 className="text-lg font-semibold text-slate-900">Launch readiness</h2>
        </div>
        <ul className="mt-3 space-y-2 text-sm text-slate-700">
          {launchReadiness.map((item) => (
            <li key={item} className="flex items-start gap-3">
              <span className="mt-1.5 h-2 w-2 rounded-full bg-slate-500" aria-hidden />
              <span>{item}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-3 flex items-center gap-2">
          <WalletCards className="h-5 w-5 text-emerald-600" />
          <h2 className="text-lg font-semibold text-slate-900">Commercial controls</h2>
        </div>
        <p className="text-sm text-slate-700">
          The launch layer balances growth with governance: trial onboarding, Stripe subscriptions,
          privacy and cookie controls, and a clear commercial path from free trial to enterprise.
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
