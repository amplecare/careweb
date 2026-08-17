'use client';

/**
 * ClientFilters — collapsible filter sheet for the clients listing.
 *
 * Renders as a right-side slide-in sheet on all screen sizes (cleaner than
 * trying to be a sidebar at narrow widths). Filters are written to the URL
 * search params so:
 *
 *   - the list state is deep-linkable / shareable
 *   - back-button navigation works as expected
 *   - the server component re-renders with the new filters
 *
 * Multi-select fields (status, funding, branch) are stored as comma-separated
 * lists. An "active count" is exposed via the headless wrapper so the page
 * can show a badge on the "Filters" trigger button.
 */

import { useEffect, useMemo, useState } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { X, RotateCcw, Filter, ChevronDown } from 'lucide-react';
import {
  CLIENT_STATUS_LABELS,
  FUNDING_TYPE_LABELS,
  type ClientListItem,
} from '@/types/clients';

type Status = ClientListItem['status'];
type Funding = ClientListItem['funding_type'];

interface Branch {
  id: string;
  name: string;
  isMain: boolean;
}

interface ClientFiltersProps {
  open: boolean;
  onClose: () => void;
  branches: Branch[];
  /** Whether to show the multi-branch picker (Enterprise / multi-branch orgs). */
  showBranchFilter?: boolean;
  /**
   * Distinct tags in use across the organisation, most-used first. The
   * section hides itself entirely when the agency hasn't tagged anything yet
   * — an empty filter group is just noise.
   */
  availableTags?: Array<{ tag: string; count: number }>;
}

/** Count of non-default filter dimensions for the trigger badge. */
export function countActiveFilters(sp: URLSearchParams): number {
  let n = 0;
  if (sp.get('q')) n++;
  if (sp.get('status')) n++;
  if (sp.get('funding')) n++;
  if (sp.get('branch')) n++;
  if (sp.get('tag')) n++;
  if (sp.get('gender') && sp.get('gender') !== 'any') n++;
  if (sp.get('hasCarePlan') && sp.get('hasCarePlan') !== 'any') n++;
  if (sp.get('from')) n++;
  if (sp.get('to')) n++;
  return n;
}

export function ClientFilters({
  open,
  onClose,
  branches,
  showBranchFilter = true,
  availableTags = [],
}: ClientFiltersProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  // Local state mirrors the URL while the panel is open — applied via Apply.
  const [statuses, setStatuses] = useState<Status[]>([]);
  const [fundings, setFundings] = useState<Funding[]>([]);
  const [branchIds, setBranchIds] = useState<string[]>([]);
  const [tags, setTags] = useState<string[]>([]);
  const [gender, setGender] = useState<'male' | 'female' | 'no_preference' | 'any'>('any');
  const [hasCarePlan, setHasCarePlan] = useState<'yes' | 'no' | 'any'>('any');
  const [addedFrom, setAddedFrom] = useState('');
  const [addedTo, setAddedTo] = useState('');

  // Pull URL state into local state when the panel opens.
  useEffect(() => {
    if (!open) return;
    setStatuses(parseCsv<Status>(searchParams.get('status'), ['active','on_hold','discharged','deceased']));
    setFundings(parseCsv<Funding>(searchParams.get('funding'), ['council','private','nhs','mixed','self_funded']));
    setBranchIds(parseCsv<string>(searchParams.get('branch')));
    setTags(parseCsv<string>(searchParams.get('tag')));
    setGender((searchParams.get('gender') as typeof gender) ?? 'any');
    setHasCarePlan((searchParams.get('hasCarePlan') as typeof hasCarePlan) ?? 'any');
    setAddedFrom(searchParams.get('from') ?? '');
    setAddedTo(searchParams.get('to') ?? '');
  }, [open, searchParams]);

  // ESC closes.
  useEffect(() => {
    if (!open) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const activeCount = useMemo(
    () => countActiveFilters(searchParams),
    [searchParams],
  );

  function toggle<T extends string>(set: T[], value: T): T[] {
    return set.includes(value) ? set.filter((v) => v !== value) : [...set, value];
  }

  function apply() {
    const next = new URLSearchParams(searchParams.toString());
    setCsv(next, 'status', statuses);
    setCsv(next, 'funding', fundings);
    setCsv(next, 'branch', branchIds);
    setCsv(next, 'tag', tags);
    setIfNotDefault(next, 'gender', gender, 'any');
    setIfNotDefault(next, 'hasCarePlan', hasCarePlan, 'any');
    setIfNotEmpty(next, 'from', addedFrom);
    setIfNotEmpty(next, 'to', addedTo);
    next.set('page', '1');
    router.push(`?${next.toString()}`);
    onClose();
  }

  function clearAll() {
    setStatuses([]);
    setFundings([]);
    setBranchIds([]);
    setTags([]);
    setGender('any');
    setHasCarePlan('any');
    setAddedFrom('');
    setAddedTo('');
  }

  return (
    <>
      {/* Backdrop */}
      <div
        className={[
          'fixed inset-0 z-40 bg-slate-900/30 backdrop-blur-sm transition-opacity duration-200',
          open ? 'opacity-100 pointer-events-auto' : 'opacity-0 pointer-events-none',
        ].join(' ')}
        onClick={onClose}
        aria-hidden
      />

      {/* Sheet */}
      <aside
        role="dialog"
        aria-label="Filter clients"
        aria-hidden={!open}
        className={[
          'fixed top-0 bottom-0 right-0 z-50 w-full sm:max-w-sm bg-white shadow-2xl flex flex-col',
          'transition-transform duration-300 ease-out',
          open ? 'translate-x-0' : 'translate-x-full',
        ].join(' ')}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200">
          <div className="flex items-center gap-2">
            <Filter size={16} className="text-teal-700" />
            <h2 className="text-base font-bold text-slate-900">Filters</h2>
            {activeCount > 0 && (
              <span className="ml-1 inline-flex h-5 min-w-[20px] items-center justify-center px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold">
                {activeCount}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
            aria-label="Close"
          >
            <X size={16} />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 space-y-7">
          {/* Status */}
          <Section title="Status">
            <CheckboxList
              options={Object.entries(CLIENT_STATUS_LABELS).map(([value, label]) => ({
                value: value as Status,
                label,
              }))}
              selected={statuses}
              onChange={(v) => setStatuses(toggle(statuses, v as Status))}
            />
          </Section>

          {/* Funding */}
          <Section title="Funding type">
            <CheckboxList
              options={Object.entries(FUNDING_TYPE_LABELS).map(([value, label]) => ({
                value: value as Funding,
                label,
              }))}
              selected={fundings}
              onChange={(v) => setFundings(toggle(fundings, v as Funding))}
            />
          </Section>

          {/* Branch */}
          {showBranchFilter && branches.length > 1 && (
            <Section title="Branch">
              <CheckboxList
                options={branches.map((b) => ({
                  value: b.id,
                  label: b.name + (b.isMain ? ' (Main)' : ''),
                }))}
                selected={branchIds}
                onChange={(v) => setBranchIds(toggle(branchIds, v))}
              />
            </Section>
          )}

          {/* Tags — hidden until the agency actually uses tags */}
          {availableTags.length > 0 && (
            <Section title="Tags">
              <CheckboxList
                options={availableTags.map((t) => ({
                  value: t.tag,
                  label: t.count > 1 ? `${t.tag} (${t.count})` : t.tag,
                }))}
                selected={tags}
                onChange={(v) => setTags(toggle(tags, v))}
              />
            </Section>
          )}

          {/* Preferred carer gender */}
          <Section title="Preferred carer gender">
            <RadioGroup<typeof gender>
              name="gender"
              value={gender}
              onChange={setGender}
              options={[
                { value: 'any', label: 'Any' },
                { value: 'male', label: 'Male' },
                { value: 'female', label: 'Female' },
                { value: 'no_preference', label: 'No preference' },
              ]}
            />
          </Section>

          {/* Has active care plan */}
          <Section title="Has active care plan">
            <RadioGroup<typeof hasCarePlan>
              name="hasCarePlan"
              value={hasCarePlan}
              onChange={setHasCarePlan}
              options={[
                { value: 'any', label: 'Any' },
                { value: 'yes', label: 'Yes' },
                { value: 'no', label: 'No' },
              ]}
            />
          </Section>

          {/* Added between */}
          <Section title="Added between">
            <div className="grid grid-cols-2 gap-2">
              <label className="block text-xs font-semibold text-slate-700">
                From
                <input
                  type="date"
                  value={addedFrom}
                  onChange={(e) => setAddedFrom(e.target.value)}
                  className="mt-1 block w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
              </label>
              <label className="block text-xs font-semibold text-slate-700">
                To
                <input
                  type="date"
                  value={addedTo}
                  onChange={(e) => setAddedTo(e.target.value)}
                  className="mt-1 block w-full h-9 px-3 rounded-md border border-slate-200 bg-white text-sm focus:outline-none focus:ring-2 focus:ring-teal-600/40"
                />
              </label>
            </div>
          </Section>
        </div>

        {/* Footer */}
        <div className="border-t border-slate-200 px-5 py-3 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={clearAll}
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-600 hover:text-slate-900"
          >
            <RotateCcw size={12} />
            Clear all
          </button>
          <button
            type="button"
            onClick={apply}
            className="inline-flex items-center gap-1.5 rounded-md bg-slate-900 text-white px-5 py-2 text-sm font-bold hover:bg-teal-600"
          >
            Apply filters
          </button>
        </div>
      </aside>
    </>
  );
}

/* ----------------------------------------------------------------------- */

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mb-2">
        {title}
      </p>
      {children}
    </div>
  );
}

function CheckboxList<T extends string>({
  options,
  selected,
  onChange,
}: {
  options: Array<{ value: T; label: string }>;
  selected: T[];
  onChange: (value: T) => void;
}) {
  return (
    <ul className="space-y-1.5">
      {options.map(({ value, label }) => (
        <li key={value}>
          <label className="flex items-center gap-2.5 cursor-pointer">
            <input
              type="checkbox"
              checked={selected.includes(value)}
              onChange={() => onChange(value)}
              className="h-4 w-4 rounded border-slate-300 text-teal-600 focus:ring-teal-600 focus:ring-offset-0"
            />
            <span className="text-sm text-slate-700">{label}</span>
          </label>
        </li>
      ))}
    </ul>
  );
}

function RadioGroup<T extends string>({
  name,
  value,
  options,
  onChange,
}: {
  name: string;
  value: T;
  options: Array<{ value: T; label: string }>;
  onChange: (next: T) => void;
}) {
  return (
    <ul className="flex flex-wrap gap-1.5">
      {options.map((opt) => {
        const active = value === opt.value;
        return (
          <li key={opt.value}>
            <label
              className={[
                'inline-flex items-center px-3 py-1.5 rounded-full border text-xs font-semibold cursor-pointer',
                active
                  ? 'bg-teal-600 text-white border-teal-600'
                  : 'bg-white text-slate-700 border-slate-200 hover:border-slate-300',
              ].join(' ')}
            >
              <input
                type="radio"
                name={name}
                checked={active}
                onChange={() => onChange(opt.value)}
                className="sr-only"
              />
              {opt.label}
            </label>
          </li>
        );
      })}
    </ul>
  );
}

/** Button that opens the filter sheet, with a badge for the active count. */
export function FilterTriggerButton({
  onClick,
  searchParams,
}: {
  onClick: () => void;
  searchParams: URLSearchParams;
}) {
  const count = countActiveFilters(searchParams);
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-2 h-10 px-3.5 rounded-md border border-slate-200 bg-white text-sm font-semibold text-slate-700 hover:border-slate-300 hover:bg-slate-50 transition-colors"
    >
      <Filter size={14} />
      Filters
      {count > 0 && (
        <span className="inline-flex h-5 min-w-[20px] items-center justify-center px-1 rounded-full bg-teal-600 text-white text-[10px] font-bold">
          {count}
        </span>
      )}
      <ChevronDown size={12} className="text-slate-400" />
    </button>
  );
}

/* ----------------------------------------------------------------------- */
/* URL helpers                                                            */
/* ----------------------------------------------------------------------- */

function parseCsv<T extends string>(raw: string | null, allowed?: readonly T[]): T[] {
  if (!raw) return [];
  const parts = raw.split(',').map((s) => s.trim()).filter(Boolean);
  if (!allowed) return parts as T[];
  return parts.filter((p): p is T => (allowed as readonly string[]).includes(p));
}

function setCsv(sp: URLSearchParams, key: string, values: string[]) {
  if (values.length === 0) sp.delete(key);
  else sp.set(key, values.join(','));
}

function setIfNotDefault(
  sp: URLSearchParams,
  key: string,
  value: string,
  defaultValue: string,
) {
  if (!value || value === defaultValue) sp.delete(key);
  else sp.set(key, value);
}

function setIfNotEmpty(sp: URLSearchParams, key: string, value: string) {
  if (!value) sp.delete(key);
  else sp.set(key, value);
}
