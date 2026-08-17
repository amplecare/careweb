/**
 * Global, app-wide TypeScript types.
 *
 * These mirror the enums defined in `Productspec.md` (sections 3, 4, 7) and
 * are used across the platform — auth checks, feature gates, dashboards,
 * onboarding flows, etc. Keep this file in sync with the database enums
 * once `types/database.ts` is generated from Supabase.
 */

// ---------------------------------------------------------------------------
// Subscription tiers — gate every feature against one of these.
// ---------------------------------------------------------------------------

export const TIERS = ['basic', 'business', 'enterprise'] as const;
export type Tier = (typeof TIERS)[number];

/** Pricing snapshot (£/month) — kept here for display in dashboards. */
export const TIER_PRICING: Record<Tier, { label: string; monthlyGbp: number | null }> = {
  basic: { label: 'Basic', monthlyGbp: 147.99 },
  business: { label: 'Business', monthlyGbp: 279.99 },
  enterprise: { label: 'Enterprise', monthlyGbp: null }, // contact sales
};

// ---------------------------------------------------------------------------
// Roles — RBAC across Agency Hub / Carer App / Family Portal.
// ---------------------------------------------------------------------------

export const USER_ROLES = ['admin', 'manager', 'coordinator', 'carer', 'family'] as const;
export type UserRole = (typeof USER_ROLES)[number];

// ---------------------------------------------------------------------------
// Organisation type — domiciliary vs supported living vs both.
// ---------------------------------------------------------------------------

export const ORG_TYPES = ['domiciliary', 'supported_living', 'both'] as const;
export type OrgType = (typeof ORG_TYPES)[number];

// ---------------------------------------------------------------------------
// Funding type for service users.
// ---------------------------------------------------------------------------

export const FUNDING_TYPES = ['council', 'private', 'nhs', 'mixed'] as const;
export type FundingType = (typeof FUNDING_TYPES)[number];

// ---------------------------------------------------------------------------
// Visit lifecycle status.
// ---------------------------------------------------------------------------

export const VISIT_STATUSES = [
  'scheduled',
  'in_progress',
  'completed',
  'missed',
  'cancelled',
] as const;
export type VisitStatus = (typeof VISIT_STATUSES)[number];

// ---------------------------------------------------------------------------
// Alert severity levels for the alerts engine.
// ---------------------------------------------------------------------------

export const ALERT_SEVERITIES = ['info', 'low', 'medium', 'high', 'critical'] as const;
export type AlertSeverity = (typeof ALERT_SEVERITIES)[number];

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

/** Type guard — does a string match a known tier? */
export function isTier(value: unknown): value is Tier {
  return typeof value === 'string' && (TIERS as readonly string[]).includes(value);
}

/** Type guard — does a string match a known role? */
export function isUserRole(value: unknown): value is UserRole {
  return typeof value === 'string' && (USER_ROLES as readonly string[]).includes(value);
}
