/**
 * /dashboard/clients/[id]/edit — change an existing client's record.
 *
 * `OverviewTab` has pointed at this route since the profile was built, but the
 * page never existed, which left `updateClient` unreachable from the UI: a
 * client was effectively write-once, and "on hold" was an unreachable status.
 *
 * Coordinator-and-above only. Carers can read a client (they need the care
 * details to do the visit) but must not silently rewrite the record.
 */

import { notFound, redirect } from 'next/navigation';
import { requireUser, roleAtLeast } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { getClient } from '@/app/actions/clients';
import { EditClientForm } from '@/components/clients/EditClientForm';

export default async function EditClientPage({
  params,
}: {
  params: { id: string };
}) {
  const ctx = await requireUser();
  if (!roleAtLeast('coordinator', ctx.role)) {
    redirect(`/dashboard/clients/${params.id}`);
  }

  const client = await getClient(params.id);
  if (!client) notFound();

  const { data: branchRows } = await createClient()
    .from('branches')
    .select('id, name, is_main_branch')
    .eq('organisation_id', ctx.organisationId)
    .order('is_main_branch', { ascending: false })
    .order('name', { ascending: true });

  return (
    <EditClientForm
      client={client}
      branches={(branchRows ?? []).map((b) => ({
        id: b.id,
        name: b.name,
        isMain: b.is_main_branch,
      }))}
    />
  );
}
