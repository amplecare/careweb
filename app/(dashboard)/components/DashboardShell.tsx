'use client';

/**
 * DashboardShell — the chrome around every /dashboard page.
 *
 * Layout:
 *
 *   ┌──────────────┬───────────────────────────────────────────┐
 *   │              │  Header                                   │
 *   │   Sidebar    ├───────────────────────────────────────────┤
 *   │   (260px)    │                                           │
 *   │              │  {children}                               │
 *   │              │                                           │
 *   │ TrialBanner  │                                           │
 *   └──────────────┴───────────────────────────────────────────┘
 *
 * Mobile collapses the sidebar to a slide-out drawer; the header gets a
 * hamburger that opens it. The notification panel slides in from the right
 * across the whole viewport.
 */

import { useEffect, useState, type ReactNode } from 'react';
import type { UserRole } from '@/types/global';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { NotificationPanel } from './NotificationPanel';

export interface BranchSummary {
  id: string;
  name: string;
  isMain: boolean;
}

interface OrganisationSummary {
  id: string;
  name: string;
  logoUrl: string | null;
}

interface CurrentUser {
  id: string;
  email: string;
  firstName: string | null;
  lastName: string | null;
  role: UserRole;
}

interface DashboardShellProps {
  organisation: OrganisationSummary;
  branches: BranchSummary[];
  currentUser: CurrentUser;
  children: ReactNode;
}

const ACTIVE_BRANCH_KEY = 'amplecare:active-branch';

export function DashboardShell({
  organisation,
  branches,
  currentUser,
  children,
}: DashboardShellProps) {
  // Mobile sidebar drawer state — desktop ignores this since the sidebar is
  // always fixed and visible.
  const [mobileOpen, setMobileOpen] = useState(false);

  // Notification panel is one drawer for the whole shell.
  const [notificationsOpen, setNotificationsOpen] = useState(false);

  // Active branch — persisted to localStorage so it survives reloads.
  const [activeBranchId, setActiveBranchId] = useState<string | null>(() => {
    const main = branches.find((b) => b.isMain) ?? branches[0];
    return main?.id ?? null;
  });
  useEffect(() => {
    try {
      const stored = localStorage.getItem(ACTIVE_BRANCH_KEY);
      if (stored && branches.some((b) => b.id === stored)) {
        setActiveBranchId(stored);
      }
    } catch {
      /* ignore */
    }
  }, [branches]);
  const handleBranchChange = (id: string) => {
    setActiveBranchId(id);
    try {
      localStorage.setItem(ACTIVE_BRANCH_KEY, id);
    } catch {
      /* ignore */
    }
  };

  // Close the mobile drawer on route change so a nav click doesn't leave it
  // hanging. The body's overflow is also locked while it's open.
  useEffect(() => {
    if (mobileOpen) document.body.style.overflow = 'hidden';
    else document.body.style.overflow = '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [mobileOpen]);

  return (
    <div className="min-h-screen bg-slate-50">
      {/* Sidebar — fixed on desktop, slide-in drawer on mobile */}
      <Sidebar
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        organisation={organisation}
      />

      {/* Backdrop for mobile drawer */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/40 backdrop-blur-sm lg:hidden"
          onClick={() => setMobileOpen(false)}
          aria-hidden
        />
      )}

      {/* Main column */}
      <div className="lg:pl-[260px] min-h-screen flex flex-col">
        <Header
          organisation={organisation}
          branches={branches}
          activeBranchId={activeBranchId}
          onBranchChange={handleBranchChange}
          onOpenMobile={() => setMobileOpen(true)}
          onOpenNotifications={() => setNotificationsOpen(true)}
          currentUser={currentUser}
        />

        <main className="flex-1">
          {children}
        </main>
      </div>

      {/* Notification panel — overlays everything */}
      <NotificationPanel
        open={notificationsOpen}
        onClose={() => setNotificationsOpen(false)}
        currentUserId={currentUser.id}
      />
    </div>
  );
}
