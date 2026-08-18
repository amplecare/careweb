/**
 * Dashboard tests — TrialBanner colour thresholds + getDashboardData
 * parallelism.
 *
 * Whole-page render tests (KPI grid wiring, real-time wiring) need a Next
 * App Router runtime to work — kept out of Jest. The QA checklist covers
 * those acceptance criteria manually.
 */

import { render, screen } from '@testing-library/react';
import { TrialBanner } from '@/app/(dashboard)/components/TrialBanner';

const DAY = 1000 * 60 * 60 * 24;

beforeEach(() => {
  // Clear the per-session dismiss flag between tests.
  sessionStorage.clear();
});

// ---------------------------------------------------------------------------
// TrialBanner
// ---------------------------------------------------------------------------

describe('<TrialBanner />', () => {
  test('shows "X days left" headline for a future trial', () => {
    render(<TrialBanner daysLeft={9} />);
    expect(screen.getByText('9 days left')).toBeInTheDocument();
  });

  test('uses singular "day" when only one day is left', () => {
    render(<TrialBanner daysLeft={1} />);
    expect(screen.getByText('1 day left')).toBeInTheDocument();
  });

  test('shows "Trial ends today" headline at zero days', () => {
    render(<TrialBanner daysLeft={0} />);
    expect(screen.getByText('Trial ends today')).toBeInTheDocument();
  });

  test('emerald palette when ≥ 7 days remain', () => {
    const { container } = render(<TrialBanner daysLeft={10} />);
    const card = container.querySelector('.rounded-xl');
    expect(card?.className).toMatch(/emerald/);
    expect(card?.className).not.toMatch(/amber|red/);
  });

  test('amber palette between 3 and 6 days', () => {
    const { container } = render(<TrialBanner daysLeft={5} />);
    const card = container.querySelector('.rounded-xl');
    expect(card?.className).toMatch(/amber/);
    expect(card?.className).not.toMatch(/emerald|red/);
  });

  test('red palette at ≤ 2 days', () => {
    const { container } = render(<TrialBanner daysLeft={1} />);
    const card = container.querySelector('.rounded-xl');
    expect(card?.className).toMatch(/red/);
    expect(card?.className).not.toMatch(/emerald|amber/);
  });

  test('upgrade button points at /dashboard/settings/billing', () => {
    render(<TrialBanner daysLeft={3} />);
    expect(screen.getByRole('link', { name: /upgrade now/i })).toHaveAttribute(
      'href',
      '/dashboard/settings/billing',
    );
  });

  test('disappears after the user dismisses it', () => {
    sessionStorage.setItem('caremango:trial-banner-dismissed', '1');
    const { container } = render(<TrialBanner daysLeft={3} />);
    expect(container.firstChild).toBeNull();
  });
});

// ---------------------------------------------------------------------------
// getDashboardData — parallelism + shape
// ---------------------------------------------------------------------------

// We mock the admin client + unstable_cache passthrough so the production
// code path is exercised without hitting Supabase.

const promiseAllSpy = jest.spyOn(Promise, 'all');

function makeChainable(result: { data: unknown; count?: number; error?: null | { message: string } }) {
  // Build an object that returns itself from every Supabase query builder
  // method AND is await-able, resolving to `result`. The minimum surface
  // `fetchDashboardData` touches: from, select, eq, gte, lte, order, limit.
  const chain: Record<string, unknown> = {};
  const methods = ['select', 'eq', 'gte', 'lte', 'order', 'limit'];
  for (const m of methods) {
    chain[m] = jest.fn(() => chain);
  }
  chain.then = (resolve: (v: unknown) => void) =>
    resolve({ data: result.data, count: result.count ?? 0, error: result.error ?? null });
  return chain;
}

jest.mock('next/cache', () => ({
  unstable_cache: (fn: (...args: unknown[]) => unknown) => fn,
  revalidateTag: jest.fn(),
  revalidatePath: jest.fn(),
}));

const fromMock = jest.fn();
const rpcMock = jest.fn(() => Promise.resolve({ data: 87, error: null }));

jest.mock('@/lib/supabase/admin', () => ({
  createAdminClient: () => ({
    from: fromMock,
    rpc: rpcMock,
  }),
}));

describe('getDashboardData', () => {
  beforeEach(() => {
    promiseAllSpy.mockClear();
    fromMock.mockReset();
    rpcMock.mockClear();

    // Each .from() call returns a fresh chain — the data we return varies by
    // call order, so we drive it with a queue.
    const queue: Array<ReturnType<typeof makeChainable>> = [
      makeChainable({ data: [{ id: 'v1', scheduled_start: new Date().toISOString() }], count: 24 }),
      makeChainable({ data: null, count: 8 }),
      makeChainable({ data: null, count: 3 }),
      makeChainable({ data: null, count: 5 }),
      makeChainable({ data: null, count: 1 }),
      makeChainable({ data: null, count: 42 }),
      makeChainable({ data: null, count: 17 }),
      makeChainable({ data: [{ id: 'a1', severity: 'critical' }] }),
      makeChainable({ data: [{ id: 'log1', action: 'UPDATE' }] }),
    ];
    fromMock.mockImplementation(() => queue.shift() ?? makeChainable({ data: null }));
  });

  test('calls Promise.all (parallel dispatch) and returns the typed shape', async () => {
    const { getDashboardData } = await import('@/lib/data/dashboard');
    const data = await getDashboardData('00000000-0000-0000-0000-000000000aaa');

    expect(promiseAllSpy).toHaveBeenCalled();
    expect(data.stats).toMatchObject({
      visitsToday: 1,
      visitsCompleted: 8,
      staffOnDuty: 3,
      unresolvedAlerts: 5,
      criticalAlerts: 1,
      activeClients: 42,
      activeCarePlans: 17,
      complianceScore: 87,
    });
    expect(Array.isArray(data.todayVisits)).toBe(true);
    expect(Array.isArray(data.recentAlerts)).toBe(true);
    expect(Array.isArray(data.recentActivity)).toBe(true);
    expect(typeof data.fetchedAt).toBe('string');
  });

  test('issues a query against every dashboard table in one batch', async () => {
    const { getDashboardData } = await import('@/lib/data/dashboard');
    await getDashboardData('00000000-0000-0000-0000-000000000bbb');

    const tablesQueried = (fromMock.mock.calls as Array<[string]>).map((args) => args[0]);
    expect(tablesQueried).toEqual(
      expect.arrayContaining([
        'visits',
        'alerts',
        'service_users',
        'care_plans',
        'audit_logs',
      ]),
    );
    expect(rpcMock).toHaveBeenCalledWith(
      'get_organisation_compliance_score',
      expect.objectContaining({ org_id: expect.any(String) }),
    );
  });
});
