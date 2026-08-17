'use client';

/**
 * ClientSearch — debounced autocomplete over `service_users`.
 *
 * Used as the global "find a client" input in scheduling, visits, incidents,
 * and the dashboard quick-search. The component is uncontrolled by default
 * (its own input value) and surfaces the picked client through `onSelect`.
 *
 * Keyboard:
 *   ↓ / ↑   move highlight
 *   Enter   pick the highlighted row
 *   Esc     close the dropdown
 *
 * Search columns: first_name, last_name, address, primary_diagnosis.
 * DOB matches exactly when the query is `YYYY-MM-DD`.
 */

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import { Search, X, Loader2 } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import type { ClientListItem } from '@/types/clients';
import { StatusBadge, FundingBadge } from './StatusBadge';

export interface ClientSearchResult extends ClientListItem {}

interface ClientSearchProps {
  placeholder?: string;
  /** Called when the user picks a row. */
  onSelect: (result: ClientSearchResult) => void;
  /** Optional autofocus on mount (useful in modal use). */
  autoFocus?: boolean;
  /** Optional className for the outer wrapper. */
  className?: string;
  /** Reset the input after a selection — defaults to true. */
  clearOnSelect?: boolean;
  /** Compact (no border) — for modal use. */
  compact?: boolean;
}

const DEBOUNCE_MS = 300;
const MAX_RESULTS = 8;

export function ClientSearch({
  placeholder = 'Search clients…',
  onSelect,
  autoFocus = false,
  className = '',
  clearOnSelect = true,
  compact = false,
}: ClientSearchProps) {
  const reactId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const [query, setQuery] = useState('');
  const [results, setResults] = useState<ClientSearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [open, setOpen] = useState(false);
  const [highlight, setHighlight] = useState(0);

  // Single supabase client kept across renders.
  const supabase = useMemo(() => createClient(), []);

  // Debounced fetch.
  useEffect(() => {
    const term = query.trim();
    if (term.length < 2) {
      setResults([]);
      setLoading(false);
      return;
    }
    setLoading(true);
    const handle = window.setTimeout(async () => {
      const escaped = term.replace(/[%_]/g, (m) => `\\${m}`);
      const isDate = /^\d{4}-\d{2}-\d{2}$/.test(term);
      const orFilter = isDate
        ? `first_name.ilike.%${escaped}%,last_name.ilike.%${escaped}%,address.ilike.%${escaped}%,primary_diagnosis.ilike.%${escaped}%,dob.eq.${term}`
        : `first_name.ilike.%${escaped}%,last_name.ilike.%${escaped}%,address.ilike.%${escaped}%,primary_diagnosis.ilike.%${escaped}%`;

      const { data, error } = await supabase
        .from('service_users')
        .select(
          'id, first_name, last_name, dob, address, status, funding_type, primary_diagnosis, photo_url, branch_id, created_at',
        )
        .or(orFilter)
        .order('last_name', { ascending: true })
        .limit(MAX_RESULTS);

      if (!error) {
        setResults((data ?? []) as ClientSearchResult[]);
        setHighlight(0);
      }
      setLoading(false);
    }, DEBOUNCE_MS);

    return () => window.clearTimeout(handle);
  }, [query, supabase]);

  // Outside click + Escape close.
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

  function pick(row: ClientSearchResult) {
    onSelect(row);
    setOpen(false);
    if (clearOnSelect) {
      setQuery('');
      setResults([]);
    } else {
      setQuery(`${row.first_name} ${row.last_name}`);
    }
  }

  function handleKey(e: React.KeyboardEvent<HTMLInputElement>) {
    if (!open || results.length === 0) return;
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      setHighlight((h) => Math.min(results.length - 1, h + 1));
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      setHighlight((h) => Math.max(0, h - 1));
    } else if (e.key === 'Enter') {
      e.preventDefault();
      const row = results[highlight];
      if (row) pick(row);
    }
  }

  const showDropdown = open && query.trim().length >= 2;

  return (
    <div ref={wrapperRef} className={`relative ${className}`}>
      <div
        className={[
          'flex items-center gap-2 rounded-md bg-white px-3 h-10',
          compact ? '' : 'border border-slate-200 focus-within:border-teal-300 focus-within:ring-2 focus-within:ring-teal-600/20',
        ].join(' ')}
      >
        <Search size={15} className="text-slate-400 flex-shrink-0" aria-hidden />
        <input
          ref={inputRef}
          type="search"
          inputMode="search"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          onKeyDown={handleKey}
          placeholder={placeholder}
          autoFocus={autoFocus}
          role="combobox"
          aria-expanded={showDropdown}
          aria-controls={`${reactId}-listbox`}
          aria-autocomplete="list"
          aria-activedescendant={
            showDropdown && results[highlight]
              ? `${reactId}-row-${results[highlight].id}`
              : undefined
          }
          className="flex-1 min-w-0 bg-transparent text-sm placeholder:text-slate-400 focus:outline-none"
        />
        {loading && <Loader2 size={13} className="text-slate-400 animate-spin" aria-hidden />}
        {query && !loading && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setResults([]);
              inputRef.current?.focus();
            }}
            className="p-1 text-slate-400 hover:text-slate-700"
            aria-label="Clear"
          >
            <X size={14} />
          </button>
        )}
      </div>

      {showDropdown && (
        <ul
          id={`${reactId}-listbox`}
          role="listbox"
          className="absolute z-30 mt-1 left-0 right-0 max-h-[400px] overflow-y-auto rounded-xl border border-slate-200 bg-white shadow-xl shadow-slate-900/10"
        >
          {results.length === 0 && !loading && (
            <li className="px-4 py-6 text-sm text-slate-500 text-center">
              No clients match <span className="font-mono text-slate-700">{query}</span>
            </li>
          )}
          {results.map((row, i) => (
            <li
              key={row.id}
              id={`${reactId}-row-${row.id}`}
              role="option"
              aria-selected={i === highlight}
              onMouseEnter={() => setHighlight(i)}
              onClick={() => pick(row)}
              className={[
                'flex items-center gap-3 px-4 py-2.5 cursor-pointer border-b border-slate-100 last:border-b-0',
                i === highlight ? 'bg-teal-50' : 'hover:bg-slate-50',
              ].join(' ')}
            >
              <Avatar src={row.photo_url} name={`${row.first_name} ${row.last_name}`} />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-semibold text-slate-900 truncate">
                  {row.first_name} {row.last_name}
                </p>
                <p className="text-xs text-slate-500 truncate">
                  {row.address ?? 'No address on file'}
                </p>
              </div>
              <div className="hidden sm:flex flex-col items-end gap-1">
                <StatusBadge status={row.status} />
                <FundingBadge fundingType={row.funding_type} />
              </div>
            </li>
          ))}
        </ul>
      )}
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
        className="h-8 w-8 rounded-full object-cover border border-slate-200 flex-shrink-0"
      />
    );
  }
  return (
    <span className="flex h-8 w-8 flex-shrink-0 items-center justify-center rounded-full bg-teal-50 text-teal-700 text-xs font-bold border border-teal-100">
      {initials}
    </span>
  );
}
