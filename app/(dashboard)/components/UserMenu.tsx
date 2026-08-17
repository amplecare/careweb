'use client';

/**
 * User avatar dropdown — Profile · Settings · Sign Out.
 *
 * Built as a tiny custom popover (no headless-ui dep yet) so the dashboard
 * shell stays cheap. Click-outside + Escape both close it.
 */

import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { ChevronDown, LogOut, Settings as SettingsIcon, User } from 'lucide-react';
import type { UserRole } from '@/types/global';
import { signOut } from '@/app/actions/auth';

interface UserMenuProps {
  currentUser: {
    id: string;
    email: string;
    firstName: string | null;
    lastName: string | null;
    role: UserRole;
  };
}

function initials(firstName: string | null, lastName: string | null, email: string): string {
  const f = firstName?.charAt(0) ?? '';
  const l = lastName?.charAt(0) ?? '';
  if (f || l) return `${f}${l}`.toUpperCase();
  return email.charAt(0).toUpperCase();
}

function displayName(firstName: string | null, lastName: string | null, email: string): string {
  const name = [firstName, lastName].filter(Boolean).join(' ').trim();
  return name || email;
}

export function UserMenu({ currentUser }: UserMenuProps) {
  const [open, setOpen] = useState(false);
  const wrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onPointerDown(e: PointerEvent) {
      if (wrapperRef.current && !wrapperRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    }
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setOpen(false);
    }
    document.addEventListener('pointerdown', onPointerDown);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="flex items-center gap-2 pl-1 pr-2 py-1 rounded-full border border-slate-200 hover:border-slate-300 hover:bg-slate-50 transition-colors"
        aria-haspopup="menu"
        aria-expanded={open}
      >
        <span className="flex h-7 w-7 items-center justify-center rounded-full bg-slate-900 text-white text-xs font-bold">
          {initials(currentUser.firstName, currentUser.lastName, currentUser.email)}
        </span>
        <span className="text-xs font-semibold text-slate-700 hidden sm:inline max-w-[110px] truncate">
          {currentUser.firstName ?? currentUser.email.split('@')[0]}
        </span>
        <ChevronDown size={14} className="text-slate-400" aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          className="absolute top-full right-0 mt-2 w-60 rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10 overflow-hidden"
        >
          <div className="px-4 py-3 border-b border-slate-100">
            <p className="text-sm font-semibold text-slate-900 truncate">
              {displayName(currentUser.firstName, currentUser.lastName, currentUser.email)}
            </p>
            <p className="mt-0.5 text-xs text-slate-500 truncate">{currentUser.email}</p>
            <p className="mt-1 inline-block text-[10px] font-bold uppercase tracking-wider bg-teal-50 text-teal-700 px-1.5 py-0.5 rounded">
              {currentUser.role}
            </p>
          </div>

          <ul className="py-1.5 text-sm">
            <li>
              <Link
                href="/dashboard/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50"
              >
                <User size={14} aria-hidden />
                Profile
              </Link>
            </li>
            <li>
              <Link
                href="/dashboard/settings"
                onClick={() => setOpen(false)}
                className="flex items-center gap-2.5 px-4 py-2 text-slate-700 hover:bg-slate-50"
              >
                <SettingsIcon size={14} aria-hidden />
                Settings
              </Link>
            </li>
          </ul>

          <form action={signOut} className="border-t border-slate-100">
            <button
              type="submit"
              className="flex items-center gap-2.5 w-full text-left px-4 py-2.5 text-sm text-red-600 hover:bg-red-50"
            >
              <LogOut size={14} aria-hidden />
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
