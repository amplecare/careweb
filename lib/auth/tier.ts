/**
 * Subscription tier gates.
 *
 * Every feature gate goes through `hasFeature()` or `requireFeature()` — never
 * inline tier comparisons. That keeps the entitlement matrix in one place
 * ([lib/features/flags.ts]) so when we add a new feature we don't have to
 * audit every check sitting in random components.
 *
 * Tier ordering is strict: basic < business < enterprise. Higher tiers
 * automatically inherit lower-tier features.
 */

import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { Tier } from '@/types/global';
import {
  type FeatureFlag,
  FEATURE_FLAGS,
  tierAtLeast,
} from '@/lib/features/flags';

/** Loads the subscription tier of the signed-in user's org. */
export async function getCurrentTier(): Promise<Tier | null> {
  const supabase = createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) return null;

  // Two simple queries instead of a join — see lib/auth/rbac.ts for context.
  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('organisation_id')
    .eq('id', user.id)
    .single();
  if (profileError || !profile) return null;

  const { data: org, error: orgError } = await supabase
    .from('organisations')
    .select('subscription_tier')
    .eq('id', profile.organisation_id)
    .single();
  if (orgError || !org) return null;

  return org.subscription_tier as Tier;
}

/** Lightweight predicate. Doesn't redirect — useful inside conditional JSX. */
export async function hasFeature(flag: FeatureFlag): Promise<boolean> {
  const tier = await getCurrentTier();
  if (!tier) return false;
  const required = FEATURE_FLAGS[flag];
  return tierAtLeast(required, tier);
}

/** Redirect with a flag in the query string so the upgrade prompt can hydrate. */
export async function requireFeature(flag: FeatureFlag): Promise<void> {
  const allowed = await hasFeature(flag);
  if (!allowed) redirect(`/dashboard?upgrade=${encodeURIComponent(flag)}`);
}
