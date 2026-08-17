import Link from 'next/link';
import { notFound } from 'next/navigation';
import { getStaffMember } from '@/app/actions/staff';
import { StaffOperationalForms } from '@/components/staff/StaffOperationalForms';

function sectionCount(items: unknown[] | null | undefined): number {
  return items?.length ?? 0;
}

export default async function StaffDetailPage({
  params,
}: {
  params: { id: string };
}) {
  const staff = await getStaffMember(params.id);
  if (!staff) notFound();

  const sections = [
    { label: 'Skills', count: sectionCount(staff.skills) },
    { label: 'DBS checks', count: sectionCount(staff.dbsChecks) },
    { label: 'Right to work', count: sectionCount(staff.rightToWork) },
    { label: 'Contracts', count: sectionCount(staff.contracts) },
    { label: 'Training', count: sectionCount(staff.trainingRecords) },
    { label: 'Availability', count: sectionCount(staff.availability) },
    { label: 'Unavailability', count: sectionCount(staff.unavailability) },
    { label: 'Mileage', count: sectionCount(staff.mileageExpenses) },
    { label: 'Supervisions', count: sectionCount(staff.supervisions) },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">Staff profile</p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">{staff.fullName}</h1>
          <p className="mt-2 text-sm text-slate-600">
            {staff.email} · {staff.branchName ?? 'Unassigned'} · {staff.employmentType.replace('_', ' ')}
          </p>
        </div>

        <Link
          href="/dashboard/staff"
          className="inline-flex items-center justify-center rounded-full border border-slate-300 px-5 py-2.5 text-sm font-medium text-slate-700 transition hover:border-slate-400 hover:text-slate-950"
        >
          Back to staff
        </Link>
        <Link
          href={`/dashboard/staff/${staff.id}/edit`}
          className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Edit staff
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        {sections.map((section) => (
          <div key={section.label} className="rounded-2xl border border-slate-200 bg-white p-5">
            <p className="text-xs uppercase tracking-[0.2em] text-slate-500">{section.label}</p>
            <p className="mt-2 text-3xl font-semibold text-slate-950">{section.count}</p>
          </div>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Profile</h2>
          <dl className="mt-4 grid gap-4 text-sm sm:grid-cols-2">
            <div>
              <dt className="text-xs text-slate-500">Status</dt>
              <dd className="font-medium text-slate-950">{staff.status}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Phone</dt>
              <dd className="font-medium text-slate-950">{staff.phone ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Employee number</dt>
              <dd className="font-medium text-slate-950">{staff.employeeNumber ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Hourly rate</dt>
              <dd className="font-medium text-slate-950">
                {staff.hourlyRate == null ? 'Not set' : `£${staff.hourlyRate}`}
              </dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">DOB</dt>
              <dd className="font-medium text-slate-950">{staff.dob ?? 'Not set'}</dd>
            </div>
            <div>
              <dt className="text-xs text-slate-500">Vehicle</dt>
              <dd className="font-medium text-slate-950">
                {staff.ownVehicle ? 'Own vehicle' : 'No own vehicle'}
                {staff.ownCar ? ' · own car' : ''}
              </dd>
            </div>
          </dl>
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Latest DBS</h2>
          {staff.dbsChecks.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No DBS records yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.dbsChecks.slice(0, 3).map((check) => (
                <li key={check.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{check.status}</p>
                  <p className="mt-1">{check.check_type} · {check.certificate_number ?? 'No certificate number'}</p>
                  <p className="mt-1">Expiry: {check.expiry_date ?? 'Not set'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Training</h2>
          {staff.trainingRecords.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No training records yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.trainingRecords.slice(0, 5).map((record) => (
                <li key={record.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{record.training_name}</p>
                  <p className="mt-1">
                    {record.provider ?? 'No provider'} · {record.mandatory ? 'mandatory' : 'optional'}
                  </p>
                  <p className="mt-1">Completed: {record.completed_at ?? 'Not set'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Availability</h2>
          {staff.availability.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No availability windows yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.availability.slice(0, 5).map((slot) => (
                <li key={slot.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{slot.day_of_week}</p>
                  <p className="mt-1">{slot.start_time} - {slot.end_time}</p>
                  <p className="mt-1">From: {slot.effective_from}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Unavailability</h2>
          {staff.unavailability.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No unavailability records yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.unavailability.slice(0, 5).map((slot) => (
                <li key={slot.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{slot.reason.replace('_', ' ')}</p>
                  <p className="mt-1">
                    {slot.start_datetime ?? 'No start'} · {slot.end_datetime ?? 'No end'}
                  </p>
                  <p className="mt-1">Approved by: {slot.approved_by ?? 'Not set'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Mileage</h2>
          {staff.mileageExpenses.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No mileage claims yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.mileageExpenses.slice(0, 5).map((expense) => (
                <li key={expense.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{expense.miles ?? 0} miles</p>
                  <p className="mt-1">Amount: £{expense.amount ?? 0}</p>
                  <p className="mt-1">Paid: {expense.paid_at ?? 'Not paid yet'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Supervisions</h2>
          {staff.supervisions.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No supervisions yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.supervisions.slice(0, 5).map((supervision) => (
                <li key={supervision.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{supervision.conducted_at ?? 'Not scheduled'}</p>
                  <p className="mt-1">Next due: {supervision.next_due_at ?? 'Not set'}</p>
                  <p className="mt-1">Signed: {supervision.signed_at ?? 'Not signed'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-3xl border border-slate-200 bg-white p-6">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">Supervision actions</h2>
          {staff.supervisionActions.length === 0 ? (
            <p className="mt-4 text-sm text-slate-500">No actions logged yet.</p>
          ) : (
            <ul className="mt-4 space-y-3 text-sm text-slate-600">
              {staff.supervisionActions.slice(0, 5).map((action) => (
                <li key={action.id} className="rounded-2xl border border-slate-100 bg-slate-50 p-4">
                  <p className="font-medium text-slate-950">{action.action_agreed}</p>
                  <p className="mt-1">Due: {action.due_date ?? 'Not set'}</p>
                  <p className="mt-1">Completed: {action.completed_at ?? 'Open action'}</p>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      <section className="space-y-4">
        <div>
          <h2 className="text-lg font-semibold text-slate-950">Operational records</h2>
          <p className="mt-1 text-sm text-slate-600">
            Add DBS, training, availability, unavailability, mileage, and supervision records here.
          </p>
        </div>

        <StaffOperationalForms carerId={staff.id} />
      </section>
    </div>
  );
}
