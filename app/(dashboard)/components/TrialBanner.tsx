'use client';

/**
 * Sidebar trial banner — shows when `trial_ends_at` is still in the future.
 * Colour shifts as the deadline approaches:
 *
 *   14–7 days left → emerald  (relaxed)
 *    6–3 days left → amber    (heads-up)
 *    2–0 days left → red      (act-now)
 *
 * Dismissible per-session via `sessionStorage` so a returning user sees it
 * again the next day — gentle nudging, not nagging.
 */

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { X } from 'lucide-react';

interface TrialBannerProps {
  daysLeft: number;
}

const DISMISS_KEY = 'caremango:trial-banner-dismissed';

function tone(daysLeft: number) {
  if (daysLeft >= 7) {
    return {
      bg: 'bg-emerald-500/10 border-emerald-500/20',
      label: 'text-emerald-300',
      cta:  'bg-emerald-400 text-slate-900 hover:bg-emerald-300',
      dot:  'bg-emerald-400',
    };
  }
  if (daysLeft >= 3) {
    return {
      bg: 'bg-amber-500/10 border-amber-500/20',
      label: 'text-amber-300',
      cta:  'bg-amber-400 text-slate-900 hover:bg-amber-300',
      dot:  'bg-amber-400',
    };
  }
  return {
    bg: 'bg-red-500/10 border-red-500/30',
    label: 'text-red-300',
    cta:  'bg-red-400 text-slate-900 hover:bg-red-300',
    dot:  'bg-red-400',
  };
}

export function TrialBanner({ daysLeft }: TrialBannerProps) {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    try {
      setDismissed(sessionStorage.getItem(DISMISS_KEY) === '1');
    } catch {
      /* sessionStorage disabled — show the banner */
    }
  }, []);

  if (dismissed) return null;

  const t = tone(daysLeft);
  const dayWord = daysLeft === 1 ? 'day' : 'days';
  const headline = daysLeft === 0 ? 'Trial ends today' : `${daysLeft} ${dayWord} left`;

  return (
    <div className={`relative rounded-xl border p-3.5 ${t.bg}`}>
      <button
        type="button"
        onClick={() => {
          setDismissed(true);
          try { sessionStorage.setItem(DISMISS_KEY, '1'); } catch {}
        }}
        className="absolute top-1.5 right-1.5 p-1 text-slate-400 hover:text-white rounded"
        aria-label="Dismiss"
      >
        <X size={12} />
      </button>

      <div className="flex items-center gap-2">
        <span className={`h-1.5 w-1.5 rounded-full ${t.dot} animate-pulse`} aria-hidden />
        <p className={`text-[10px] font-bold uppercase tracking-widest ${t.label}`}>
          Trial
        </p>
      </div>

      <p className="mt-1 text-sm font-semibold text-white leading-tight">
        {headline}
      </p>
      <p className="mt-0.5 text-xs text-slate-400 leading-snug">
        Upgrade any time to keep your team on the platform.
      </p>

      <Link
        href="/dashboard/settings/billing"
        className={`mt-3 inline-flex items-center justify-center w-full rounded-md py-1.5 text-xs font-bold transition-colors ${t.cta}`}
      >
        Upgrade now →
      </Link>
    </div>
  );
}
