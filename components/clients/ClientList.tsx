'use client';

/**
 * ClientList — the /dashboard/clients body.
 *
 *   - Search bar with 350ms debounce (writes to ?q=).
 *   - Sort dropdown inline.
 *   - "Filters" button opens `<ClientFilters>` sheet (status, funding,
 *     branch, gender, has-active-care-plan, added-between).
 *   - Each card carries a `<ClientQuickActions>` dropdown for in-context
 *     navigation + archive.
 *   - Pagination at 20/page.
 */

import { useEffect, useState, useTransition } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import Link from 'next/link';
import { Search, Plus, UserPlus, ChevronLeft, ChevronRight, Loader2 } from 'lucide-react';
import type { ClientListItem, GetClientsFilters } from '@/types/clients';
import { StatusBadge, FundingBadge } from './StatusBadge';
import { ClientFilters, FilterTriggerButton } from './ClientFilters';
import { ClientQuickActions } from './ClientQuickActions';

interface ClientListProps {
  initialRows: ClientListItem[];
  initialTotal: number;
  initialFilters: GetClientsFilters;
  page: number;
  pageSize: number;
  branches: Array<{ id: string; name: string; isMain: boolean }>;
  /** Distinct tags in use across the org, most-used first. */
  availableTags?: Array<{ tag: string; count: number }>;
}

export function ClientList({
  initialRows,
  initialTotal,
  initialFilters,
  page,
  pageSize,
  branches,
  availableTags = [],
}: ClientListProps) {
  const router = useRouter();
  const sp = useSearchParams();
  const [pending, startTransition] = useTransition();
  const [filtersOpen, setFiltersOpen] = useState(false);

  // Debounced search input.
  const [searchInput, setSearchInput] = useState(initialFilters.search ?? '');
  useEffect(() => {
    setSearchInput(initialFilters.search ?? '');
  }, [initialFilters.search]);

  useEffect(() => {
    const current = sp.get('q') ?? '';
    if (current === searchInput) return;
    const timeoutId = window.setTimeout(() => {
      updateUrl({ q: searchInput || undefined, page: '1' });
    }, 350);
    return () => window.clearTimeout(timeoutId);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchInput]);

  function updateUrl(patch: Record<string, string | undefined>) {
    const next = new URLSearchParams(sp.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v === undefined || v === '') next.delete(k);
      else next.set(k, v);
    }
    startTransition(() => {
      router.push(`/dashboard/clients?${next.toString()}`);
    });
  }

  const totalPages = Math.max(1, Math.ceil(initialTotal / pageSize));
  const fromCount = initialTotal === 0 ? 0 : (page - 1) * pageSize + 1;
  const toCount = Math.min(initialTotal, page * pageSize);
  const sortValue =
    (initialFilters.sortBy ?? 'name') +
    ':' +
    (initialFilters.sortDir ?? (initialFilters.sortBy === 'created' ? 'desc' : 'asc'));

  return (
    <div className="mx-auto max-w-7xl px-4 sm:px-6 py-8 sm:py-10 space-y-6">
      {/* Header row */}
      <div className="flex flex-col sm:flex-row sm:items-end sm:justify-between gap-3">
        <div>
          <p className="text-xs font-bold uppercase tracking-widest text-teal-700">
            Module · Clients
          </p>
          <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-slate-900 tracking-tight">
            Service users
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            {initialTotal === 0
              ? 'No clients yet — add your first one to get started.'
              : `${initialTotal} ${initialTotal === 1 ? 'client' : 'clients'} on your books.`}
          </p>
        </div>
        <Link
          href="/dashboard/clients/new"
          className="inline-flex items-center gap-2 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-600 transition-colors shadow-sm"
        >
          <Plus size={16} />
          Add new client
        </Link>
      </div>

      {/* Toolbar — search + filter button + sort */}
      <div className="rounded-2xl border border-slate-200 bg-white p-3 sm:p-4 flex flex-wrap items-center gap-2 sm:gap-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search
            size={16}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none"
            aria-hidden
          />
          <input
            type="search"
            inputMode="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search name, address, or YYYY-MM-DD DOB…"
            className="w-full h-10 pl-9 pr-3 rounded-md border border-slate-200 bg-slate-50 text-sm placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-600/40 focus:border-teal-300"
          />
        </div>

        <FilterTriggerButton onClick={() => setFiltersOpen(true)} searchParams={sp} />

        <select
          value={sortValue}
          onChange={(e) => {
            const [sort, dir] = e.target.value.split(':');
            updateUrl({ sort, dir, page: '1' });
          }}
          className="h-10 px-3 pr-8 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/40 focus:border-teal-300 cursor-pointer"
        >
          <option value="name:asc">Sort: Name A→Z</option>
          <option value="name:desc">Sort: Name Z→A</option>
          <option value="created:desc">Sort: Newest first</option>
          <option value="created:asc">Sort: Oldest first</option>
          <option value="status:asc">Sort: By status</option>
        </select>

        {pending && (
          <span className="inline-flex items-center gap-1 text-xs text-slate-500">
            <Loader2 size={13} className="animate-spin" /> updating…
          </span>
        )}
      </div>

      {/* Grid */}
      {initialRows.length === 0 ? (
        <EmptyState />
      ) : (
        <>
          <ul className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
            {initialRows.map((c) => (
              <li key={c.id}>
                <ClientCard c={c} />
              </li>
            ))}
          </ul>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between gap-3 pt-2">
              <p className="text-xs text-slate-500">
                Showing <span className="font-semibold text-slate-700">{fromCount}–{toCount}</span> of{' '}
                <span className="font-semibold text-slate-700">{initialTotal}</span>
              </p>
              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => updateUrl({ page: String(Math.max(1, page - 1)) })}
                  disabled={page <= 1}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
                >
                  <ChevronLeft size={14} /> Prev
                </button>
                <span className="text-xs font-semibold text-slate-700 px-2">
                  Page {page} of {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => updateUrl({ page: String(Math.min(totalPages, page + 1)) })}
                  disabled={page >= totalPages}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50 disabled:opacity-40 disabled:hover:bg-white"
                >
                  Next <ChevronRight size={14} />
                </button>
              </div>
            </div>
          )}
        </>
      )}

      <ClientFilters
        open={filtersOpen}
        onClose={() => setFiltersOpen(false)}
        branches={branches}
        showBranchFilter={branches.length > 1}
        availableTags={availableTags}
      />
    </div>
  );
}

/* --------------------------------------------------------------------- */

function ClientCard({ c }: { c: ClientListItem }) {
  const name = `${c.first_name} ${c.last_name}`.trim();
  const age = c.dob
    ? Math.floor((Date.now() - new Date(c.dob).getTime()) / (365.25 * 24 * 60 * 60 * 1000))
    : null;
  const canArchive = c.status !== 'discharged' && c.status !== 'deceased';

  return (
    <div className="relative group rounded-2xl border border-slate-200 bg-white p-4 hover:border-teal-400 hover:shadow-md hover:shadow-teal-900/5 transition-all">
      {/* Quick actions — top-right, sits above the wrapping link */}
      <div className="absolute top-3 right-3 z-10 opacity-0 group-hover:opacity-100 focus-within:opacity-100 transition-opacity">
        <ClientQuickActions
          clientId={c.id}
          clientName={name}
          canArchive={canArchive}
        />
      </div>

      <Link href={`/dashboard/clients/${c.id}`} className="block">
        <div className="flex items-start gap-3 pr-8">
          <Avatar src={c.photo_url} name={name} />
          <div className="min-w-0 flex-1">
            <p className="font-semibold text-slate-900 truncate">{name || 'Unnamed client'}</p>
            <p className="mt-0.5 text-xs text-slate-500">
              {age != null ? `${age} yrs` : 'DOB —'}
              {c.dob && <span className="ml-1 text-slate-400">· {formatDate(c.dob)}</span>}
            </p>
          </div>
        </div>

        <p className="mt-3 text-xs text-slate-600 leading-relaxed line-clamp-2">
          {c.address ?? <span className="text-slate-400">No address on file</span>}
        </p>

        {c.primary_diagnosis && (
          <p className="mt-2 text-xs text-slate-500 italic line-clamp-1">
            Primary: {c.primary_diagnosis}
          </p>
        )}

        <div className="mt-3 flex items-center gap-1.5 flex-wrap">
          <StatusBadge status={c.status} />
          <FundingBadge fundingType={c.funding_type} />
        </div>

        {/* Tags — capped at three so a heavily-tagged client can't stretch
            the card out of the grid. */}
        {c.tags && c.tags.length > 0 && (
          <div className="mt-2 flex items-center gap-1 flex-wrap">
            {c.tags.slice(0, 3).map((tag) => (
              <span
                key={tag}
                className="rounded-full border border-teal-200 bg-teal-50 px-2 py-0.5 text-[10px] font-semibold text-teal-800"
              >
                {tag}
              </span>
            ))}
            {c.tags.length > 3 && (
              <span className="text-[10px] font-semibold text-slate-400">
                +{c.tags.length - 3}
              </span>
            )}
          </div>
        )}
      </Link>
    </div>
  );
}

function Avatar({ src, name }: { src: string | null; name: string }) {
  const initials =
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((p) => p[0] ?? '')
      .join('')
      .toUpperCase() || '?';
  if (src) {
    // eslint-disable-next-line @next/next/no-img-element
    return (
      <img
        src={src}
        alt={name}
        className="h-12 w-12 rounded-full object-cover border border-slate-200"
      />
    );
  }
  return (
    <span className="flex h-12 w-12 items-center justify-center rounded-full bg-teal-50 text-teal-700 text-sm font-bold border border-teal-100">
      {initials}
    </span>
  );
}

function EmptyState() {
  return (
    <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white py-16 px-6 text-center">
      <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-teal-50 text-teal-700">
        <UserPlus size={24} aria-hidden />
      </div>
      <p className="mt-4 text-base font-bold text-slate-900">
        No clients match your filters
      </p>
      <p className="mt-1 text-sm text-slate-500 max-w-md mx-auto">
        Try clearing the filters above, or add your first client to get
        started — service users live here once they&apos;re on your books.
      </p>
      <Link
        href="/dashboard/clients/new"
        className="inline-flex items-center gap-2 mt-5 rounded-full bg-slate-900 px-5 py-2.5 text-sm font-bold text-white hover:bg-teal-600 transition-colors"
      >
        <Plus size={16} />
        Add your first client
      </Link>
    </div>
  );
}

function formatDate(iso: string) {
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
