'use client';

/**
 * Dashboard top bar.
 *
 * Layout (desktop):
 *
 *   ┌─────────────────────────────────────────────────────────────────┐
 *   │ [hamburger]  Org · Branch ▾                          🔔  👤 ▾  │
 *   └─────────────────────────────────────────────────────────────────┘
 *
 * The hamburger is hidden on lg+ (sidebar is permanent there); on mobile it
 * opens the slide-out drawer the parent owns.
 *
 * The branch selector is hidden until the org has 2+ branches — most
 * single-branch Basic agencies don't need it taking up space.
 */

import { Menu, Bell } from 'lucide-react';
import type { UserRole } from '@/types/global';
import { useNotifications } from '@/hooks/useNotifications';
import { BranchSelector } from './BranchSelector';
import { UserMenu } from './UserMenu';
import type { BranchSummary } from './DashboardShell';

interface HeaderProps {
  organisation: { id: string; name: string; logoUrl: string | null };
  branches: BranchSummary[];
  activeBranchId: string | null;
  onBranchChange: (id: string) => void;
  onOpenMobile: () => void;
  onOpenNotifications: () => void;
  currentUser: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: UserRole;
  };
}

export function Header({
  organisation,
  branches,
  activeBranchId,
  onBranchChange,
  onOpenMobile,
  onOpenNotifications,
  currentUser,
}: HeaderProps) {
  // The bell only needs the unread count — full panel state lives in the
  // notification panel itself.
  const { unreadCount } = useNotifications(currentUser.id);

  return (
    <header className="sticky top-0 z-20 border-b border-slate-200 bg-white/95 backdrop-blur supports-[backdrop-filter]:bg-white/80">
      <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3">
        {/* Left cluster — hamburger + org */}
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobile}
            className="lg:hidden p-2 -ml-2 rounded-md text-slate-600 hover:bg-slate-100"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>

          <div className="flex items-center gap-2.5 min-w-0">
            {organisation.logoUrl ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={organisation.logoUrl}
                alt={`${organisation.name} logo`}
                className="h-8 w-8 rounded-md object-cover border border-slate-200"
              />
            ) : (
              <span
                aria-hidden
                className="flex h-8 w-8 items-center justify-center rounded-md bg-teal-50 text-teal-700 font-bold text-sm border border-teal-100"
              >
                {organisation.name.charAt(0).toUpperCase()}
              </span>
            )}
            <div className="min-w-0 hidden sm:block">
              <p className="text-sm font-semibold text-slate-900 truncate leading-none">
                {organisation.name}
              </p>
              <p className="mt-0.5 text-[10px] font-medium uppercase tracking-widest text-slate-500">
                Agency Hub
              </p>
            </div>
          </div>

          {branches.length > 1 && (
            <div className="hidden md:block pl-4 ml-2 border-l border-slate-200">
              <BranchSelector
                branches={branches}
                activeBranchId={activeBranchId}
                onChange={onBranchChange}
              />
            </div>
          )}
        </div>

        {/* Right cluster — bell + avatar */}
        <div className="flex items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenNotifications}
            className="relative p-2 rounded-md text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors"
            aria-label={`Notifications${unreadCount ? ` (${unreadCount} unread)` : ''}`}
          >
            <Bell size={18} />
            {unreadCount > 0 && (
              <span
                className="absolute top-1 right-1 min-w-[18px] h-[18px] px-1 flex items-center justify-center rounded-full bg-red-500 text-white text-[10px] font-bold ring-2 ring-white"
                aria-hidden
              >
                {unreadCount > 99 ? '99+' : unreadCount}
              </span>
            )}
          </button>

          <UserMenu currentUser={currentUser} />
        </div>
      </div>
    </header>
  );
}
