import Link from 'next/link';
import { AlertTriangle, CheckCircle2, Clock3, MapPin, Users } from 'lucide-react';

const rosterQueue = [
  {
    time: '08:00',
    client: 'Mia Patel',
    carer: 'Aisha Khan',
    type: 'Personal care',
    status: 'Confirmed',
    branch: 'South Branch',
  },
  {
    time: '09:30',
    client: 'David Morgan',
    carer: 'Liam Foster',
    type: 'Medication support',
    status: 'Travel',
    branch: 'North Branch',
  },
  {
    time: '11:15',
    client: 'Priya Shah',
    carer: 'Tara Ahmed',
    type: 'Companionship',
    status: 'Awaiting check-in',
    branch: 'Central Branch',
  },
  {
    time: '13:45',
    client: 'John Ellis',
    carer: 'Samuel Reed',
    type: 'Meal prep',
    status: 'Ready',
    branch: 'South Branch',
  },
];

const staffingSummary = [
  { label: 'Carers on duty', value: '18', tone: 'emerald' },
  { label: 'Pending cover', value: '3', tone: 'amber' },
  { label: 'Late visits', value: '1', tone: 'red' },
];

export default function SchedulingPage() {
  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700">
          Phase 4 foundation
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">
          Scheduling & Rostering
        </h1>
        <p className="max-w-2xl text-sm text-slate-600">
          A working operations view for rosters, capacity, and live visit readiness.
        </p>
      </header>

      <div className="grid gap-4 md:grid-cols-3">
        {staffingSummary.map((item) => {
          const toneClass =
            item.tone === 'emerald'
              ? 'bg-emerald-100 text-emerald-700'
              : item.tone === 'amber'
                ? 'bg-amber-100 text-amber-700'
                : 'bg-red-100 text-red-700';

          return (
            <div key={item.label} className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
              <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
                {item.label}
              </p>
              <div className="mt-3 flex items-end justify-between gap-2">
                <span className="text-3xl font-bold text-slate-900">{item.value}</span>
                <span
                  className={[
                    'rounded-full px-2 py-1 text-[10px] font-bold uppercase tracking-[0.2em]',
                    toneClass,
                  ].join(' ')}
                >
                  {item.tone}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.45fr_0.85fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-slate-900">Today&apos;s roster</h2>
            <Link
              href="/dashboard/visits"
              className="text-xs font-bold uppercase tracking-[0.2em] text-teal-700"
            >
              Visit log →
            </Link>
          </div>

          <div className="space-y-3">
            {rosterQueue.map((visit) => (
              <div key={`${visit.time}-${visit.client}`} className="rounded-xl border border-slate-200 bg-slate-50 p-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-center gap-3">
                    <div className="flex h-10 w-10 items-center justify-center rounded-full bg-teal-100 text-sm font-bold text-teal-700">
                      {visit.time.split(':')[0]}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{visit.client}</p>
                      <p className="text-xs text-slate-500">{visit.type}</p>
                    </div>
                  </div>

                  <span
                    className={[
                      'inline-flex items-center rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.2em]',
                      visit.status === 'Confirmed'
                        ? 'bg-emerald-100 text-emerald-700'
                        : visit.status === 'Travel'
                          ? 'bg-amber-100 text-amber-700'
                          : visit.status === 'Awaiting check-in'
                            ? 'bg-slate-200 text-slate-700'
                            : 'bg-blue-100 text-blue-700',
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
                    <Users size={14} className="text-slate-400" />
                    {visit.carer}
                  </div>
                  <div className="flex items-center gap-2">
                    <MapPin size={14} className="text-slate-400" />
                    {visit.branch}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>

        <aside className="space-y-4">
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-slate-900">Core roster checks</h2>
            <ul className="mt-4 space-y-3 text-sm text-slate-700">
              <li className="flex items-start gap-3">
                <CheckCircle2 size={16} className="mt-0.5 text-emerald-600" />
                <span>Conflict detection before final approval</span>
              </li>
              <li className="flex items-start gap-3">
                <CheckCircle2 size={16} className="mt-0.5 text-emerald-600" />
                <span>Skill match against client needs</span>
              </li>
              <li className="flex items-start gap-3">
                <AlertTriangle size={16} className="mt-0.5 text-amber-600" />
                <span>One late visit needs a cover decision</span>
              </li>
            </ul>
          </section>

          <section className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-5">
            <p className="text-xs font-bold uppercase tracking-[0.2em] text-slate-500">
              Next build step
            </p>
            <p className="mt-3 text-sm text-slate-700">
              Connect the board to live visits, availability data, and the carer
              assignment engine.
            </p>
          </section>
        </aside>
      </div>

      <div className="flex gap-3">
        <Link
          href="/dashboard"
          className="inline-flex items-center rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Back to dashboard
        </Link>
        <Link
          href="/dashboard/visits"
          className="inline-flex items-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          View visit tracking
        </Link>
      </div>
    </div>
  );
}

