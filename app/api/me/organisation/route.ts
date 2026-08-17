/**
 * GET /api/me/organisation
 *
 * Returns the signed-in user's organisation, tier, and trial window. This
 * is the endpoint the client-side `OrganisationProvider` hits on mount when
 * it wasn't given pre-fetched data from a Server Component.
 *
 * RLS does the heavy lifting: the anon-key client can only see rows the
 * session is allowed to see, so a forged `userId` wouldn't help an attacker.
 */

import { NextResponse } from 'next/server';
import { createClient } from '@/lib/supabase/server';
import type { OrganisationData } from '@/lib/features/context';

// This route depends on the request cookie (session) so it must not be
// statically optimised.
export const dynamic = 'force-dynamic';

export async function GET(): Promise<NextResponse<OrganisationData | { error: string }>> {
  const supabase = createClient();

  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError || !user) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  // Two queries instead of a join — matches the convention used in
  // [lib/auth/rbac.ts]; the SSR client's join type-parser doesn't yet line
  // up with our hand-maintained Database type.
  const { data: profile, error: profileErr } = await supabase
    .from('users')
    .select('organisation_id')
    .eq('id', user.id)
    .single();

  if (profileErr || !profile) {
    return NextResponse.json({ error: 'No profile' }, { status: 404 });
  }

  const { data: org, error: orgErr } = await supabase
    .from('organisations')
    .select('id, name, subscription_tier, trial_ends_at')
    .eq('id', profile.organisation_id)
    .single();

  if (orgErr || !org) {
    return NextResponse.json({ error: 'No organisation' }, { status: 404 });
  }

  return NextResponse.json({
    id: org.id,
    name: org.name,
    tier: org.subscription_tier as OrganisationData['tier'],
    trialEndsAt: org.trial_ends_at ?? null,
  });
}
