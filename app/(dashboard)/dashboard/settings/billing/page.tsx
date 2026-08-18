/**
 * /dashboard/settings/billing — plan, trial status, and tier comparison.
 *
 * Four things across the app already linked here and all of them 404'd: the
 * sidebar's tier-locked nav items, the trial banner's "Upgrade now", the
 * `UpgradePrompt` component, and the branch manager's Enterprise gate. Those
 * are the moments a customer is most inclined to pay, so landing them on a
 * Next.js 404 was the worst possible outcome.
 *
 * Stripe checkout itself is Phase 10. Until then this page does the honest
 * version: shows exactly what you're on, what you'd get, and how to start the
 * conversation — with no fake "Upgrade" button that silently does nothing.
 *
 * `?feature=<flag>` is appended by the sidebar and the feature gates, so the
 * page can call out the specific capability the user just bumped into.
 */

import Link from 'next/link';
import { ArrowLeft, Check, Sparkles } from 'lucide-react';
import { requireUser } from '@/lib/auth/rbac';
import { getCurrentTier } from '@/lib/auth/tier';
import { createClient } from '@/lib/supabase/server';
import { getDaysLeftInTrial } from '@/lib/features/check';
import { FEATURE_FLAGS, featuresForTier } from '@/lib/features/flags';
import { TIER_PRICING, TIERS, type Tier } from '@/types/global';
import { cn } from '@/lib/utils';

const TIER_BLURB: Record<Tier, string> = {
  basic: 'Everything a new agency needs to run compliant care.',
  business: 'Adds eMAR, billing, payroll and the AI layer.',
  enterprise: 'Multi-branch, API access, SSO and white-label.',
};

export default async function BillingSettingsPage({
  searchParams,
}: {
  searchParams: { feature?: string };
}) {
  const ctx = await requireUser();
  const tier = (await getCurrentTier()) ?? 'basic';

  const { data: org } = await createClient()
    .from('organisations')
    .select('trial_ends_at')
    .eq('id', ctx.organisationId)
    .maybeSingle();

  const daysLeft = getDaysLeftInTrial(org?.trial_ends_at ?? null);
  const currentFeatures = featuresForTier(tier);

  // The capability the user was blocked by, if they arrived from a gate.
  // Validated against the real flag list so a hand-typed `?feature=` can't
  // echo arbitrary text back into the page.
  const blockedFeature = searchParams.feature;
  const blockedLabel =
    blockedFeature && blockedFeature in FEATURE_FLAGS
      ? blockedFeature.replace(/_/g, ' ').replace(/^./, (c) => c.toUpperCase())
      : null;

  return (
    <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-10">
      <Link
        href="/dashboard/settings"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900"
      >
        <ArrowLeft size={13} />
        Settings
      </Link>

      <h1 className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
        Billing &amp; subscription
      </h1>
      <p className="mt-1 text-sm text-slate-500">{ctx.organisationName}</p>

      {/* Why you're here, if a gate sent you */}
      {blockedLabel && (
        <div className="mt-5 flex items-start gap-2.5 rounded-xl border border-teal-200 bg-teal-50 px-4 py-3">
          <Sparkles size={15} className="mt-0.5 shrink-0 text-teal-700" aria-hidden />
          <p className="text-sm text-teal-900">
            <strong className="font-bold">{blockedLabel}</strong> isn&apos;t included on
            your current plan. Here&apos;s what each plan covers.
          </p>
        </div>
      )}

      {/* Current plan */}
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-5 sm:p-6">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Current plan
        </p>
        <div className="mt-2 flex flex-wrap items-baseline gap-3">
          <h2 className="text-2xl font-bold text-slate-900">{TIER_PRICING[tier].label}</h2>
          <p className="text-sm text-slate-500">
            {TIER_PRICING[tier].monthlyGbp != null
              ? `£${TIER_PRICING[tier].monthlyGbp!.toFixed(2)} per month`
              : 'Custom pricing'}
          </p>
        </div>
        <p className="mt-2 text-sm text-slate-600">
          {currentFeatures.length} features unlocked.
          {daysLeft > 0 && (
            <>
              {' '}
              Your trial has{' '}
              <strong className="font-bold text-slate-900">
                {daysLeft} {daysLeft === 1 ? 'day' : 'days'}
              </strong>{' '}
              left.
            </>
          )}
        </p>
      </section>

      {/* Tier comparison */}
      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        {TIERS.map((t) => {
          const meta = TIER_PRICING[t];
          const isCurrent = t === tier;
          const count = featuresForTier(t).length;
          return (
            <section
              key={t}
              className={cn(
                'rounded-2xl border bg-white p-5',
                isCurrent ? 'border-teal-500 ring-1 ring-teal-500' : 'border-slate-200',
              )}
            >
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-sm font-bold text-slate-900">{meta.label}</h3>
                {isCurrent && (
                  <span className="rounded-full bg-teal-600 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-white">
                    Current
                  </span>
                )}
              </div>
              <p className="mt-2 text-xl font-bold tracking-tight text-slate-900">
                {meta.monthlyGbp != null ? `£${meta.monthlyGbp.toFixed(2)}` : 'Custom'}
                {meta.monthlyGbp != null && (
                  <span className="text-xs font-medium text-slate-400"> /mo</span>
                )}
              </p>
              <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                {TIER_BLURB[t]}
              </p>
              <p className="mt-3 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                <Check size={12} className="text-teal-600" strokeWidth={3} />
                {count} features
              </p>
            </section>
          );
        })}
      </div>

      {/* Honest note about what isn't wired yet */}
      <section className="mt-4 rounded-2xl border-2 border-dashed border-slate-200 bg-white/60 p-5">
        <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
          Changing plan
        </p>
        <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-600">
          Self-service upgrades run through Stripe, which lands in Phase 10
          alongside the 14-day trial flow and invoicing. Until then, plan changes
          are handled manually — get in touch and we&apos;ll move you the same day.
        </p>
        <a
          href="mailto:hello@caremango.co.uk?subject=Plan%20change"
          className="mt-3 inline-flex items-center gap-1.5 rounded-lg bg-teal-700 px-3.5 py-2 text-sm font-bold text-white transition-colors hover:bg-teal-800"
        >
          Talk to us about upgrading
        </a>
      </section>
    </div>
  );
}
