/**
 * Server-side feature-flag enforcement.
 *
 * Use these from Server Components, Server Actions, Route Handlers, and
 * background jobs whenever the caller already has an `organisationId` in
 * hand. For interactive routes that should read the tier from the active
 * session, prefer [lib/auth/tier.ts] which wraps the same logic with the
 * current user's org and redirects on failure.
 *
 *   ✔  await requireFeature(supabase, org.id, 'emar');     // throws if not entitled
 *   ✔  const tier = await getOrganisationTier(supabase, org.id);
 */

import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { type Tier, isTier } from '@/types/global';
import { type FeatureFlag, FEATURE_FLAGS } from './flags';
import { hasFeature } from './check';

/**
 * Error thrown when an entitlement check fails. Catch this at the API/route
 * boundary to render a 402 (Payment Required) or redirect to the upgrade
 * page — never leak the message verbatim to a non-admin user.
 */
export class FeatureNotEntitledError extends Error {
  readonly feature: FeatureFlag;
  readonly requiredTier: Tier;
  readonly currentTier: Tier;

  constructor(feature: FeatureFlag, requiredTier: Tier, currentTier: Tier) {
    super(
      `Feature "${feature}" requires the ${requiredTier} tier (current: ${currentTier}). ` +
        `Upgrade at /settings/billing.`,
    );
    this.name = 'FeatureNotEntitledError';
    this.feature = feature;
    this.requiredTier = requiredTier;
    this.currentTier = currentTier;
  }
}

/**
 * Loads the subscription tier for the given organisation. Throws if the
 * organisation isn't visible to the caller (RLS) or doesn't exist.
 *
 * Pass a service-role client to bypass RLS — only do that from privileged
 * server code (webhooks, cron, admin actions), never from a route reachable
 * by an end user.
 */
export async function getOrganisationTier(
  supabase: SupabaseClient<Database>,
  organisationId: string,
): Promise<Tier> {
  const { data, error } = await supabase
    .from('organisations')
    .select('subscription_tier')
    .eq('id', organisationId)
    .single();

  if (error || !data) {
    throw new Error(
      `Could not load subscription_tier for organisation ${organisationId}: ` +
        (error?.message ?? 'no row returned'),
    );
  }

  if (!isTier(data.subscription_tier)) {
    throw new Error(
      `Organisation ${organisationId} has unknown tier value "${data.subscription_tier}"`,
    );
  }

  return data.subscription_tier;
}

/**
 * Throws `FeatureNotEntitledError` if the given organisation's current
 * subscription tier doesn't unlock the feature. Otherwise returns void —
 * the caller can proceed with the gated work.
 *
 * Use at the top of any Server Action / Route Handler that performs a gated
 * operation so the check sits next to the code it protects.
 */
export async function requireFeature(
  supabase: SupabaseClient<Database>,
  organisationId: string,
  feature: FeatureFlag,
): Promise<void> {
  const tier = await getOrganisationTier(supabase, organisationId);
  if (!hasFeature(tier, feature)) {
    throw new FeatureNotEntitledError(feature, FEATURE_FLAGS[feature], tier);
  }
}
