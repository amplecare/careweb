/**
 * Feature flag + trial helper tests + FeatureGate/UpgradePrompt component
 * tests. All unit-level — no DB, no network.
 */

import { render, screen } from '@testing-library/react';
import {
  hasFeature,
  isTrialActive,
  isTrialExpired,
  getDaysLeftInTrial,
  getUpgradeTier,
} from '@/lib/features/check';
import { FEATURE_FLAGS, tierAtLeast } from '@/lib/features/flags';
import {
  OrganisationProvider,
  type OrganisationData,
} from '@/lib/features/context';
import { FeatureGate } from '@/components/features/FeatureGate';
import { UpgradePrompt } from '@/components/features/UpgradePrompt';

const DAY = 1000 * 60 * 60 * 24;

function fixtureOrg(overrides: Partial<OrganisationData> = {}): OrganisationData {
  return {
    id: '00000000-0000-0000-0000-000000000001',
    name: 'Test Agency',
    tier: 'basic',
    trialEndsAt: null,
    ...overrides,
  };
}

describe('feature flag helpers', () => {
  describe('hasFeature', () => {
    test('returns true when tier meets the requirement exactly', () => {
      expect(hasFeature('basic', 'dashboard')).toBe(true);
      expect(hasFeature('business', 'emar')).toBe(true);
      expect(hasFeature('enterprise', 'multi_branch_management')).toBe(true);
    });

    test('returns true when tier is higher than the requirement', () => {
      expect(hasFeature('business', 'dashboard')).toBe(true);
      expect(hasFeature('enterprise', 'emar')).toBe(true);
      expect(hasFeature('enterprise', 'dashboard')).toBe(true);
    });

    test('returns false when tier is lower than the requirement', () => {
      expect(hasFeature('basic', 'emar')).toBe(false);
      expect(hasFeature('basic', 'ai_care_plan_generation')).toBe(false);
      expect(hasFeature('business', 'multi_branch_management')).toBe(false);
      expect(hasFeature('business', 'api_access')).toBe(false);
    });
  });

  describe('tierAtLeast', () => {
    test('strict order: basic < business < enterprise', () => {
      expect(tierAtLeast('basic', 'enterprise')).toBe(true);
      expect(tierAtLeast('basic', 'business')).toBe(true);
      expect(tierAtLeast('business', 'business')).toBe(true);
      expect(tierAtLeast('enterprise', 'business')).toBe(false);
      expect(tierAtLeast('business', 'basic')).toBe(false);
    });
  });

  describe('isTrialActive', () => {
    test('returns true when end is in the future', () => {
      const future = new Date(Date.now() + 7 * DAY).toISOString();
      expect(isTrialActive(future)).toBe(true);
    });
    test('returns false when end is in the past', () => {
      const past = new Date(Date.now() - DAY).toISOString();
      expect(isTrialActive(past)).toBe(false);
    });
    test('returns false when trialEndsAt is null', () => {
      expect(isTrialActive(null)).toBe(false);
    });
    test('returns false when trialEndsAt is malformed', () => {
      expect(isTrialActive('not-a-date')).toBe(false);
    });
  });

  describe('isTrialExpired', () => {
    test('returns true when end is in the past', () => {
      const past = new Date(Date.now() - DAY).toISOString();
      expect(isTrialExpired(past)).toBe(true);
    });
    test('returns false when end is in the future', () => {
      const future = new Date(Date.now() + DAY).toISOString();
      expect(isTrialExpired(future)).toBe(false);
    });
    test('returns false when trialEndsAt is null', () => {
      expect(isTrialExpired(null)).toBe(false);
    });
  });

  describe('getDaysLeftInTrial', () => {
    test('returns ceil(days) when in the future', () => {
      const t = new Date(Date.now() + 3.4 * DAY).toISOString();
      expect(getDaysLeftInTrial(t)).toBe(4);
    });
    test('returns 0 when already expired', () => {
      const past = new Date(Date.now() - DAY).toISOString();
      expect(getDaysLeftInTrial(past)).toBe(0);
    });
    test('returns 0 for null', () => {
      expect(getDaysLeftInTrial(null)).toBe(0);
    });
  });

  describe('getUpgradeTier', () => {
    test('returns the minimum tier each feature requires', () => {
      expect(getUpgradeTier('dashboard')).toBe('basic');
      expect(getUpgradeTier('emar')).toBe('business');
      expect(getUpgradeTier('ai_care_plan_generation')).toBe('business');
      expect(getUpgradeTier('multi_branch_management')).toBe('enterprise');
      expect(getUpgradeTier('sso')).toBe('enterprise');
    });

    test('matches FEATURE_FLAGS catalogue 1:1', () => {
      for (const [feature, tier] of Object.entries(FEATURE_FLAGS)) {
        expect(getUpgradeTier(feature as keyof typeof FEATURE_FLAGS)).toBe(tier);
      }
    });
  });
});

describe('<FeatureGate />', () => {
  test('renders children when the current tier unlocks the feature', () => {
    render(
      <OrganisationProvider initialOrganisation={fixtureOrg({ tier: 'business' })}>
        <FeatureGate feature="emar">
          <p>eMAR is live</p>
        </FeatureGate>
      </OrganisationProvider>,
    );
    expect(screen.getByText('eMAR is live')).toBeInTheDocument();
  });

  test('renders UpgradePrompt when the tier is insufficient', () => {
    render(
      <OrganisationProvider initialOrganisation={fixtureOrg({ tier: 'basic' })}>
        <FeatureGate feature="emar">
          <p>eMAR is live</p>
        </FeatureGate>
      </OrganisationProvider>,
    );
    expect(screen.queryByText('eMAR is live')).not.toBeInTheDocument();
    expect(screen.getByText(/Upgrade required/i)).toBeInTheDocument();
  });

  test('renders nothing when silent=true and the tier is insufficient', () => {
    const { container } = render(
      <OrganisationProvider initialOrganisation={fixtureOrg({ tier: 'basic' })}>
        <FeatureGate feature="emar" silent>
          <p>Should not appear</p>
        </FeatureGate>
      </OrganisationProvider>,
    );
    expect(screen.queryByText('Should not appear')).not.toBeInTheDocument();
    expect(screen.queryByText(/Upgrade required/i)).not.toBeInTheDocument();
    expect(container.textContent).toBe('');
  });

  test('renders custom fallback when provided and the tier is insufficient', () => {
    render(
      <OrganisationProvider initialOrganisation={fixtureOrg({ tier: 'basic' })}>
        <FeatureGate feature="emar" fallback={<p>coming-soon</p>}>
          <p>eMAR is live</p>
        </FeatureGate>
      </OrganisationProvider>,
    );
    expect(screen.getByText('coming-soon')).toBeInTheDocument();
  });
});

describe('<UpgradePrompt />', () => {
  test('shows the required tier name and price', () => {
    render(<UpgradePrompt feature="emar" />);
    // "Business" appears in both the tier label and the body copy; assert
    // it shows up at least once.
    expect(screen.getAllByText(/Business/).length).toBeGreaterThan(0);
    expect(screen.getByText(/£279\.99/)).toBeInTheDocument();
    // Was '/settings/billing' — a route that never existed (the real page
    // lives under /dashboard). The feature slug rides along so the billing
    // page can name the capability that blocked the user.
    expect(screen.getByRole('link', { name: /Upgrade now/i })).toHaveAttribute(
      'href',
      '/dashboard/settings/billing?feature=emar',
    );
  });

  test('shows Contact sales for Enterprise features', () => {
    render(<UpgradePrompt feature="multi_branch_management" />);
    expect(screen.getAllByText(/Enterprise/).length).toBeGreaterThan(0);
    expect(screen.getByText(/Contact us/i)).toBeInTheDocument();
    // Was '/contact', which is not a route in this app. Enterprise enquiries
    // go to a real inbox rather than a 404.
    expect(screen.getByRole('link', { name: /Contact sales/i })).toHaveAttribute(
      'href',
      'mailto:hello@caremango.co.uk?subject=Enterprise%20enquiry',
    );
  });
});
