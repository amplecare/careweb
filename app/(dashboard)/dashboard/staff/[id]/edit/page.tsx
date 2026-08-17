import { notFound, redirect } from 'next/navigation';
import { requireRole } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { getStaffMember } from '@/app/actions/staff';
import { StaffEditForm } from '@/components/staff/StaffEditForm';

export default async function EditStaffPage({
  params,
}: {
  params: { id: string };
}) {
  const ctx = await requireRole('manager');
  if (!ctx) redirect('/dashboard/staff');

  const staff = await getStaffMember(params.id);
  if (!staff) notFound();

  const { data: branches } = await createClient()
    .from('branches')
    .select('id, name, is_main_branch')
    .eq('organisation_id', ctx.organisationId)
    .order('is_main_branch', { ascending: false })
    .order('name', { ascending: true });

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">Phase 3</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Edit staff member</h1>
        <p className="mt-2 text-sm text-slate-600">
          Update the carer&apos;s HR details, status, and branch assignment.
        </p>
      </div>

      <StaffEditForm
        staff={staff}
        branches={(branches ?? []).map((branch) => ({
          id: branch.id,
          name: branch.name,
          isMain: branch.is_main_branch,
        }))}
      />
    </div>
  );
}
