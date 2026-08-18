/**
 * Dashboard widget rendering tests.
 *
 * These cover the five widgets that make up the Agency Hub landing page.
 * The two realtime widgets have their hooks mocked — the hooks themselves are
 * covered in `realtime.test.ts`, so here we only assert what the components
 * do with the data they're handed.
 *
 * Written specifically so the widgets can be verified WITHOUT a live Supabase
 * project: everything below runs in jsdom against fixtures.
 */

import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';

import { KpiCards, type KpiStats } from '@/components/dashboard/KpiCards';
import { ComplianceMeter } from '@/components/dashboard/ComplianceMeter';
import { ActivityFeed } from '@/components/dashboard/ActivityFeed';
import { VisitTimeline } from '@/components/dashboard/VisitTimeline';
import { AlertsWidget } from '@/components/dashboard/AlertsWidget';

import { useRealtimeVisits } from '@/hooks/useRealtimeVisits';
import { useRealtimeAlerts } from '@/hooks/useRealtimeAlerts';

jest.mock('@/hooks/useRealtimeVisits', () => ({ useRealtimeVisits: jest.fn() }));
jest.mock('@/hooks/useRealtimeAlerts', () => ({ useRealtimeAlerts: jest.fn() }));

const mockUseRealtimeVisits = useRealtimeVisits as jest.MockedFunction<typeof useRealtimeVisits>;
const mockUseRealtimeAlerts = useRealtimeAlerts as jest.MockedFunction<typeof useRealtimeAlerts>;

const ORG = '00000000-0000-0000-0000-0000000000aa';

// ---------------------------------------------------------------------------
// Fixtures
// ---------------------------------------------------------------------------

const BASE_STATS: KpiStats = {
  visitsToday: 12,
  visitsCompleted: 9,
  staffOnDuty: 3,
  unresolvedAlerts: 2,
  criticalAlerts: 0,
  activeClients: 41,
  complianceScore: 84,
};

function makeVisit(over: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'v1',
    organisation_id: ORG,
    service_user_id: 'su1',
    scheduled_start: '2026-01-15T09:00:00.000Z',
    scheduled_end: '2026-01-15T10:00:00.000Z',
    status: 'scheduled',
    visit_type: 'personal_care',
    created_at: '2026-01-15T08:00:00.000Z',
    ...over,
  } as never;
}

function makeAlert(over: Partial<Record<string, unknown>> = {}) {
  return {
    id: 'a1',
    organisation_id: ORG,
    entity_type: 'visit',
    entity_id: 'v1',
    alert_type: 'missed_medication',
    severity: 'critical',
    message: 'Morning dose not recorded for Doris Fenwick',
    resolved: false,
    received_by: null,
    created_at: new Date().toISOString(),
    ...over,
  } as never;
}

// ---------------------------------------------------------------------------
// KpiCards
// ---------------------------------------------------------------------------

describe('<KpiCards />', () => {
  test('renders all four headline numbers', () => {
    render(<KpiCards stats={BASE_STATS} />);
    expect(screen.getByText('12')).toBeInTheDocument();
    expect(screen.getByText('3')).toBeInTheDocument();
    expect(screen.getByText('2')).toBeInTheDocument();
    expect(screen.getByText('84')).toBeInTheDocument();
    expect(screen.getByText('9 of 12 completed')).toBeInTheDocument();
  });

  test('a day with no visits reads as normal, not broken', () => {
    render(<KpiCards stats={{ ...BASE_STATS, visitsToday: 0, visitsCompleted: 0 }} />);
    expect(screen.getByText('Nothing scheduled yet')).toBeInTheDocument();
  });

  test('surfaces critical alerts in the footer copy', () => {
    render(<KpiCards stats={{ ...BASE_STATS, unresolvedAlerts: 5, criticalAlerts: 2 }} />);
    expect(screen.getByText('2 critical — act now')).toBeInTheDocument();
  });

  test('reads "All clear" with zero alerts', () => {
    render(<KpiCards stats={{ ...BASE_STATS, unresolvedAlerts: 0, criticalAlerts: 0 }} />);
    expect(screen.getByText('All clear')).toBeInTheDocument();
  });

  test('an unscored org shows a dash, not a zero', () => {
    render(<KpiCards stats={{ ...BASE_STATS, complianceScore: 0 }} />);
    expect(screen.getByText('—')).toBeInTheDocument();
    expect(screen.getByText('Add clients and staff to score')).toBeInTheDocument();
  });

  test('singular carer wording at exactly one on duty', () => {
    render(<KpiCards stats={{ ...BASE_STATS, staffOnDuty: 1 }} />);
    expect(screen.getByText('1 carer mid-visit')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// ComplianceMeter
// ---------------------------------------------------------------------------

describe('<ComplianceMeter />', () => {
  test.each([
    [92, 'Inspection ready'],
    [70, 'Some gaps'],
    [35, 'Action needed'],
    [0,  'Not scored yet'],
  ])('score %i is labelled "%s"', (score, label) => {
    render(<ComplianceMeter score={score} />);
    expect(screen.getAllByText(label).length).toBeGreaterThan(0);
  });

  test('exposes the score to screen readers', () => {
    render(<ComplianceMeter score={77} />);
    expect(
      screen.getByRole('img', { name: /compliance score 77 out of 100/i }),
    ).toBeInTheDocument();
  });

  test('clamps out-of-range scores', () => {
    render(<ComplianceMeter score={140} />);
    expect(screen.getByRole('img', { name: /100 out of 100/i })).toBeInTheDocument();
  });

  test('renders a dash rather than 0 for an unscored org', () => {
    render(<ComplianceMeter score={0} />);
    expect(screen.getByText('—')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// ActivityFeed
// ---------------------------------------------------------------------------

describe('<ActivityFeed />', () => {
  const staffNames = { u1: 'Aisha Bello' };

  test('builds a plain-English sentence per audit row', () => {
    render(
      <ActivityFeed
        entries={[
          {
            id: 'l1',
            user_id: 'u1',
            action: 'UPDATE',
            entity_type: 'care_plan',
            created_at: new Date().toISOString(),
          },
        ]}
        staffNames={staffNames}
      />,
    );
    expect(screen.getByText('Aisha Bello')).toBeInTheDocument();
    expect(screen.getByText(/updated a care plan/)).toBeInTheDocument();
  });

  test('translates service_user into client-facing language', () => {
    render(
      <ActivityFeed
        entries={[
          {
            id: 'l2',
            user_id: 'u1',
            action: 'INSERT',
            entity_type: 'service_user',
            created_at: new Date().toISOString(),
          },
        ]}
        staffNames={staffNames}
      />,
    );
    expect(screen.getByText(/added a client/)).toBeInTheDocument();
  });

  test('attributes system rows to Caremango when there is no user', () => {
    render(
      <ActivityFeed
        entries={[
          {
            id: 'l3',
            user_id: null,
            action: 'CRON_ALERT_EVALUATOR',
            entity_type: 'alert',
            created_at: new Date().toISOString(),
          },
        ]}
        staffNames={staffNames}
      />,
    );
    expect(screen.getByText('Caremango')).toBeInTheDocument();
  });

  test('falls back gracefully for an unknown user id', () => {
    render(
      <ActivityFeed
        entries={[
          {
            id: 'l4',
            user_id: 'ghost',
            action: 'UPDATE',
            entity_type: 'visit',
            created_at: new Date().toISOString(),
          },
        ]}
        staffNames={staffNames}
      />,
    );
    expect(screen.getByText('A team member')).toBeInTheDocument();
  });

  test('shows an empty state instead of a blank card', () => {
    render(<ActivityFeed entries={[]} staffNames={{}} />);
    expect(screen.getByText('Nothing logged yet')).toBeInTheDocument();
  });
});

// ---------------------------------------------------------------------------
// VisitTimeline
// ---------------------------------------------------------------------------

describe('<VisitTimeline />', () => {
  test('paints the server payload while the realtime hook is still loading', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: [],
      isLoading: true,
      error: null,
      refresh: jest.fn(),
    });

    render(
      <VisitTimeline
        organisationId={ORG}
        initialVisits={[makeVisit()]}
        clientNames={{ su1: 'Doris Fenwick' }}
      />,
    );

    // The empty state must NOT win here — we were handed a visit.
    expect(screen.getByText('Doris Fenwick')).toBeInTheDocument();
    expect(screen.queryByText('No visits today')).not.toBeInTheDocument();
  });

  test('hands over to realtime data once loaded', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: [makeVisit({ id: 'v2', service_user_id: 'su2', status: 'in_progress' })],
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(
      <VisitTimeline
        organisationId={ORG}
        initialVisits={[makeVisit()]}
        clientNames={{ su1: 'Doris Fenwick', su2: 'Ronald Pike' }}
      />,
    );

    expect(screen.getByText('Ronald Pike')).toBeInTheDocument();
    expect(screen.queryByText('Doris Fenwick')).not.toBeInTheDocument();
    expect(screen.getByText('In progress')).toBeInTheDocument();
  });

  test('orders visits by scheduled start', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: [
        makeVisit({ id: 'late',  service_user_id: 'su2', scheduled_start: '2026-01-15T16:00:00.000Z' }),
        makeVisit({ id: 'early', service_user_id: 'su1', scheduled_start: '2026-01-15T07:00:00.000Z' }),
      ],
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(
      <VisitTimeline
        organisationId={ORG}
        initialVisits={[]}
        clientNames={{ su1: 'Doris Fenwick', su2: 'Ronald Pike' }}
      />,
    );

    const names = screen.getAllByRole('listitem').map((li) => li.textContent);
    expect(names[0]).toContain('Doris Fenwick');
    expect(names[1]).toContain('Ronald Pike');
  });

  test('caps the list and counts the overflow', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: Array.from({ length: 10 }, (_, i) =>
        makeVisit({ id: `v${i}`, scheduled_start: `2026-01-15T${String(8 + i).padStart(2, '0')}:00:00.000Z` }),
      ),
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(
      <VisitTimeline organisationId={ORG} initialVisits={[]} clientNames={{}} limit={4} />,
    );

    expect(screen.getAllByRole('listitem')).toHaveLength(4);
    expect(screen.getByText('+ 6 more visits later today')).toBeInTheDocument();
  });

  test('unknown client ids do not blow up the row', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: [makeVisit({ service_user_id: 'nobody' })],
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(<VisitTimeline organisationId={ORG} initialVisits={[]} clientNames={{}} />);
    expect(screen.getByText('Unnamed client')).toBeInTheDocument();
  });

  test('shows the empty state with a next action', () => {
    mockUseRealtimeVisits.mockReturnValue({
      visits: [],
      isLoading: false,
      error: null,
      refresh: jest.fn(),
    });

    render(<VisitTimeline organisationId={ORG} initialVisits={[]} clientNames={{}} />);
    expect(screen.getByText('No visits today')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /add your clients first/i })).toHaveAttribute(
      'href',
      '/dashboard/clients',
    );
  });
});

// ---------------------------------------------------------------------------
// AlertsWidget
// ---------------------------------------------------------------------------

describe('<AlertsWidget />', () => {
  test('renders severity, humanised type and message', () => {
    mockUseRealtimeAlerts.mockReturnValue({
      alerts: [makeAlert()],
      unresolvedCount: 1,
      isLoading: false,
      error: null,
      markResolved: jest.fn(),
      refresh: jest.fn(),
    });

    render(<AlertsWidget organisationId={ORG} initialAlerts={[]} />);

    expect(screen.getByText('Critical')).toBeInTheDocument();
    expect(screen.getByText('Missed medication')).toBeInTheDocument();
    expect(
      screen.getByText('Morning dose not recorded for Doris Fenwick'),
    ).toBeInTheDocument();
  });

  test('resolving a row calls the hook with that alert id', async () => {
    const markResolved = jest.fn().mockResolvedValue(undefined);
    mockUseRealtimeAlerts.mockReturnValue({
      alerts: [makeAlert({ id: 'alert-42' })],
      unresolvedCount: 1,
      isLoading: false,
      error: null,
      markResolved,
      refresh: jest.fn(),
    });

    render(<AlertsWidget organisationId={ORG} initialAlerts={[]} />);
    await userEvent.click(screen.getByRole('button', { name: /^resolve alert:/i }));

    expect(markResolved).toHaveBeenCalledWith('alert-42');
  });

  test('paints the server payload while the hook loads', () => {
    mockUseRealtimeAlerts.mockReturnValue({
      alerts: [],
      unresolvedCount: 0,
      isLoading: true,
      error: null,
      markResolved: jest.fn(),
      refresh: jest.fn(),
    });

    render(<AlertsWidget organisationId={ORG} initialAlerts={[makeAlert()]} />);
    expect(screen.getByText('Missed medication')).toBeInTheDocument();
  });

  test('caps the list and counts the overflow', () => {
    mockUseRealtimeAlerts.mockReturnValue({
      alerts: Array.from({ length: 9 }, (_, i) => makeAlert({ id: `a${i}` })),
      unresolvedCount: 9,
      isLoading: false,
      error: null,
      markResolved: jest.fn(),
      refresh: jest.fn(),
    });

    render(<AlertsWidget organisationId={ORG} initialAlerts={[]} limit={3} />);
    const list = screen.getByRole('list');
    expect(within(list).getAllByRole('listitem')).toHaveLength(3);
    expect(screen.getByText('+ 6 more unresolved')).toBeInTheDocument();
  });

  test('quiet state reassures rather than apologising', () => {
    mockUseRealtimeAlerts.mockReturnValue({
      alerts: [],
      unresolvedCount: 0,
      isLoading: false,
      error: null,
      markResolved: jest.fn(),
      refresh: jest.fn(),
    });

    render(<AlertsWidget organisationId={ORG} initialAlerts={[]} />);
    expect(screen.getByText('Nothing needs you')).toBeInTheDocument();
  });
});
