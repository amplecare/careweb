'use client';

/**
 * ClientQuickActions — three-dot dropdown for a client card / row.
 *
 * Custom popover (no Radix dep) — click-outside + Escape close, focus
 * trapped naturally because everything is a `<button>` inside one menu.
 *
 * Wired actions:
 *   View Profile     → router push to /dashboard/clients/[id]
 *   Add Visit        → /dashboard/scheduling/new?clientId=…
 *   View Care Plan   → /dashboard/care-plans?clientId=…
 *   Add Incident     → /dashboard/incidents/new?clientId=…
 *   Call NOK         → `tel:` link to the NOK phone (skipped if no NOK)
 *   Archive          → confirms + calls `archiveClient` server action
 *
 * The dropdown lives on top of the client card; stopPropagation on the
 * trigger and items keeps clicks from bubbling to the parent <Link> the
 * card itself is wrapped in.
 */

import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import {
  MoreVertical,
  User,
  CalendarPlus,
  ClipboardList,
  AlertTriangle,
  Phone,
  Archive,
} from 'lucide-react';
import { archiveClient } from '@/app/actions/clients';

interface ClientQuickActionsProps {
  clientId: string;
  clientName: string;
  /** NOK phone, if we have it on the card payload — enables Call NOK. */
  nokPhone?: string | null;
  /** Hide the Archive item when the client is already discharged. */
  canArchive?: boolean;
  /** Optional callback after archive resolves successfully. */
  onArchived?: () => void;
}

interface ActionItem {
  key: string;
  label: string;
  Icon: typeof User;
  danger?: boolean;
  onClick: () => void;
  disabled?: boolean;
  href?: string;
}

export function ClientQuickActions({
  clientId,
  clientName,
  nokPhone,
  canArchive = true,
  onArchived,
}: ClientQuickActionsProps) {
  const router = useRouter();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [archiving, startArchive] = useTransition();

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

  function handleArchive() {
    setOpen(false);
    if (!window.confirm(`Archive ${clientName}? They'll be marked as discharged.`)) return;
    startArchive(async () => {
      const res = await archiveClient(clientId);
      if (res.ok) {
        onArchived?.();
        router.refresh();
      } else {
        window.alert(res.error);
      }
    });
  }

  const items: ActionItem[] = [
    {
      key: 'view',
      label: 'View profile',
      Icon: User,
      onClick: () => {
        setOpen(false);
        router.push(`/dashboard/clients/${clientId}`);
      },
    },
    {
      key: 'visit',
      label: 'Add visit',
      Icon: CalendarPlus,
      onClick: () => {
        setOpen(false);
        router.push(`/dashboard/scheduling/new?clientId=${clientId}`);
      },
    },
    {
      key: 'care_plan',
      label: 'View care plan',
      Icon: ClipboardList,
      onClick: () => {
        setOpen(false);
        router.push(`/dashboard/care-plans?clientId=${clientId}`);
      },
    },
    {
      key: 'incident',
      label: 'Add incident',
      Icon: AlertTriangle,
      onClick: () => {
        setOpen(false);
        router.push(`/dashboard/incidents/new?clientId=${clientId}`);
      },
    },
    {
      key: 'call',
      label: nokPhone ? `Call NOK (${nokPhone})` : 'Call NOK',
      Icon: Phone,
      disabled: !nokPhone,
      href: nokPhone ? `tel:${nokPhone}` : undefined,
      onClick: () => setOpen(false),
    },
    ...(canArchive
      ? [
          {
            key: 'archive',
            label: archiving ? 'Archiving…' : 'Archive client',
            Icon: Archive,
            danger: true,
            onClick: handleArchive,
            disabled: archiving,
          } as ActionItem,
        ]
      : []),
  ];

  return (
    <div ref={wrapperRef} className="relative">
      <button
        type="button"
        onClick={(e) => {
          e.preventDefault();
          e.stopPropagation();
          setOpen((v) => !v);
        }}
        className="flex h-8 w-8 items-center justify-center rounded-md bg-white/80 text-slate-500 hover:text-slate-900 hover:bg-white border border-slate-200 shadow-sm transition-colors"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-label="Client actions"
      >
        <MoreVertical size={15} aria-hidden />
      </button>

      {open && (
        <div
          role="menu"
          onClick={(e) => e.stopPropagation()}
          className="absolute top-full right-0 mt-1.5 w-56 rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/15 overflow-hidden z-20"
        >
          <ul className="py-1.5 text-sm">
            {items.map((item) => {
              const Icon = item.Icon;
              const className = [
                'flex w-full items-center gap-2.5 px-4 py-2 text-left transition-colors',
                item.disabled
                  ? 'text-slate-400 cursor-not-allowed'
                  : item.danger
                    ? 'text-red-600 hover:bg-red-50'
                    : 'text-slate-700 hover:bg-slate-50',
              ].join(' ');
              const inner = (
                <>
                  <Icon size={14} aria-hidden />
                  {item.label}
                </>
              );
              return (
                <li key={item.key}>
                  {item.href && !item.disabled ? (
                    <a
                      href={item.href}
                      onClick={(e) => {
                        e.stopPropagation();
                        item.onClick();
                      }}
                      className={className}
                    >
                      {inner}
                    </a>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.preventDefault();
                        e.stopPropagation();
                        if (item.disabled) return;
                        item.onClick();
                      }}
                      disabled={item.disabled}
                      className={className}
                    >
                      {inner}
                    </button>
                  )}
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}
