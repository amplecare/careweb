/**
 * Realtime subscription helper tests — pure mocks, no DB.
 *
 * We fake the Supabase client's `.channel(name).on(...).on(...).subscribe()`
 * builder, capture the handler functions the helpers register, and invoke
 * them manually with synthetic postgres-changes payloads. That exercises:
 *
 *   - the subscribe filter shape (event, table, filter expression),
 *   - the callback contract,
 *   - the unsubscribe closure tearing down the channel.
 *
 * It does not exercise the wire protocol — that's owned by `@supabase/realtime-js`
 * and verified end-to-end manually against the live project.
 */

import {
  subscribeToVisits,
  type Visit,
} from '@/lib/realtime/visits';
import {
  subscribeToAlerts,
  type Alert,
} from '@/lib/realtime/alerts';
import {
  subscribeToNotifications,
  type Notification,
} from '@/lib/realtime/notifications';

// ---------------------------------------------------------------------------
// Channel + supabase client mock
// ---------------------------------------------------------------------------

interface Handler {
  event: string;
  filter: Record<string, string>;
  handler: (payload: { new?: unknown; old?: unknown }) => void;
}

/**
 * Explicit annotation, not inference: `on` and `subscribe` both return
 * `channel`, so without a declared type TypeScript hits a circular
 * self-reference (TS7022) and gives up with an implicit `any`.
 */
interface MockChannel {
  on: jest.Mock;
  subscribe: jest.Mock;
}

function makeMockChannel() {
  const handlers: Handler[] = [];
  const channel: MockChannel = {
    on: jest.fn(
      (
        _kind: string,
        spec: { event: string; schema: string; table: string; filter: string },
        handler: (payload: { new?: unknown; old?: unknown }) => void,
      ) => {
        handlers.push({
          event: spec.event,
          filter: { table: spec.table, filter: spec.filter, schema: spec.schema },
          handler,
        });
        return channel;
      },
    ),
    subscribe: jest.fn(() => channel),
  };
  return { channel, handlers };
}

function makeMockSupabase() {
  const { channel, handlers } = makeMockChannel();
  const supabase = {
    channel: jest.fn(() => channel),
    removeChannel: jest.fn(() => Promise.resolve('ok')),
  } as unknown as Parameters<typeof subscribeToVisits>[0];
  return { supabase, channel, handlers };
}

const ORG_ID = '00000000-0000-0000-0000-000000000111';
const USER_ID = '00000000-0000-0000-0000-000000000222';

/**
 * Visit fixture. Built from a complete default so it satisfies the generated
 * `Visit` row type — which is introspected from the real table and therefore
 * carries columns (carer_id, GPS check-in, cancellation_reason) that the old
 * hand-written type omitted entirely.
 */
function makeVisit(over: Partial<Visit> = {}): Visit {
  return {
    id: 'v1',
    organisation_id: ORG_ID,
    service_user_id: 'su1',
    carer_id: null,
    scheduled_start: '2026-05-13T08:00:00.000Z',
    scheduled_end: '2026-05-13T09:00:00.000Z',
    actual_start: null,
    actual_end: null,
    status: 'scheduled',
    visit_type: 'personal_care',
    check_in_lat: null,
    check_in_lng: null,
    check_out_lat: null,
    check_out_lng: null,
    distance_from_client: null,
    cancellation_reason: null,
    created_at: '2026-05-13T07:00:00.000Z',
    ...over,
  };
}

// ---------------------------------------------------------------------------
// subscribeToVisits
// ---------------------------------------------------------------------------

describe('subscribeToVisits', () => {
  test('opens a channel scoped to the organisation', () => {
    const { supabase, channel } = makeMockSupabase();
    subscribeToVisits(supabase, ORG_ID, () => {});
    // Topic carries a per-subscription suffix (see lib/realtime/topic.ts),
    // so assert the prefix rather than an exact match.
    expect((supabase as unknown as { channel: jest.Mock }).channel).toHaveBeenCalledWith(
      expect.stringContaining(`visits:${ORG_ID}`),
    );
    expect(channel.subscribe).toHaveBeenCalled();
  });

  test('registers INSERT and UPDATE handlers filtered by org id', () => {
    const { supabase, handlers } = makeMockSupabase();
    subscribeToVisits(supabase, ORG_ID, () => {});
    expect(handlers.map((h) => h.event).sort()).toEqual(['INSERT', 'UPDATE']);
    for (const h of handlers) {
      expect(h.filter.table).toBe('visits');
      expect(h.filter.filter).toBe(`organisation_id=eq.${ORG_ID}`);
    }
  });

  test('fires callback on INSERT with the new row', () => {
    const cb = jest.fn();
    const { supabase, handlers } = makeMockSupabase();
    subscribeToVisits(supabase, ORG_ID, cb);

    const insertHandler = handlers.find((h) => h.event === 'INSERT')!;
    const row: Visit = makeVisit();
    insertHandler.handler({ new: row });
    expect(cb).toHaveBeenCalledWith({ type: 'INSERT', visit: row });
  });

  test('fires callback on UPDATE with new + old rows', () => {
    const cb = jest.fn();
    const { supabase, handlers } = makeMockSupabase();
    subscribeToVisits(supabase, ORG_ID, cb);

    const updateHandler = handlers.find((h) => h.event === 'UPDATE')!;
    const newRow: Visit = makeVisit({ status: 'in_progress' });
    const oldRow: Visit = { ...newRow, status: 'scheduled' };
    updateHandler.handler({ new: newRow, old: oldRow });
    expect(cb).toHaveBeenCalledWith({
      type: 'UPDATE',
      visit: newRow,
      oldVisit: oldRow,
    });
  });

  test('unsubscribe removes the channel', () => {
    const { supabase, channel } = makeMockSupabase();
    const off = subscribeToVisits(supabase, ORG_ID, () => {});
    off();
    expect((supabase as unknown as { removeChannel: jest.Mock }).removeChannel).toHaveBeenCalledWith(channel);
  });
});

// ---------------------------------------------------------------------------
// subscribeToAlerts
// ---------------------------------------------------------------------------

describe('subscribeToAlerts', () => {
  test('opens an alerts:<orgId> channel and registers INSERT handler only', () => {
    const { supabase, channel, handlers } = makeMockSupabase();
    subscribeToAlerts(supabase, ORG_ID, () => {});
    expect((supabase as unknown as { channel: jest.Mock }).channel).toHaveBeenCalledWith(
      expect.stringContaining(`alerts:${ORG_ID}`),
    );
    expect(handlers.map((h) => h.event)).toEqual(['INSERT']);
    expect(handlers[0]!.filter.filter).toBe(`organisation_id=eq.${ORG_ID}`);
    expect(channel.subscribe).toHaveBeenCalled();
  });

  test('fires callback with the new alert row', () => {
    const cb = jest.fn();
    const { supabase, handlers } = makeMockSupabase();
    subscribeToAlerts(supabase, ORG_ID, cb);

    const row: Alert = {
      id: 'a1',
      organisation_id: ORG_ID,
      entity_type: 'visit',
      entity_id: 'v1',
      alert_type: 'late_visit',
      severity: 'medium',
      message: 'Late by 20 minutes',
      resolved: false,
      received_by: null,
      created_at: '2026-05-13T08:30:00.000Z',
    };
    handlers[0]!.handler({ new: row });
    expect(cb).toHaveBeenCalledWith(row);
  });

  test('ignores payloads with no new row', () => {
    const cb = jest.fn();
    const { supabase, handlers } = makeMockSupabase();
    subscribeToAlerts(supabase, ORG_ID, cb);
    handlers[0]!.handler({});
    expect(cb).not.toHaveBeenCalled();
  });
});

// ---------------------------------------------------------------------------
// subscribeToNotifications
// ---------------------------------------------------------------------------

describe('subscribeToNotifications', () => {
  test('filter is keyed by user_id, not organisation_id', () => {
    const { supabase, handlers } = makeMockSupabase();
    subscribeToNotifications(supabase, USER_ID, () => {});
    expect((supabase as unknown as { channel: jest.Mock }).channel).toHaveBeenCalledWith(
      expect.stringContaining(`notifications:${USER_ID}`),
    );
    expect(handlers[0]!.filter.filter).toBe(`user_id=eq.${USER_ID}`);
  });

  test('fires callback with the new notification row', () => {
    const cb = jest.fn();
    const { supabase, handlers } = makeMockSupabase();
    subscribeToNotifications(supabase, USER_ID, cb);

    const row: Notification = {
      id: 'n1',
      organisation_id: ORG_ID,
      user_id: USER_ID,
      title: 'New visit assigned',
      body: 'Margaret T. — 11:00',
      entity_type: 'visit',
      entity_id: 'v1',
      read_at: null,
      created_at: '2026-05-13T10:00:00.000Z',
    };
    handlers[0]!.handler({ new: row });
    expect(cb).toHaveBeenCalledWith(row);
  });
});

// ---------------------------------------------------------------------------
// Channel topic uniqueness — regression for the dashboard crash
// ---------------------------------------------------------------------------

/**
 * Reproduces the bug that took the dashboard down on first real login:
 *
 *   Error: cannot add `postgres_changes` callbacks for
 *   realtime:notifications:<uuid> after `subscribe()`.
 *
 * `Header` and `NotificationPanel` both call `useNotifications(userId)`, and
 * `createBrowserClient` is a per-tab singleton, so both landed on one shared
 * client asking for the same channel topic. supabase-js returned the FIRST
 * (already subscribed) channel to the second caller, and `.on()` threw.
 *
 * The guarantee we need is simply: two subscriptions to identical data must
 * never request the same topic string.
 */
describe('channel topic uniqueness', () => {
  test('two subscribers to the same user get different topics', () => {
    const a = makeMockSupabase();
    const b = makeMockSupabase();

    subscribeToNotifications(a.supabase, USER_ID, () => {});
    subscribeToNotifications(b.supabase, USER_ID, () => {});

    const topicA = (a.supabase as unknown as { channel: jest.Mock }).channel.mock.calls[0]![0];
    const topicB = (b.supabase as unknown as { channel: jest.Mock }).channel.mock.calls[0]![0];

    expect(topicA).not.toBe(topicB);
    // …while both stay identifiable in the Supabase dashboard.
    expect(topicA).toContain(`notifications:${USER_ID}`);
    expect(topicB).toContain(`notifications:${USER_ID}`);
  });

  test('re-subscribing after teardown does not reuse the old topic', () => {
    const { supabase } = makeMockSupabase();
    const off = subscribeToNotifications(supabase, USER_ID, () => {});
    off();
    subscribeToNotifications(supabase, USER_ID, () => {});

    const calls = (supabase as unknown as { channel: jest.Mock }).channel.mock.calls;
    expect(calls[0]![0]).not.toBe(calls[1]![0]);
  });

  test('visits and alerts get unique topics too', () => {
    const v = makeMockSupabase();
    const a = makeMockSupabase();

    subscribeToVisits(v.supabase, ORG_ID, () => {});
    subscribeToVisits(a.supabase, ORG_ID, () => {});
    const visitTopics = [v, a].map(
      (m) => (m.supabase as unknown as { channel: jest.Mock }).channel.mock.calls[0]![0],
    );
    expect(visitTopics[0]).not.toBe(visitTopics[1]);

    const c = makeMockSupabase();
    const d = makeMockSupabase();
    subscribeToAlerts(c.supabase, ORG_ID, () => {});
    subscribeToAlerts(d.supabase, ORG_ID, () => {});
    const alertTopics = [c, d].map(
      (m) => (m.supabase as unknown as { channel: jest.Mock }).channel.mock.calls[0]![0],
    );
    expect(alertTopics[0]).not.toBe(alertTopics[1]);
  });
});
