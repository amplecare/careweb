'use client';

/**
 * Realtime subscription helper for the `notifications` table.
 *
 * Filtered by `user_id` because each notification row targets exactly one
 * user — RLS would block other users' rows from being read anyway, but the
 * publication filter cuts websocket noise so the bell only fires for events
 * the signed-in user actually owns.
 */

import type { RealtimePostgresChangesPayload, SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { channelTopic } from './topic';

export type Notification = Database['public']['Tables']['notifications']['Row'];

export function subscribeToNotifications(
  supabase: SupabaseClient<Database>,
  userId: string,
  callback: (notification: Notification) => void,
): () => void {
  const channel = supabase
    .channel(channelTopic(`notifications:${userId}`))
    .on(
      'postgres_changes',
      {
        event: 'INSERT',
        schema: 'public',
        table: 'notifications',
        filter: `user_id=eq.${userId}`,
      },
      (payload: RealtimePostgresChangesPayload<Notification>) => {
        if (!payload.new) return;
        callback(payload.new as Notification);
      },
    )
    .subscribe();

  return () => {
    void supabase.removeChannel(channel);
  };
}
