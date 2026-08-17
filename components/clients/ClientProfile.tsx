'use client';

/**
 * ClientProfile — five-tab layout for a single service user.
 *
 * Top header bar shows the basics (name, status, key actions), the tab
 * strip switches between Overview · Contacts · Family · Documents · Audit.
 * Each tab is its own component to keep this file readable.
 */

import { useState } from 'react';
import Link from 'next/link';
import { ArrowLeft, ChevronRight, Archive, Pencil } from 'lucide-react';
import { useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { archiveClient } from '@/app/actions/clients';
import type { ClientWithRelations, EntityTag } from '@/types/clients';
import { StatusBadge, FundingBadge } from './StatusBadge';
import { OverviewTab } from './tabs/OverviewTab';
import { ContactsTab } from './tabs/ContactsTab';
import { FamilyPortalTab } from './tabs/FamilyPortalTab';
import { DocumentsTab, type ClientDocument } from './tabs/DocumentsTab';
import { AuditTrailTab, type AuditEntry } from './tabs/AuditTrailTab';

type TabKey = 'overview' | 'contacts' | 'family' | 'documents' | 'audit';

const TABS: Array<{ key: TabKey; label: string }> = [
  { key: 'overview',  label: 'Overview' },
  { key: 'contacts',  label: 'Contacts' },
  { key: 'family',    label: 'Family portal' },
  { key: 'documents', label: 'Documents' },
  { key: 'audit',     label: 'Audit trail' },
];

interface ClientProfileProps {
  client: ClientWithRelations;
  documents: ClientDocument[];
  audit: AuditEntry[];
  branches: Array<{ id: string; name: string; isMain: boolean }>;
  tags: EntityTag[];
  /** Distinct tags used across the organisation, for autocomplete. */
  tagSuggestions: string[];
  currentUserId: string;
}

export function ClientProfile({
  client,
  documents,
  audit,
  branches,
  tags,
  tagSuggestions,
  currentUserId,
}: ClientProfileProps) {
  const [tab, setTab] = useState<TabKey>('overview');
  const [archiving, startArchive] = useTransition();
  const router = useRouter();

  const name = `${client.first_name} ${client.last_name}`.trim();

  function handleArchive() {
    if (!window.confirm(`Archive ${name}? They'll be marked as discharged.`)) return;
    startArchive(async () => {
      const res = await archiveClient(client.id);
      if (res.ok) router.refresh();
      else window.alert(res.error);
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 sm:px-6 py-6 sm:py-8 space-y-6">
      {/* Breadcrumb */}
      <nav className="flex items-center gap-1.5 text-xs text-slate-500">
        <Link href="/dashboard/clients" className="hover:text-teal-700 inline-flex items-center gap-1">
          <ArrowLeft size={12} /> Clients
        </Link>
        <ChevronRight size={12} className="text-slate-400" />
        <span className="text-slate-700 font-medium truncate">{name}</span>
      </nav>

      {/* Header card */}
      <header className="rounded-2xl border border-slate-200 bg-white p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center gap-4">
        <ProfileAvatar src={client.photo_url} name={name} />
        <div className="flex-1 min-w-0">
          <h1 className="text-xl sm:text-2xl font-bold text-slate-900 tracking-tight truncate">
            {name}
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {client.dob ? `${ageFromDob(client.dob)} years · DOB ${formatDate(client.dob)}` : 'DOB not set'}
          </p>
          <div className="mt-3 flex flex-wrap items-center gap-1.5">
            <StatusBadge status={client.status} />
            <FundingBadge fundingType={client.funding_type} />
          </div>
        </div>
        <div className="flex gap-2 w-full sm:w-auto">
          {/* Edit covers every field including status — Archive is kept as a
              one-click shortcut for the most common terminal change. */}
          <Link
            href={`/dashboard/clients/${client.id}/edit`}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800"
          >
            <Pencil size={14} />
            Edit
          </Link>
          {client.status !== 'discharged' && client.status !== 'deceased' && (
            <button
              type="button"
              onClick={handleArchive}
              disabled={archiving}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md text-sm font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-50"
            >
              <Archive size={14} />
              {archiving ? 'Archiving…' : 'Archive'}
            </button>
          )}
        </div>
      </header>

      {/* Tab strip */}
      <div role="tablist" className="flex gap-1 overflow-x-auto -mx-4 px-4 sm:mx-0 sm:px-0 border-b border-slate-200">
        {TABS.map((t) => (
          <button
            key={t.key}
            role="tab"
            aria-selected={tab === t.key}
            onClick={() => setTab(t.key)}
            className={[
              'whitespace-nowrap px-4 py-2.5 text-sm font-semibold border-b-2 transition-colors -mb-px',
              tab === t.key
                ? 'border-teal-600 text-teal-700'
                : 'border-transparent text-slate-500 hover:text-slate-900',
            ].join(' ')}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* Tab body */}
      <div>
        {tab === 'overview' && (
          <OverviewTab
            client={client}
            branches={branches}
            tags={tags}
            tagSuggestions={tagSuggestions}
          />
        )}
        {tab === 'contacts' && <ContactsTab client={client} />}
        {tab === 'family' && <FamilyPortalTab client={client} />}
        {tab === 'documents' && <DocumentsTab clientId={client.id} initialDocuments={documents} currentUserId={currentUserId} />}
        {tab === 'audit' && <AuditTrailTab entries={audit} />}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

function ProfileAvatar({ src, name }: { src: string | null; name: string }) {
  const initials =
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0])
      .join('')
      .toUpperCase() || '?';
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={name}
        className="h-16 w-16 rounded-full object-cover border border-slate-200"
      />
    );
  }
  return (
    <span className="flex h-16 w-16 items-center justify-center rounded-full bg-teal-50 text-teal-700 text-xl font-bold border border-teal-100">
      {initials}
    </span>
  );
}

function ageFromDob(iso: string): number {
  return Math.floor((Date.now() - new Date(iso).getTime()) / (365.25 * 24 * 60 * 60 * 1000));
}

function formatDate(iso: string): string {
  const d = new Date(iso);
  return d.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
