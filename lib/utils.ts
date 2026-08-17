/**
 * Tiny utilities used across the UI layer.
 *
 * `cn` merges Tailwind class lists while resolving conflicts — e.g.
 * `cn('p-2', condition && 'p-4')` returns `'p-4'` when the condition is true.
 * Used by basically every component.
 */

import { clsx, type ClassValue } from 'clsx';
import { twMerge } from 'tailwind-merge';

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

/**
 * Compact "how long ago" label for activity feeds and alert rows:
 * `just now`, `4m ago`, `3h ago`, `2d ago`, then an absolute date past a week.
 *
 * Deliberately terse — these sit in dense lists where "about 4 minutes ago"
 * would wrap. Future timestamps (clock skew between the DB and the browser)
 * clamp to `just now` rather than rendering "in -2 minutes".
 */
export function formatRelativeTime(iso: string, now: Date = new Date()): string {
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return '';

  const seconds = Math.floor((now.getTime() - then) / 1000);
  if (seconds < 60) return 'just now';

  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes}m ago`;

  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ago`;

  const days = Math.floor(hours / 24);
  if (days <= 7) return `${days}d ago`;

  return new Date(iso).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
  });
}
