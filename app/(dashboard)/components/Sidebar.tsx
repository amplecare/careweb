'use client';

/**
 * Sidebar — grouped navigation, locked-feature indicators, trial banner.
 *
 * Visual: dark slate column (260px) with cream/white text and emerald accent
 * for the active row. Locked items (features the org's tier doesn't unlock)
 * stay visible but display a padlock + tier badge so the agency knows what
 * they'd gain on Business / Enterprise.
 *
 * On mobile (<lg) it becomes a slide-out drawer driven by `mobileOpen` from
 * the parent `DashboardShell`.
 */

import Link from 'next/link';
import {
  Home, Users, Calendar, MapPin,
  ClipboardList, Pill, AlertTriangle,
  ShieldCheck, FileText, UserCheck,
  Receipt, Wallet, BarChart3,
  Globe, Settings,
  Lock, X,
  type LucideIcon,
} from 'lucide-react';
import { useNavigation } from '@/hooks/useNavigation';
import { useFeature, useTier, useTrialStatus } from '@/lib/features/context';
import { type FeatureFlag, FEATURE_FLAGS } from '@/lib/features/flags';
import { TrialBanner } from './TrialBanner';

interface NavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  /** If set, the item is locked until the org's tier unlocks the feature. */
  feature?: FeatureFlag;
}

interface NavSection {
  title: string;
  items: NavItem[];
}

const SECTIONS: NavSection[] = [
  {
    title: 'Operations',
    items: [
      { label: 'Dashboard',   href: '/dashboard',                icon: Home },
      { label: 'Clients',     href: '/dashboard/clients',        icon: Users },
      { label: 'Scheduling',  href: '/dashboard/scheduling',     icon: Calendar },
      { label: 'Visits',      href: '/dashboard/visits',         icon: MapPin },
    ],
  },
  {
    title: 'Care Delivery',
    items: [
      { label: 'Care Plans',  href: '/dashboard/care-plans',     icon: ClipboardList },
      { label: 'eMAR',        href: '/dashboard/emar',           icon: Pill, feature: 'emar' },
      { label: 'Incidents',   href: '/dashboard/incidents',      icon: AlertTriangle },
    ],
  },
  {
    title: 'Compliance',
    items: [
      { label: 'CQC',         href: '/dashboard/compliance',     icon: ShieldCheck },
      { label: 'Policies',    href: '/dashboard/policies',       icon: FileText },
      { label: 'Staff & HR',  href: '/dashboard/staff',          icon: UserCheck },
    ],
  },
  {
    title: 'Finance',
    items: [
      { label: 'Billing',     href: '/dashboard/billing',        icon: Receipt, feature: 'billing_and_invoicing' },
      { label: 'Payroll',     href: '/dashboard/payroll',        icon: Wallet,  feature: 'payroll' },
      { label: 'Reports',     href: '/dashboard/reports',        icon: BarChart3 },
    ],
  },
  {
    title: 'Growth',
    items: [
      { label: 'Connect',     href: '/dashboard/connect',        icon: Globe },
    ],
  },
  {
    title: 'Settings',
    items: [
      { label: 'Settings',    href: '/dashboard/settings',       icon: Settings },
    ],
  },
];

interface SidebarProps {
  mobileOpen: boolean;
  onCloseMobile: () => void;
  organisation: { id: string; name: string; logoUrl: string | null };
}

export function Sidebar({ mobileOpen, onCloseMobile, organisation }: SidebarProps) {
  const trial = useTrialStatus();

  return (
    <aside
      className={[
        'fixed inset-y-0 left-0 z-40 w-[260px] flex-col bg-slate-900 text-slate-200 shadow-xl',
        'transition-transform duration-300 ease-out',
        // Always-visible on desktop, drawer on mobile.
        'lg:flex lg:translate-x-0',
        mobileOpen ? 'flex translate-x-0' : 'flex -translate-x-full lg:translate-x-0',
      ].join(' ')}
      aria-label="Primary navigation"
    >
      {/* Brand row */}
      <div className="flex items-center justify-between px-5 py-5 border-b border-slate-800/60">
        <Link href="/dashboard" className="flex items-center gap-2.5 group">
          <span className="flex h-10 w-10 items-center justify-center rounded-lg bg-gradient-to-br from-teal-500 to-teal-700 text-white font-extrabold text-sm tracking-tight">
            CM
          </span>
          <div className="min-w-0">
            <p className="text-base font-semibold text-white leading-none truncate">
              CareMango
            </p>
            <p className="mt-0.5 text-[10px] uppercase tracking-widest text-slate-500 truncate">
              {organisation.name}
            </p>
          </div>
        </Link>

        {/* Mobile-only close button */}
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden p-1.5 rounded-md text-slate-400 hover:text-white hover:bg-slate-800"
          aria-label="Close navigation"
        >
          <X size={18} />
        </button>
      </div>

      {/* Nav — scrollable middle */}
      <nav className="flex-1 overflow-y-auto px-3 py-4 space-y-5">
        {SECTIONS.map((section) => (
          <NavGroup
            key={section.title}
            section={section}
            onItemClick={onCloseMobile}
          />
        ))}
      </nav>

      {/* Trial banner — bottom, only when trial is live */}
      {trial.isActive && (
        <div className="px-3 pb-3 pt-2 border-t border-slate-800/60">
          <TrialBanner daysLeft={trial.daysLeft} />
        </div>
      )}
    </aside>
  );
}

/* ------------------------------------------------------------------ */

function NavGroup({
  section,
  onItemClick,
}: {
  section: NavSection;
  onItemClick: () => void;
}) {
  return (
    <div>
      <p className="px-3 pb-1.5 text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {section.title}
      </p>
      <ul className="space-y-0.5">
        {section.items.map((item) => (
          <li key={item.href}>
            <NavRow item={item} onClick={onItemClick} />
          </li>
        ))}
      </ul>
    </div>
  );
}

function NavRow({ item, onClick }: { item: NavItem; onClick: () => void }) {
  const { isActive } = useNavigation();
  const unlocked = useFeature(item.feature ?? 'dashboard'); // 'dashboard' is basic, always true
  const featureFlag = item.feature;
  const tier = useTier();

  const active = isActive(item.href);
  const isLocked = !!featureFlag && !unlocked;
  const requiredTier = featureFlag ? FEATURE_FLAGS[featureFlag] : null;

  const Icon = item.icon;

  const className = [
    'group flex items-center gap-3 px-3 py-2 rounded-md text-sm font-medium transition-colors',
    active
      ? 'bg-slate-800 text-white'
      : isLocked
        ? 'text-slate-500 hover:text-slate-300 hover:bg-slate-800/50'
        : 'text-slate-300 hover:text-white hover:bg-slate-800/60',
  ].join(' ');

  const content = (
    <>
      <Icon size={16} className={active ? 'text-emerald-400' : ''} aria-hidden />
      <span className="flex-1 truncate">{item.label}</span>
      {isLocked ? (
        <span className="flex items-center gap-1.5">
          <Lock size={11} className="text-slate-500" aria-hidden />
          <span
            className={[
              'text-[9px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded',
              requiredTier === 'enterprise'
                ? 'bg-amber-500/15 text-amber-300'
                : 'bg-emerald-500/15 text-emerald-300',
            ].join(' ')}
          >
            {requiredTier === 'enterprise' ? 'Ent' : 'Biz'}
          </span>
        </span>
      ) : (
        active && (
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" aria-hidden />
        )
      )}
    </>
  );

  if (isLocked) {
    // Send locked links to /dashboard/settings/billing so the user can see
    // the upgrade prompt. We don't want a hard 404 + don't want them sliding
    // into a feature that won't work.
    return (
      <Link
        href={`/dashboard/settings/billing?feature=${featureFlag}`}
        onClick={onClick}
        className={className}
        aria-disabled
        title={`${item.label} — requires ${requiredTier === 'enterprise' ? 'Enterprise' : 'Business'} tier (current: ${tier ?? 'basic'})`}
      >
        {content}
      </Link>
    );
  }

  return (
    <Link href={item.href} onClick={onClick} className={className}>
      {content}
    </Link>
  );
}
