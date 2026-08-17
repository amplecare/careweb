import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Clock3, MapPin, ShieldCheck } from 'lucide-react';

const visitRows = [
  {
    time: '08:00 - 09:15',
    client: 'Mia Patel',
    carer: 'Aisha Khan',
    status: 'Completed',
    location: '4 Oak Street',
  },
  {
    time: '09:30 - 10:45',
    client: 'David Morgan',
    carer: 'Liam Foster',
    status: 'In progress',
    location: '12 Pine Court',
  },
  {
    time: '11:15 - 12:30',
    client: 'Priya Shah',
    carer: 'Tara Ahmed',
    status: 'Awaiting check-in',
    location: '9 Willow Road',
  },
  {
    time: '13:45 - 15:00',
    client: 'John Ellis',
    carer: 'Samuel Reed',
    status: 'Needs review',
    location: '21 Cedar Avenue',
  },
];

const visitHealth = [
  { label: 'GPS verified', value: '96%', tone: 'emerald' },
  { label: 'Attendance compliance', value: '99%', tone: 'emerald' },
  { label: 'Exceptions', value: '2', tone: 'amber' },
];

export default function VisitsPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-700">
          Phase 4 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Visit logging
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          Proof of care, route status, and exceptions all in one operational view.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {visitHealth.map((item) => (
          <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              {item.label}
            </p>
            <div className="mt-3 flex items-center justify-between gap-3">
              <span className="text-3xl font-bold text-slate-900">{item.value}</span>
              <span
                className={[
                  'rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.2em]',
                  item.tone === 'emerald' && 'bg-emerald-100 text-emerald-700',
                  item.tone === 'amber' && 'bg-amber-100 text-amber-700',
                ].join(' ')}
              >
                {item.tone}
              </span>
            </div>
          </div>
        ))}
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between gap-3">
          <h2 className="text-lg font-semibold text-slate-900">Todays visits</h2>
          <Link
            href="/dashboard/scheduling"
            className="text-xs font-bold uppercase tracking-[0.2em] text-indigo-700"
          >
            Scheduling →
          </Link>
        </div>

        <div className="space-y-3">
          {visitRows.map((visit) => (
            <div key={`${visit.client}-${visit.time}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <p className="font-semibold text-slate-900">{visit.client}</p>
                  <p className="text-xs text-slate-500">Carer: {visit.carer}</p>
                </div>

                <span
                  className={[
                    'inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]',
                    visit.status === 'Completed' && 'bg-emerald-100 text-emerald-700',
                    visit.status === 'In progress' && 'bg-blue-100 text-blue-700',
                    visit.status === 'Awaiting check-in' && 'bg-slate-200 text-slate-700',
                    visit.status === 'Needs review' && 'bg-amber-100 text-amber-700',
                  ].join(' ')}
                >
                  {visit.status}
                </span>
              </div>

              <div className="mt-3 grid gap-2 text-xs text-slate-600 sm:grid-cols-3">
                <div className="flex items-center gap-2">
                  <Clock3 size={14} className="text-slate-400" />
                  {visit.time}
                </div>
                <div className="flex items-center gap-2">
                  <MapPin size={14} className="text-slate-400" />
                  {visit.location}
                </div>
                <div className="flex items-center gap-2">
                  <ShieldCheck size={14} className="text-slate-400" />
                  {visit.status === 'Needs review' ? 'Review action' : 'On track'}
                </div>
              </div>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <h2 className="text-lg font-semibold text-slate-900">Operational exceptions</h2>
        <ul className="mt-4 space-y-3 text-sm text-slate-700">
          <li className="flex items-start gap-3">
            <AlertTriangle size={16} className="mt-0.5 text-amber-600" />
            <span>Late visit flagged on the north route; cover accepted by backup carer.</span>
          </li>
          <li className="flex items-start gap-3">
            <CheckCircle2 size={16} className="mt-0.5 text-emerald-600" />
            <span>All GPS check-ins are verified for the current roster block.</span>
          </li>
        </ul>
      </section>

      <div className="flex gap-3">
        <Link
          href="/dashboard/scheduling"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          Back to scheduling
        </Link>
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Dashboard home
        </Link>
      </div>
    </div>
  );
}
