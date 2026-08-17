/**
 * /dashboard/settings — settings index.
 *
 * The sidebar has always linked here, so without this page that link 404s.
 * Sections that don't exist yet are listed as "coming in Phase N" rather than
 * hidden: a manager evaluating the platform should be able to see where
 * things will live, and CLAUDE.md's "no blank pages" rule applies to nav
 * hubs as much as to data screens.
 */

import Link from 'next/link';
import {
  Building2,
  CreditCard,
  ChevronRight,
  FileText,
  KeyRound,
  Plug,
  ShieldCheck,
  Users,
  type LucideIcon,
} from 'lucide-react';
import { requireUser } from '@/lib/auth/rbac';
import { getCurrentTier } from '@/lib/auth/tier';
import { TIER_PRICING } from '@/types/global';
import { cn } from '@/lib/utils';

interface SettingsLink {
  label: string;
  description: string;
  icon: LucideIcon;
  /** Omitted for sections that aren't built yet. */
  href?: string;
  /** Shown as a muted badge when the section is still to come. */
  comingIn?: string;
}

const SECTIONS: SettingsLink[] = [
  {
    label: 'Branches',
    description: 'Your registered locations, CQC location IDs, and who works where.',
    icon: Building2,
    href: '/dashboard/settings/branches',
  },
  {
    label: 'Organisation profile',
    description: 'Agency name, contact details, logo and CQC registration.',
    icon: ShieldCheck,
    comingIn: 'Phase 9',
  },
  {
    label: 'Users & permissions',
    description: 'Invite your team and control what each role can see.',
    icon: Users,
    comingIn: 'Phase 3',
  },
  {
    label: 'Billing & subscription',
    description: 'Your plan, invoices and payment method.',
    icon: CreditCard,
    comingIn: 'Phase 10',
  },
  {
    label: 'Integrations',
    description: 'Xero, QuickBooks, DBS Update Service and Maps.',
    icon: Plug,
    comingIn: 'Phase 9',
  },
  {
    label: 'Data & audit',
    description: 'GDPR data export and the full platform audit log.',
    icon: FileText,
    comingIn: 'Phase 9',
  },
  {
    label: 'API & webhooks',
    description: 'Programmatic access for Enterprise integrations.',
    icon: KeyRound,
    comingIn: 'Phase 9',
  },
];

export default async function SettingsPage() {
  const ctx = await requireUser();
  const tier = (await getCurrentTier()) ?? 'basic';
  const tierMeta = TIER_PRICING[tier];

  return (
    <div className="mx-auto max-w-3xl space-y-6 px-4 py-8 sm:px-6 sm:py-10">
      <header>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">Settings</h1>
        <p className="mt-1 text-sm text-slate-500">
          {ctx.organisationName} · {tierMeta.label} plan
        </p>
      </header>

      <ul className="space-y-2">
        {SECTIONS.map((section) => {
          const Icon = section.icon;
          const body = (
            <>
              <span
                className={cn(
                  'shrink-0 rounded-lg p-2',
                  section.href ? 'bg-teal-50 text-teal-700' : 'bg-slate-100 text-slate-400',
                )}
                aria-hidden
              >
                <Icon size={16} strokeWidth={2.5} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-2">
                  <span
                    className={cn(
                      'text-sm font-bold',
                      section.href ? 'text-slate-900' : 'text-slate-500',
                    )}
                  >
                    {section.label}
                  </span>
                  {section.comingIn && (
                    <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wider text-slate-500">
                      {section.comingIn}
                    </span>
                  )}
                </span>
                <span className="mt-0.5 block text-xs leading-relaxed text-slate-500">
                  {section.description}
                </span>
              </span>
              {section.href && (
                <ChevronRight size={16} className="shrink-0 text-slate-300" aria-hidden />
              )}
            </>
          );

          return (
            <li key={section.label}>
              {section.href ? (
                <Link
                  href={section.href}
                  className={cn(
                    'flex items-center gap-3 rounded-2xl border border-slate-200 bg-white p-4',
                    'transition-colors hover:border-teal-300 hover:bg-teal-50/30',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                  )}
                >
                  {body}
                </Link>
              ) : (
                <div className="flex items-center gap-3 rounded-2xl border border-dashed border-slate-200 bg-white/60 p-4">
                  {body}
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
