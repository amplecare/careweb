'use client';

/**
 * Realtime subscription helper for the `alerts` table.
 *
 * INSERT-only — alerts are append-only from the client's point of view
 * (resolution is an UPDATE we don't push live; the resolve action triggers
 * a refresh on its own). Filtered by `organisation_id` so the websocket
 * stays scoped to the caller's tenant.
 */

import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { channelTopic } from './topic';

export type Alert = Database['public']['Tables']['alerts']['Row'];

export function subscribeToAlerts(
  supabase: SupabaseClient<Database>,
  organisationId: string,
  callback: (alert: Alert) => void,
): () => void {
  const channel = supabase
    .channel(channelTopic(`alerts:${organisationId}`))
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'alerts',
        filter: `organisation_id=eq.${organisationId}`,
      },
      (payload: RealtimePostgresChangesPayload<Alert>) => {
        if (!payload.new) return;
        callback(payload.new as Alert);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
