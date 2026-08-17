/**
 * Onboarding root — loads the existing org graph (organisation, main branch,
 * RM, team) and hands it to the client-side Wizard so each step can pre-fill
 * with whatever's already been saved.
 *
 * The initial step is computed server-side: we look at which fields are still
 * blank and skip the user to the earliest incomplete step. Client-side
 * localStorage can still override this so the user can return to a step they
 * stepped back from.
 */

import { requireUser } from '@/lib/auth/rbac';
import { createAdminClient } from '@/lib/supabase/admin';
import { Wizard, type OnboardingState } from './components/Wizard';

export const dynamic = 'force-dynamic';

export default async function OnboardingPage() {
  const ctx = await requireUser();
  const admin = createAdminClient();

  const { data: org } = await admin
    .from('organisations')
    .select('id, name, org_type, cqc_location_id, phone, email, address, logo_url, registered_manager')
    .eq('id', ctx.organisationId)
    .single();

  const { data: branch } = await admin
    .from('branches')
    .select('id, name, address, phone')
    .eq('organisation_id', ctx.organisationId)
    .eq('is_main_branch', true)
    .maybeSingle();

  // Pull existing team — used by the Invite step to count how many seats are
  // still available, and by the Ready step to show what's set up.
  const { data: team } = await admin
    .from('users')
    .select('id, email, first_name, last_name, role')
    .eq('organisation_id', ctx.organisationId)
    .neq('id', ctx.userId)
    .order('created_at', { ascending: true });

  const rmIsCurrentUser = org?.registered_manager === ctx.userId;

  const initialState: OnboardingState = {
    organisation: {
      id: org?.id ?? ctx.organisationId,
      name: org?.name ?? ctx.organisationName,
      orgType: (org?.org_type as OnboardingState['organisation']['orgType']) ?? 'domiciliary',
      cqcLocationId: org?.cqc_location_id ?? '',
      phone: org?.phone ?? '',
      email: org?.email ?? ctx.email,
      address: org?.address ?? '',
      logoUrl: org?.logo_url ?? null,
    },
    branch: {
      id: branch?.id ?? null,
      name: branch?.name ?? 'Main branch',
      address: branch?.address ?? '',
      phone: branch?.phone ?? '',
    },
    registeredManager: {
      iAmRegisteredManager: rmIsCurrentUser || !org?.registered_manager,
      isLinked: !!org?.registered_manager,
    },
    currentUser: {
      id: ctx.userId,
      email: ctx.email,
      firstName: ctx.firstName ?? '',
      lastName: ctx.lastName ?? '',
    },
    team: (team ?? []).map((m) => ({
      id: m.id,
      email: m.email,
      role: m.role as OnboardingState['team'][number]['role'],
      name: [m.first_name, m.last_name].filter(Boolean).join(' ') || m.email,
    })),
  };

  // Decide the starting step from server state — earliest incomplete wins.
  const startStep = (() => {
    if (!org?.address || !org.phone) return 0;       // OrganisationDetails
    if (!branch || !branch.address || !branch.phone) return 1; // FirstBranch
    if (!org.registered_manager) return 2;            // RegisteredManager
    return 3;                                          // InviteTeam (4 = Ready)
  })();

  return <Wizard initialState={initialState} initialStep={startStep} />;
}
