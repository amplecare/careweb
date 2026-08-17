/**
 * Protected dashboard layout.
 *
 *  1. Requires an authenticated user (redirects to /login otherwise).
 *  2. Sends users who haven't finished onboarding to /onboarding so the rest
 *     of the app can assume an org has a name + address.
 *  3. Loads the organisation row + every branch the user can see, so the
 *     header's branch selector + the trial banner have data on first paint
 *     (no client-side fetch flash).
 *  4. Wraps everything in `OrganisationProvider` so any client component
 *     under /dashboard can read the org via `useOrganisation()` etc.
 *
 * The actual shell chrome lives in `DashboardShell` — a client component
 * because it owns the sidebar collapse + notification panel open/close
 * state. Server components for everything that can stay server-side
 * (the page bodies); client components only where interactivity is needed.
 */

import { redirect } from 'next/navigation';
import { requireOrgContext } from '@/lib/auth/rbac';
import { createAdminClient } from '@/lib/supabase/admin';
import { OrganisationProvider, type OrganisationData } from '@/lib/features/context';
import { DashboardShell, type BranchSummary } from './components/DashboardShell';
import type { Tier } from '@/types/global';

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const ctx = await requireOrgContext();

  const admin = createAdminClient();
  const { data: org } = await admin
    .from('organisations')
    .select('id, name, subscription_tier, trial_ends_at, onboarding_completed_at, logo_url')
    .eq('id', ctx.organisationId)
    .single();

  // Defence-in-depth — the middleware should already bounce these users to
  // /onboarding, but server-side checks belt-and-braces the redirect.
  if (!org?.onboarding_completed_at) {
    redirect('/onboarding');
  }

  const { data: branches } = await admin
    .from('branches')
    .select('id, name, is_main_branch')
    .eq('organisation_id', ctx.organisationId)
    .order('is_main_branch', { ascending: false })
    .order('name', { ascending: true });

  const initialOrganisation: OrganisationData = {
    id: org.id,
    name: org.name,
    tier: org.subscription_tier as Tier,
    trialEndsAt: org.trial_ends_at,
  };

  const branchSummaries: BranchSummary[] = (branches ?? []).map((b) => ({
    id: b.id,
    name: b.name,
    isMain: b.is_main_branch,
  }));

  return (
    <OrganisationProvider initialOrganisation={initialOrganisation}>
      <DashboardShell
        organisation={{
          id: org.id,
          name: org.name,
          logoUrl: org.logo_url ?? null,
        }}
        branches={branchSummaries}
        currentUser={{
          id: ctx.userId,
          email: ctx.email,
          firstName: ctx.firstName,
          lastName: ctx.lastName,
          role: ctx.role,
        }}
      >
        {children}
      </DashboardShell>
    </OrganisationProvider>
  );
}
