/**
 * /dashboard/clients/new — three-step intake wizard.
 *
 * The page is a server shell: it loads the org's branches so step 2 has the
 * dropdown options without a follow-up fetch, then hands off to the client
 * `<NewClientForm>` which owns step state, validation, and the final submit
 * to `createClient` (server action).
 */

import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { NewClientForm } from '@/components/clients/NewClientForm';

export default async function NewClientPage() {
  const ctx = await requireUser();
  const supabase = createClient();

  const { data: branches } = await supabase
    .from('branches')
    .select('id, name, is_main_branch')
    .eq('organisation_id', ctx.organisationId)
    .order('is_main_branch', { ascending: false })
    .order('name', { ascending: true });

  const branchOptions = (branches ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    isMain: b.is_main_branch,
  }));

  return (
    <div className="mx-auto max-w-3xl px-4 sm:px-6 py-8 sm:py-12 space-y-6">
      <Link
        href="/dashboard/clients"
        className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 hover:text-teal-700"
      >
        <ArrowLeft size={14} /> Back to clients
      </Link>

      <header className="space-y-1">
        <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
          New client
        </p>
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
          Add a service user
        </h1>
        <p className="text-sm text-slate-500">
          Three quick steps — your progress is saved as you go.
        </p>
      </header>

      <NewClientForm
        branches={branchOptions}
        defaultBranchId={branchOptions.find((b) => b.isMain)?.id ?? branchOptions[0]?.id}
      />
    </div>
  );
}
