'use client';

/**
 * Notifications hook — loads the recent batch on mount, exposes unread count,
 * `markAsRead` / `markAllAsRead`, and subscribes to the live insert stream
 * via Supabase Realtime so new rows appear without a refresh.
 *
 * The subscription is scoped by `user_id` (always the signed-in user) so we
 * never see another tenant's stream — RLS would block it anyway, but Realtime
 * filters cut the noise at the wire.
 */

import { useCallback, useEffect, useMemo, useState } from 'react';
import { createClient } from '@/lib/supabase/client';
import { subscribeToNotifications } from '@/lib/realtime/notifications';

export interface NotificationRow {
  id: string;
  organisation_id: string;
  user_id: string;
  title: string;
  body: string | null;
  entity_type: string | null;
  entity_id: string | null;
  read_at: string | null;
  created_at: string;
}

interface UseNotificationsResult {
  notifications: NotificationRow[];
  unreadCount: number;
  loading: boolean;
  error: string | null;
  markAsRead: (id: string) => Promise<void>;
  markAllAsRead: () => Promise<void>;
  refresh: () => Promise<void>;
}

const LIMIT = 50;

export function useNotifications(currentUserId: string | null): UseNotificationsResult {
  const [notifications, setNotifications] = useState<NotificationRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Memo the client so the realtime channel below doesn't get recreated on
  // every render (which would tear down the subscription and resubscribe).
  const supabase = useMemo(() => createClient(), []);

  const refresh = useCallback(async () => {
    if (!currentUserId) {
      setNotifications([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const { data, error: queryError } = await supabase
      .from('notifications')
      .select('id, organisation_id, user_id, title, body, entity_type, entity_id, read_at, created_at')
      .eq('user_id', currentUserId)
      .order('created_at', { ascending: false })
      .limit(LIMIT);
    if (queryError) {
      setError(queryError.message);
      setLoading(false);
      return;
    }
    setError(null);
    setNotifications((data ?? []) as NotificationRow[]);
    setLoading(false);
  }, [supabase, currentUserId]);

  // Initial load + reload when user changes (sign-in / sign-out boundary).
  useEffect(() => {
    void refresh();
  }, [refresh]);

  // Realtime — listen for inserts scoped to this user.
  //
  // Delegates to the shared helper rather than opening a channel inline. That
  // helper gives every subscription a unique topic, which matters here more
  // than anywhere else: `Header` and `NotificationPanel` both call this hook
  // at the same time with the same user id. With a fixed topic the second
  // caller was handed the first caller's already-subscribed channel and threw
  // "cannot add postgres_changes callbacks ... after subscribe()".
  useEffect(() => {
    if (!currentUserId) return;
    return subscribeToNotifications(supabase, currentUserId, (row) => {
      setNotifications((prev) => {
        if (prev.some((n) => n.id === row.id)) return prev;
        return [row as NotificationRow, ...prev].slice(0, LIMIT);
      });
    });
  }, [supabase, currentUserId]);

  const markAsRead = useCallback(
    async (id: string) => {
      const nowIso = new Date().toISOString();
      // Optimistic update — RLS will block writes for other tenants anyway.
      setNotifications((prev) =>
        prev.map((n) => (n.id === id && !n.read_at ? { ...n, read_at: nowIso } : n)),
      );
      const { error: updateError } = await supabase
        .from('notifications')
        .update({ read_at: nowIso })
        .eq('id', id)
        .is('read_at', null);
      if (updateError) {
        // Roll back the optimistic flip if the write failed.
        setNotifications((prev) =>
          prev.map((n) => (n.id === id ? { ...n, read_at: null } : n)),
        );
        setError(updateError.message);
      }
    },
    [supabase],
  );

  const markAllAsRead = useCallback(async () => {
    if (!currentUserId) return;
    const nowIso = new Date().toISOString();
    const previous = notifications;
    setNotifications((prev) =>
      prev.map((n) => (n.read_at ? n : { ...n, read_at: nowIso })),
    );
    const { error: updateError } = await supabase
      .from('notifications')
      .update({ read_at: nowIso })
      .eq('user_id', currentUserId)
      .is('read_at', null);
    if (updateError) {
      setNotifications(previous);
      setError(updateError.message);
    }
  }, [supabase, notifications, currentUserId]);

  const unreadCount = useMemo(
    () => notifications.filter((n) => !n.read_at).length,
    [notifications],
  );

  return {
    notifications,
    unreadCount,
    loading,
    error,
    markAsRead,
    markAllAsRead,
    refresh,
  };
}
