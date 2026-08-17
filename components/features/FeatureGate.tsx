'use client';

/**
 * Conditionally renders its children based on the current organisation's
 * subscription tier. Drop one around any UI that should be gated to a
 * paid tier — the component reads the tier from `OrganisationProvider`
 * (which the dashboard layout wraps), so no props beyond `feature` are
 * required.
 *
 *   <FeatureGate feature="emar">
 *     <MedicationGrid />
 *   </FeatureGate>
 *
 *   <FeatureGate feature="ai_voice_to_note" silent>
 *     <DictateButton />        {silent: hide entirely when not entitled}
 *   </FeatureGate>
 *
 *   <FeatureGate feature="payroll" fallback={<ComingSoonNote />}>
 *     <PayrollExport />
 *   </FeatureGate>
 */

import { type ReactNode } from 'react';
import { type FeatureFlag } from '@/lib/features/flags';
import { useFeature, useOrganisation } from '@/lib/features/context';
import { UpgradePrompt } from './UpgradePrompt';

interface FeatureGateProps {
  feature: FeatureFlag;
  children: ReactNode;
  /** Hide the gate entirely when not entitled (no upgrade prompt). */
  silent?: boolean;
  /** Custom fallback to render in place of the default `UpgradePrompt`. */
  fallback?: ReactNode;
}

export function FeatureGate({ feature, children, silent, fallback }: FeatureGateProps) {
  const enabled = useFeature(feature);
  const { loading } = useOrganisation();

  // Render nothing until we know the tier — avoids a flash of either the
  // gated content OR the upgrade prompt while the org loads.
  if (loading) return null;

  if (enabled) return <>{children}</>;
  if (silent) return null;
  if (fallback !== undefined) return <>{fallback}</>;
  return <UpgradePrompt feature={feature} />;
}
