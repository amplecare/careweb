import Link from 'next/link';
import { getStaffMembers } from '@/app/actions/staff';

export default async function StaffPage() {
  const { rows, total } = await getStaffMembers({ pageSize: 100 });

  const activeCount = rows.filter((row) => row.status === 'active').length;
  const inactiveCount = rows.filter((row) => row.status === 'inactive').length;
  const archivedCount = rows.filter((row) => row.status === 'archived').length;

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">
            Phase 3
          </p>
          <h1 className="mt-2 text-3xl font-semibold text-slate-950">Staff & HR</h1>
          <p className="mt-2 max-w-2xl text-sm text-slate-600">
            Carer profiles, DBS status, training records, and availability live here.
          </p>
        </div>

        <Link
          href="/dashboard/staff/new"
          className="inline-flex items-center justify-center rounded-full bg-slate-950 px-5 py-2.5 text-sm font-medium text-white transition hover:bg-slate-800"
        >
          Add carer
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Total staff</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{total}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Active</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">{activeCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-5">
          <p className="text-xs uppercase tracking-[0.2em] text-slate-500">Inactive / archived</p>
          <p className="mt-2 text-3xl font-semibold text-slate-950">
            {inactiveCount + archivedCount}
          </p>
        </div>
      </div>

      <div className="overflow-hidden rounded-3xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-200 px-6 py-4">
          <h2 className="text-sm font-semibold uppercase tracking-[0.2em] text-slate-500">
            Carers
          </h2>
        </div>

        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center">
            <p className="text-lg font-medium text-slate-900">No staff yet</p>
            <p className="mt-2 text-sm text-slate-500">
              Start by adding your first carer. Their DBS, training, and availability will sit
              behind the profile once the route is built out.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-slate-200 text-sm">
              <thead className="bg-slate-50 text-left text-xs uppercase tracking-[0.2em] text-slate-500">
                <tr>
                  <th className="px-6 py-3">Name</th>
                  <th className="px-6 py-3">Email</th>
                  <th className="px-6 py-3">Branch</th>
                  <th className="px-6 py-3">Employment</th>
                  <th className="px-6 py-3">Status</th>
                  <th className="px-6 py-3">DBS</th>
                  <th className="px-6 py-3">Training</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {rows.map((row) => (
                  <tr key={row.id} className="hover:bg-slate-50/70">
                    <td className="px-6 py-4 font-medium text-slate-950">
                      <Link href={`/dashboard/staff/${row.id}`} className="hover:underline">
                        {row.fullName}
                      </Link>
                    </td>
                    <td className="px-6 py-4 text-slate-600">{row.email}</td>
                    <td className="px-6 py-4 text-slate-600">{row.branchName ?? 'Unassigned'}</td>
                    <td className="px-6 py-4 text-slate-600">{row.employmentType.replace('_', ' ')}</td>
                    <td className="px-6 py-4 text-slate-600">{row.status}</td>
                    <td className="px-6 py-4 text-slate-600">
                      {row.latestDbsStatus ?? 'Not checked'}
                      {row.latestDbsExpiryDate ? ` · ${row.latestDbsExpiryDate}` : ''}
                    </td>
                    <td className="px-6 py-4 text-slate-600">{row.trainingCount}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
