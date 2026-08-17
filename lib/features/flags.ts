/**
 * Feature flag catalogue — maps every gated capability to the minimum tier
 * required. Mirrors section 4 of productspec.md ("Feature Access by Tier")
 * line-for-line, so any change here should also update the spec (and vice
 * versa).
 *
 * To add a new gated feature:
 *   1. Add it here with its minimum tier.
 *   2. Use `requireFeature(supabase, orgId, 'your_feature')` in server code
 *      OR `useFeature('your_feature')` in client components
 *      OR wrap the UI in `<FeatureGate feature="your_feature">`.
 *
 * Tier ordering is strict — higher tiers inherit everything lower ones get.
 * Never compare tiers inline; route everything through `tierAtLeast()` so the
 * ordering rule lives in one place.
 */

import { TIERS, type Tier } from '@/types/global';

const TIER_RANK: Record<Tier, number> = {
  basic: 0,
  business: 1,
  enterprise: 2,
};

/** True if `actual` is at the same level or higher than `needed`. */
export function tierAtLeast(needed: Tier, actual: Tier): boolean {
  return TIER_RANK[actual] >= TIER_RANK[needed];
}

/**
 * Every feature flag the platform gates on. The value is the *minimum* tier
 * required — higher tiers inherit automatically.
 *
 * Grouping reflects productspec.md section 4. Keep the order matching the
 * spec so it stays easy to diff.
 */
export const FEATURE_FLAGS = {
  // -------------------------------------------------------------------------
  // BASIC tier (£147.99/mo) — minimum entitlements for any paying agency.
  // -------------------------------------------------------------------------
  dashboard:                     'basic',
  client_management:             'basic',
  scheduling_core:               'basic',
  gps_visit_verification:        'basic',
  visit_logging:                 'basic',
  digital_care_notes:            'basic',
  basic_care_plans:              'basic',
  incident_reporting:            'basic',
  staff_management:              'basic',
  basic_compliance_dashboard:    'basic',
  carer_mobile_app:              'basic',
  family_portal_read:            'basic',
  basic_reports:                 'basic',
  ai_reports_templates:          'basic',
  ai_document_expiry_predictor:  'basic',
  ai_onboarding_assistant:       'basic',
  automated_dbs_renewal:         'basic',
  homecareconnect_listing:       'basic',
  email_support:                 'basic',

  // -------------------------------------------------------------------------
  // BUSINESS tier (£279.99/mo) — full AI suite + CQC + finance.
  // -------------------------------------------------------------------------
  ai_care_plan_generation:       'business',
  ai_risk_assessment_generation: 'business',
  ai_voice_to_note:              'business',
  ai_compliance_monitor:         'business',
  ai_smart_scheduling:           'business',
  ai_family_update_generator:    'business',
  ai_invoice_anomaly_detection:  'business',
  ai_reports_full_nl:            'business',
  emar:                          'business',
  advanced_rostering:            'business',
  cqc_full_compliance_suite:     'business',
  policy_acknowledgement_tracking: 'business',
  billing_and_invoicing:         'business',
  payroll:                       'business',
  mileage_and_expenses:          'business',
  family_portal_full:            'business',
  advanced_reports:              'business',
  homecareconnect_referrals:     'business',
  homecareconnect_priority:      'business',
  homecareconnect_full_profile:  'business',
  homecareconnect_lead_analytics:'business',
  priority_support:              'business',

  // -------------------------------------------------------------------------
  // ENTERPRISE tier (custom) — multi-branch, integrations, SLA.
  // -------------------------------------------------------------------------
  ai_anomaly_detection:          'enterprise',
  ai_carer_wellbeing_monitor:    'enterprise',
  ai_predictive_analytics:       'enterprise',
  multi_branch_management:       'enterprise',
  multi_branch_billing:          'enterprise',
  multi_branch_directory:        'enterprise',
  api_access:                    'enterprise',
  webhooks:                      'enterprise',
  white_label:                   'enterprise',
  sso:                           'enterprise',
  dedicated_success_manager:     'enterprise',
  sla_guarantee:                 'enterprise',
  custom_integrations:           'enterprise',
  homecareconnect_unlimited_leads: 'enterprise',
  homecareconnect_top_placement: 'enterprise',
  custom_lead_volume:            'enterprise',
} as const satisfies Record<string, Tier>;

/** Union of every gated feature key. Use this everywhere instead of `string`. */
export type FeatureFlag = keyof typeof FEATURE_FLAGS;

/** Re-export of `Tier` so callers can `import { Tier } from '@/lib/features/flags'`. */
export type { Tier };

/** Returns every feature flag a tier unlocks (cumulative). */
export function featuresForTier(tier: Tier): FeatureFlag[] {
  return (Object.keys(FEATURE_FLAGS) as FeatureFlag[]).filter((f) =>
    tierAtLeast(FEATURE_FLAGS[f], tier),
  );
}

/** Re-export tier list for components that need a dropdown of all tiers. */
export { TIERS };
