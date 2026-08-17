'use client';

/**
 * Hook: unread notifications + realtime push.
 *
 * Thin wrapper that re-exports the existing `useNotifications` hook under
 * the name the Phase 2 dashboard spec uses. The implementation already
 * covers everything in this hook's contract (load + realtime INSERTs +
 * mark-as-read + mark-all-as-read), so we forward rather than duplicate.
 *
 *   const { notifications, unreadCount, markAsRead, markAllAsRead } =
 *     useRealtimeNotifications(currentUserId);
 *
 * If the underlying hook ever diverges from the realtime spec we'll swap
 * this file for a standalone implementation — for now, keeping a single
 * source of truth for notification state.
 */

export {
  useNotifications as useRealtimeNotifications,
  type NotificationRow as RealtimeNotification,
} from './useNotifications';
