import Link from 'next/link';
import { requireRole } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { StaffCreateForm } from '@/components/staff/StaffCreateForm';

export default async function NewStaffPage() {
  const ctx = await requireRole('manager');
  const supabase = createClient();
  const { data: branches } = await supabase
    .from('branches')
    .select('id, name, is_main_branch')
    .eq('organisation_id', ctx.organisationId)
    .order('is_main_branch', { ascending: false })
    .order('name', { ascending: true });

  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-teal-700">Phase 3</p>
        <h1 className="mt-2 text-3xl font-semibold text-slate-950">Add a carer</h1>
        <p className="mt-2 text-sm text-slate-600">
          Invite a staff member and capture the first HR record in one pass.
        </p>
      </div>

      <StaffCreateForm
        branches={(branches ?? []).map((branch) => ({
          id: branch.id,
          name: branch.name,
          isMain: branch.is_main_branch,
        }))}
      />

      <div className="text-center text-sm text-slate-500">
        <Link href="/dashboard/staff" className="font-medium text-teal-700 hover:underline">
          Back to staff list
        </Link>
      </div>
    </div>
  );
}
