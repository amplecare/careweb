'use client';

/**
 * Inline card shown when a user lands on a feature their tier doesn't unlock.
 *
 * Auto-derives the required tier and price from `lib/features/flags.ts`, so
 * each feature only ever needs to be declared once. The CTA links to
 * /settings/billing for Basic→Business jumps, and to /contact for anything
 * that needs Enterprise pricing (no public price).
 */

import Link from 'next/link';
import { TIER_PRICING, type Tier } from '@/types/global';
import { type FeatureFlag, FEATURE_FLAGS } from '@/lib/features/flags';

interface UpgradePromptProps {
  feature: FeatureFlag;
  className?: string;
}

/** Pretty labels for the feature keys that need a non-obvious display name. */
const FEATURE_LABELS: Partial<Record<FeatureFlag, string>> = {
  emar: 'eMAR — Medication Management',
  ai_care_plan_generation: 'AI Care Plan Generation',
  ai_risk_assessment_generation: 'AI Risk Assessment Generator',
  ai_voice_to_note: 'Voice-to-Care-Note AI',
  ai_compliance_monitor: 'AI Compliance Monitor',
  ai_smart_scheduling: 'Smart Scheduling AI',
  ai_family_update_generator: 'AI Family Update Generator',
  ai_invoice_anomaly_detection: 'AI Invoice Anomaly Detection',
  ai_reports_full_nl: 'AI Reporting Assistant',
  ai_anomaly_detection: 'AI Anomaly Detection',
  ai_carer_wellbeing_monitor: 'AI Carer Wellbeing Monitor',
  ai_predictive_analytics: 'AI Predictive Analytics',
  cqc_full_compliance_suite: 'Full CQC Compliance Suite',
  policy_acknowledgement_tracking: 'Staff Policy Acknowledgement Tracking',
  billing_and_invoicing: 'Billing & Invoicing',
  payroll: 'Payroll Calculations',
  mileage_and_expenses: 'Mileage & Expenses',
  family_portal_full: 'Family Portal — Full',
  advanced_rostering: 'Advanced Rostering',
  advanced_reports: 'Advanced Reports & Analytics',
  homecareconnect_priority: 'Priority Placement — Homecareconnect',
  homecareconnect_top_placement: 'Top Placement — Homecareconnect',
  multi_branch_management: 'Multi-branch Management',
  multi_branch_billing: 'Multi-branch Billing',
  multi_branch_directory: 'Multi-branch Directory Profiles',
  api_access: 'API Access',
  webhooks: 'Webhooks',
  white_label: 'White-label Option',
  sso: 'Single Sign-On (SSO)',
  dedicated_success_manager: 'Dedicated Success Manager',
  sla_guarantee: 'SLA Guarantee',
  custom_integrations: 'Custom Integrations',
};

function humanise(key: FeatureFlag): string {
  if (FEATURE_LABELS[key]) return FEATURE_LABELS[key] as string;
  return key
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1))
    .join(' ');
}

function priceLine(tier: Tier): string {
  const meta = TIER_PRICING[tier];
  if (meta.monthlyGbp == null) return 'Contact us';
  return `£${meta.monthlyGbp.toFixed(2)}`;
}

export function UpgradePrompt({ feature, className = '' }: UpgradePromptProps) {
  const requiredTier = FEATURE_FLAGS[feature];
  const meta = TIER_PRICING[requiredTier];
  const featureLabel = humanise(feature);
  const isEnterprise = requiredTier === 'enterprise';

  return (
    <div
      className={`relative overflow-hidden rounded-2xl border border-line bg-bg-card p-8 sm:p-10 text-center ${className}`}
    >
      {/* Soft gradient backdrop so the card has presence on dark surfaces. */}
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 opacity-50"
        style={{
          background:
            'radial-gradient(60% 50% at 50% 0%, rgba(16,185,129,0.10) 0%, transparent 70%)',
        }}
      />

      <div className="relative">
        <p className="text-xs font-mono uppercase tracking-widest text-emerald-400">
          [ Upgrade required ]
        </p>

        <h3 className="mt-3 text-xl sm:text-2xl font-semibold text-fg tracking-tight">
          {featureLabel}
        </h3>

        <p className="mt-2 text-sm sm:text-base text-fg-muted max-w-md mx-auto leading-relaxed">
          This is a{' '}
          <span className="font-medium text-fg">{meta.label}</span>{' '}
          feature.{' '}
          {isEnterprise
            ? 'Talk to our team about pricing for multi-branch and enterprise needs.'
            : `Upgrade to ${meta.label} to unlock it and the rest of the ${meta.label} suite.`}
        </p>

        <div className="mt-6 flex items-baseline justify-center gap-1.5">
          <span className="numeral text-4xl sm:text-5xl font-semibold text-fg">
            {priceLine(requiredTier)}
          </span>
          {!isEnterprise && (
            <span className="text-sm font-mono text-fg-dim">/mo</span>
          )}
        </div>

        <div className="mt-8 flex flex-col sm:flex-row gap-3 justify-center items-center">
          <Link
            href={
              isEnterprise
                ? 'mailto:hello@amplecare.co.uk?subject=Enterprise%20enquiry'
                : `/dashboard/settings/billing?feature=${feature}`
            }
            className="group inline-flex items-center gap-2 rounded-full bg-fg text-bg px-5 py-2.5 text-sm font-semibold hover:bg-emerald-200 transition-colors shadow-[0_0_40px_-12px_rgba(255,255,255,0.4)]"
          >
            {isEnterprise ? 'Contact sales' : 'Upgrade now'}
            <span className="text-bg/70 group-hover:translate-x-0.5 transition-transform">→</span>
          </Link>
          <Link
            href="/#pricing"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-bg-elev px-5 py-2.5 text-sm font-medium text-fg hover:border-line-bright hover:bg-bg-hover transition-colors"
          >
            Compare plans
          </Link>
        </div>
      </div>
    </div>
  );
}
