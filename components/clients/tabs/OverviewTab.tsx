'use client';

/**
 * Overview tab — read-only summary card grid. Editing happens via the
 * `/dashboard/clients/[id]/edit` route, reached from the Edit button in the
 * profile header. The key-safe code is masked by default and revealed on
 * click — required by every customer that turns up to a CQC audit.
 */

import { useState } from 'react';
import { Eye, EyeOff, MapPin } from 'lucide-react';
import type { ClientWithRelations, EntityTag } from '@/types/clients';
import { TagManager } from '../TagManager';

interface OverviewTabProps {
  client: ClientWithRelations;
  branches: Array<{ id: string; name: string; isMain: boolean }>;
  tags: EntityTag[];
  tagSuggestions: string[];
}

export function OverviewTab({ client, branches, tags, tagSuggestions }: OverviewTabProps) {
  const branch = branches.find((b) => b.id === client.branch_id);
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 sm:gap-5">
      {/* Quick stats */}
      <section className="lg:col-span-3 grid grid-cols-2 sm:grid-cols-3 gap-3 sm:gap-4">
        <StatTile label="Active care plans" value={String(client.carePlanCount)} />
        <StatTile label="Total visits" value={String(client.visitCount)} />
        <StatTile
          label="Last visit"
          value={client.lastVisitAt ? relative(client.lastVisitAt) : 'No visits yet'}
        />
      </section>

      {/* Tags & categorisation */}
      <div className="lg:col-span-3">
        <TagManager
          serviceUserId={client.id}
          initialTags={tags}
          suggestions={tagSuggestions}
        />
      </div>

      {/* Identity card */}
      <Card title="Identity" className="lg:col-span-2">
        <Row label="Date of birth">{client.dob ? formatDate(client.dob) : '—'}</Row>
        <Row label="Phone">{client.phone ?? '—'}</Row>
        <Row label="Email">{client.email ?? '—'}</Row>
        <Row label="Preferred carer gender">{prettyGender(client.preferred_carer_gender)}</Row>
        <Row label="Branch">{branch?.name ?? '—'}</Row>
      </Card>

      {/* Address + key safe */}
      <Card title="Home">
        <Row label="Address">
          <div className="space-y-2">
            <p className="text-slate-900 whitespace-pre-line">
              {client.address ?? '—'}
            </p>
            {client.address && (
              <a
                href={`https://maps.google.com/?q=${encodeURIComponent(client.address)}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-semibold text-teal-700 hover:underline"
              >
                <MapPin size={11} /> Open in maps
              </a>
            )}
          </div>
        </Row>
        <Row label="Key safe code">
          <KeySafeReveal code={client.key_safe_code} />
        </Row>
      </Card>

      {/* Medical */}
      <Card title="Medical" className="lg:col-span-2">
        <Row label="Primary diagnosis">{client.primary_diagnosis ?? '—'}</Row>
        <Row label="Secondary conditions">
          {client.secondary_conditions.length === 0 ? (
            <span className="text-slate-400">None recorded</span>
          ) : (
            <ul className="flex flex-wrap gap-1.5">
              {client.secondary_conditions.map((c) => (
                <li
                  key={c}
                  className="text-xs font-medium bg-slate-100 text-slate-700 rounded-full px-2.5 py-1"
                >
                  {c}
                </li>
              ))}
            </ul>
          )}
        </Row>
        <Row label="GP name">{client.gp_name ?? '—'}</Row>
        <Row label="GP phone">{client.gp_phone ?? '—'}</Row>
      </Card>

      {/* Cultural / religious */}
      <Card title="Cultural & religious">
        <p className="text-sm text-slate-700 whitespace-pre-line leading-relaxed">
          {client.cultural_religious_notes ?? <span className="text-slate-400">No notes recorded</span>}
        </p>
      </Card>
    </div>
  );
}

/* ----------------------------------------------------------------------- */

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4">
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
        {label}
      </p>
      <p className="mt-2 text-2xl font-bold text-slate-900 tracking-tight">
        {value}
      </p>
    </div>
  );
}

function Card({ title, className = '', children }: { title: string; className?: string; children: React.ReactNode }) {
  return (
    <section className={`rounded-2xl border border-slate-200 bg-white p-5 ${className}`}>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-3">
        {title}
      </p>
      <dl className="divide-y divide-slate-100">{children}</dl>
    </section>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2.5 grid grid-cols-3 gap-3 first:pt-0 last:pb-0">
      <dt className="text-xs font-medium text-slate-500 col-span-1 pt-0.5">{label}</dt>
      <dd className="text-sm text-slate-900 col-span-2 break-words">{children}</dd>
    </div>
  );
}

function KeySafeReveal({ code }: { code: string | null }) {
  const [shown, setShown] = useState(false);
  if (!code) return <>—</>;
  return (
    <button
      type="button"
      onClick={() => setShown((v) => !v)}
      className="inline-flex items-center gap-1.5 px-2 py-1 rounded-md font-mono text-sm bg-slate-900 text-white hover:bg-slate-800"
    >
      {shown ? (
        <>
          {code}
          <EyeOff size={12} />
        </>
      ) : (
        <>
          ••••••
          <Eye size={12} />
        </>
      )}
    </button>
  );
}

function prettyGender(p: ClientWithRelations['preferred_carer_gender']) {
  if (p === 'male') return 'Male';
  if (p === 'female') return 'Female';
  return 'No preference';
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

function relative(iso: string) {
  const date = new Date(iso);
  const days = Math.floor((Date.now() - date.getTime()) / (1000 * 60 * 60 * 24));
  if (days === 0) return 'Today';
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;
  return formatDate(iso);
}
