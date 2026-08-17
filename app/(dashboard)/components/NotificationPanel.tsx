'use client';

/**
 * Notification panel — slides in from the right covering the right 380px of
 * the viewport (full-width on mobile). Reads from the `useNotifications`
 * hook which handles initial load, realtime updates, mark-as-read, etc.
 *
 * The notification rows show a coloured dot derived from `entity_type` so a
 * scanning eye can tell visit alerts apart from compliance flags.
 */

import { useEffect } from 'react';
import {
  X,
  Inbox,
  AlertTriangle,
  MapPin,
  ShieldCheck,
  Sparkles,
  CheckCheck,
  type LucideIcon,
} from 'lucide-react';
import { useNotifications, type NotificationRow } from '@/hooks/useNotifications';

interface NotificationPanelProps {
  open: boolean;
  onClose: () => void;
  currentUserId: string;
}

interface IconStyle {
  Icon: LucideIcon;
  bg: string;
  fg: string;
}

function styleFor(entityType: string | null | undefined): IconStyle {
  switch (entityType) {
    case 'visit':
      return { Icon: MapPin, bg: 'bg-teal-50', fg: 'text-teal-700' };
    case 'incident':
    case 'alert':
      return { Icon: AlertTriangle, bg: 'bg-red-50', fg: 'text-red-600' };
    case 'compliance':
    case 'policy':
      return { Icon: ShieldCheck, bg: 'bg-amber-50', fg: 'text-amber-700' };
    default:
      return { Icon: Sparkles, bg: 'bg-slate-100', fg: 'text-slate-600' };
  }
}

export function NotificationPanel({ open, onClose, currentUserId }: NotificationPanelProps) {
  const { notifications, unreadCount, loading, markAsRead, markAllAsRead } =
    useNotifications(currentUserId);

  // Esc closes; scroll lock while open.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          'fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
        onClick={onClose}
        aria-hidden
      />

      {/* Drawer */}
      <aside
        role="dialog"
        aria-label="Notifications"
        aria-hidden={!open}
        className={[
          'fixed top-0 bottom-0 right-0 z-50 w-full sm:max-w-md bg-white shadow-2xl flex flex-col',
          'transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div>
            <h2 className="text-base font-bold text-slate-900">Notifications</h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {unreadCount > 0
                ? `${unreadCount} unread`
                : 'All caught up'}
            </p>
          </div>
          <div className="flex items-center gap-1">
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => void markAllAsRead()}
                className="flex items-center gap-1 px-2.5 py-1.5 text-xs font-semibold text-teal-700 hover:bg-teal-50 rounded-md transition-colors"
              >
                <CheckCheck size={13} />
                Mark all read
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Close"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <div className="p-5 space-y-3">
              {[...Array(4)].map((_, i) => (
                <div
                  key={i}
                  className="h-16 rounded-lg bg-slate-100 animate-pulse"
                />
              ))}
            </div>
          ) : notifications.length === 0 ? (
            <EmptyState />
          ) : (
            <ul className="divide-y divide-slate-100">
              {notifications.map((n) => (
                <Row key={n.id} n={n} onClick={() => void markAsRead(n.id)} />
              ))}
            </ul>
          )}
        </div>
      </aside>
    </>
  );
}

/* ----------------------------------------------------------------------- */

function Row({ n, onClick }: { n: NotificationRow; onClick: () => void }) {
  const { Icon, bg, fg } = styleFor(n.entity_type);
  const unread = !n.read_at;

  return (
    <li>
      <button
        type="button"
        onClick={onClick}
        className={[
          'w-full text-left flex gap-3 px-5 py-4 transition-colors',
          unread ? 'bg-teal-50/40 hover:bg-teal-50' : 'hover:bg-slate-50',
        ].join(' ')}
      >
        <span className={`flex h-9 w-9 flex-shrink-0 items-center justify-center rounded-full ${bg}`}>
          <Icon size={16} className={fg} aria-hidden />
        </span>

        <div className="flex-1 min-w-0">
          <div className="flex items-baseline gap-2">
            <p
              className={[
                'text-sm leading-tight truncate',
                unread ? 'font-semibold text-slate-900' : 'font-medium text-slate-700',
              ].join(' ')}
            >
              {n.title}
            </p>
            {unread && (
              <span className="flex-shrink-0 h-2 w-2 rounded-full bg-teal-500" aria-hidden />
            )}
          </div>
          {n.body && (
            <p className="mt-0.5 text-xs text-slate-500 leading-relaxed line-clamp-2">
              {n.body}
            </p>
          )}
          <p className="mt-1.5 text-[10px] font-mono uppercase tracking-wider text-slate-400">
            {formatTime(n.created_at)}
          </p>
        </div>
      </button>
    </li>
  );
}

function EmptyState() {
  return (
    <div className="flex flex-col items-center justify-center py-20 px-8 text-center">
      <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-100 mb-4">
        <Inbox size={28} className="text-slate-400" aria-hidden />
      </div>
      <p className="text-sm font-semibold text-slate-900">You&apos;re all caught up</p>
      <p className="mt-1 text-xs text-slate-500 max-w-xs leading-relaxed">
        New visits, compliance alerts, and incident updates will show up here.
      </p>
    </div>
  );
}

function formatTime(iso: string): string {
  const date = new Date(iso);
  const diffMs = Date.now() - date.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return 'Just now';
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}
