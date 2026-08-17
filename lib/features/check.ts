/**
 * Pure feature-flag and trial helpers — no DB, no React, no env access.
 *
 * Safe to import from anywhere: server components, client components, edge
 * handlers, tests. Anything that needs to *load* the tier or trial state
 * lives in [server.ts] or [context.tsx]; this file just answers questions
 * once you already have those values in hand.
 */

import { type Tier } from '@/types/global';
import { type FeatureFlag, FEATURE_FLAGS, tierAtLeast } from './flags';

const MS_PER_DAY = 1000 * 60 * 60 * 24;

/** True iff the given tier unlocks the requested feature. */
export function hasFeature(tier: Tier, feature: FeatureFlag): boolean {
  return tierAtLeast(FEATURE_FLAGS[feature], tier);
}

/**
 * The minimum tier a feature requires. Useful for upgrade prompts —
 * `getUpgradeTier('emar')` → `'business'`.
 */
export function getUpgradeTier(feature: FeatureFlag): Tier {
  return FEATURE_FLAGS[feature];
}

// ---------------------------------------------------------------------------
// Trial helpers — operate on the `organisations.trial_ends_at` value, which
// is either a Postgres timestamptz string ("2026-05-26T12:00:00Z") or null.
// ---------------------------------------------------------------------------

/** True iff the trial window is currently open (end in the future). */
export function isTrialActive(trialEndsAt: string | null): boolean {
  if (!trialEndsAt) return false;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return false;
  return end > Date.now();
}

/**
 * True iff the org *had* a trial that has now ended. Returns false if the
 * org never had a trial (trialEndsAt is null) — use `isTrialActive` for the
 * opposite check.
 */
export function isTrialExpired(trialEndsAt: string | null): boolean {
  if (!trialEndsAt) return false;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return false;
  return end <= Date.now();
}

/**
 * Days remaining in the trial, rounded *up* so we never show "0 days left"
 * while the clock is still ticking. Returns 0 once expired (never negative).
 */
export function getDaysLeftInTrial(trialEndsAt: string | null): number {
  if (!trialEndsAt) return 0;
  const end = new Date(trialEndsAt).getTime();
  if (Number.isNaN(end)) return 0;
  const ms = end - Date.now();
  if (ms <= 0) return 0;
  return Math.ceil(ms / MS_PER_DAY);
}
