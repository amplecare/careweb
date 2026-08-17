'use client';

/**
 * Active-route detection for the dashboard shell.
 *
 * Wraps `usePathname()` with a few helpers the Sidebar uses repeatedly so the
 * matching logic lives in one place. The rule is "exact match for /dashboard,
 * prefix match for everything else" — that way `/dashboard/clients/123/edit`
 * still highlights the Clients item without bleeding into the Dashboard
 * landing page.
 */

import { useCallback } from 'react';
import { usePathname } from 'next/navigation';

export function useNavigation() {
  const pathname = usePathname() ?? '/dashboard';

  const isActive = useCallback(
    (href: string) => {
      // The root dashboard URL needs an exact match — otherwise it would be
      // active on every nested page.
      if (href === '/dashboard') return pathname === '/dashboard';
      // Strip trailing slashes once so `/dashboard/clients` and
      // `/dashboard/clients/` both match.
      const cleanHref = href.replace(/\/$/, '');
      const cleanPath = pathname.replace(/\/$/, '');
      return cleanPath === cleanHref || cleanPath.startsWith(`${cleanHref}/`);
    },
    [pathname],
  );

  return { pathname, isActive };
}
