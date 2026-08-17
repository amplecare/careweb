/**
 * Catch-all for `/dashboard/*` routes that don't exist yet.
 *
 * Next.js resolves static and dynamic segments before catch-alls, so this
 * never shadows a real page — it only picks up the leftovers, which today
 * means every sidebar link from Phases 3-10 (`/dashboard/scheduling`,
 * `/dashboard/emar`, `/dashboard/payroll`, …).
 *
 * Calling `notFound()` hands rendering to `app/(dashboard)/not-found.tsx`,
 * which lives inside this route group and therefore keeps the sidebar and
 * header wrapped around the message. Without this file, those URLs fall all
 * the way through to the ROOT not-found: no navigation, no way back, and a
 * bare 404 for a link the product itself put in front of the user.
 *
 * Delete a phase's entry from the sidebar's "coming soon" set as each real
 * page lands; this file needs no changes.
 */

import { notFound } from 'next/navigation';

export default function UnbuiltDashboardRoute() {
  notFound();
}
