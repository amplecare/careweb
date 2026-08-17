'use client';

/**
 * Realtime subscription helper for the `visits` table.
 *
 * Subscribes to INSERT and UPDATE postgres-changes events scoped to the
 * caller's `organisation_id`. The filter is applied server-side by Supabase
 * realtime so we never see another tenant's payloads on the wire — RLS does
 * the same when the row is read, but filtering at the publication keeps the
 * websocket quiet.
 *
 * Returns a single `unsubscribe()` function that tears down the channel.
 *
 *   const off = subscribeToVisits(supabase, orgId, (visit) => …);
 *   …
 *   off();
 *
 * Typed as `Visit` so consumers get IntelliSense without re-importing
 * `Database`. The shape mirrors the row pulled by the dashboard widgets.
 */

import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { channelTopic } from './topic';

export type Visit = Database['public']['Tables']['visits']['Row'];
export type VisitEventType = 'INSERT' | 'UPDATE';

export interface VisitEvent {
  type: VisitEventType;
  /** Full new row for INSERT / UPDATE — always present. */
  visit: Visit;
  /** Previous row when available (UPDATE only). */
  oldVisit?: Visit;
}

export function subscribeToVisits(
  supabase: SupabaseClient<Database>,
  organisationId: string,
  callback: (event: VisitEvent) => void,
): () => void {
  const channel = supabase
    .channel(channelTopic(`visits:${organisationId}`))
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'visits',
        filter: `organisation_id=eq.${organisationId}`,
      },
      (payload: RealtimePostgresChangesPayload<Visit>) => {
        if (!payload.new) return;
        callback({ type: 'INSERT', visit: payload.new as Visit });
      },
    )
    .on(
      'postgres_changes',
      {
        event: 'UPDATE',
        schema: 'public',
        table: 'visits',
        filter: `organisation_id=eq.${organisationId}`,
      },
      (payload: RealtimePostgresChangesPayload<Visit>) => {
        if (!payload.new) return;
        callback({
          type: 'UPDATE',
          visit: payload.new as Visit,
          oldVisit: payload.old as Visit | undefined,
        });
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
