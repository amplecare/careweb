'use client';

/**
 * Client-side organisation context.
 *
 * Holds the signed-in user's organisation, tier, and trial status — fetched
 * once when the dashboard layout mounts. Components anywhere inside the
 * tree can then call:
 *
 *   const org    = useOrganisation();      // full state
 *   const tier   = useTier();              // 'basic' | 'business' | …
 *   const can    = useFeature('emar');     // boolean, gated by tier
 *   const trial  = useTrialStatus();       // { isActive, isExpired, daysLeft }
 *
 * The provider can be hydrated two ways:
 *   1. Pass `initialOrganisation` from a Server Component (preferred — no
 *      flash of empty state on first render).
 *   2. Skip the prop entirely and let the provider fetch from
 *      `/api/me/organisation` on mount.
 */

import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { type Tier } from '@/types/global';
import { type FeatureFlag } from './flags';
import {
  getDaysLeftInTrial,
  hasFeature,
  isTrialActive,
  isTrialExpired,
} from './check';

export interface OrganisationData {
  id: string;
  name: string;
  tier: Tier;
  /** ISO timestamp string, or null if the org never had a trial. */
  trialEndsAt: string | null;
}

interface OrganisationContextValue {
  organisation: OrganisationData | null;
  loading: boolean;
  /** Forces a re-fetch from /api/me/organisation. */
  refresh: () => Promise<void>;
}

const OrganisationContext = createContext<OrganisationContextValue>({
  organisation: null,
  loading: true,
  refresh: async () => {},
});

interface OrganisationProviderProps {
  children: ReactNode;
  /** Pre-fetched from a Server Component — skips the on-mount fetch. */
  initialOrganisation?: OrganisationData | null;
}

export function OrganisationProvider({
  children,
  initialOrganisation,
}: OrganisationProviderProps) {
  const [organisation, setOrganisation] = useState<OrganisationData | null>(
    initialOrganisation ?? null,
  );
  // Only "loading" if we don't already have data and the caller hasn't told
  // us explicitly that there is no organisation (initialOrganisation === null).
  const [loading, setLoading] = useState(initialOrganisation === undefined);

  async function refresh() {
    setLoading(true);
    try {
      const res = await fetch('/api/me/organisation', { cache: 'no-store' });
      if (!res.ok) {
        setOrganisation(null);
        return;
      }
      const data = (await res.json()) as OrganisationData;
      setOrganisation(data);
    } catch {
      setOrganisation(null);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    // If the caller passed initial data (or explicitly null), don't fetch.
    if (initialOrganisation !== undefined) return;
    let cancelled = false;
    (async () => {
      try {
        const res = await fetch('/api/me/organisation', { cache: 'no-store' });
        if (cancelled) return;
        if (!res.ok) {
          setOrganisation(null);
          return;
        }
        const data = (await res.json()) as OrganisationData;
        if (!cancelled) setOrganisation(data);
      } finally {
        if (!cancelled) setLoading(false);
      }
    })();
    return () => {
      cancelled = true;
    };
    // initialOrganisation is read once on mount only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const value = useMemo(
    () => ({ organisation, loading, refresh }),
    [organisation, loading],
  );

  return (
    <OrganisationContext.Provider value={value}>
      {children}
    </OrganisationContext.Provider>
  );
}

// ---------------------------------------------------------------------------
// Hooks
// ---------------------------------------------------------------------------

/** Returns the full organisation state — null while loading or signed-out. */
export function useOrganisation(): OrganisationContextValue {
  return useContext(OrganisationContext);
}

/** Returns the current org's subscription tier, or null if not loaded yet. */
export function useTier(): Tier | null {
  return useContext(OrganisationContext).organisation?.tier ?? null;
}

/**
 * Boolean — does the current org's tier unlock this feature?
 * Falls back to `false` while loading so gated UI doesn't briefly flash.
 */
export function useFeature(feature: FeatureFlag): boolean {
  const tier = useTier();
  return tier ? hasFeature(tier, feature) : false;
}

export interface TrialStatus {
  isActive: boolean;
  isExpired: boolean;
  daysLeft: number;
}

/** Trial status derived from the current org's `trial_ends_at`. */
export function useTrialStatus(): TrialStatus {
  const trialEndsAt = useContext(OrganisationContext).organisation?.trialEndsAt ?? null;
  return {
    isActive: isTrialActive(trialEndsAt),
    isExpired: isTrialExpired(trialEndsAt),
    daysLeft: getDaysLeftInTrial(trialEndsAt),
  };
}
