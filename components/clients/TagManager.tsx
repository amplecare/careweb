'use client';

/**
 * Tags & categorisation for one client.
 *
 * Free-text tags with autocomplete from what the organisation already uses —
 * the suggestion list is the whole point. Without it every coordinator
 * invents their own spelling ("falls risk", "Falls-Risk", "FALLS") and the
 * filter on the list screen becomes useless within a month.
 *
 * Add and remove are optimistic: the pill appears or disappears immediately
 * and rolls back with an inline error if the server rejects it. Duplicate and
 * cap checks run server-side too — this component is the fast path, not the
 * source of truth.
 */

import { useMemo, useRef, useState, useTransition } from 'react';
import { Plus, Tag as TagIcon, X } from 'lucide-react';
import { addClientTag, removeClientTag } from '@/app/actions/tags';
import { MAX_TAGS_PER_ENTITY, TAG_MAX_LENGTH, tagKey } from '@/lib/validations/tags';
import type { EntityTag } from '@/types/clients';
import { cn } from '@/lib/utils';

interface TagManagerProps {
  serviceUserId: string;
  initialTags: EntityTag[];
  /** Distinct tags already used across the organisation, most-used first. */
  suggestions: string[];
  /** Read-only mode for roles that shouldn't recategorise clients. */
  canEdit?: boolean;
}

/** Optimistic rows get a temporary id so React keys stay stable. */
const TEMP_PREFIX = 'temp:';

export function TagManager({
  serviceUserId,
  initialTags,
  suggestions,
  canEdit = true,
}: TagManagerProps) {
  const [tags, setTags] = useState<EntityTag[]>(initialTags);
  const [draft, setDraft] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const inputRef = useRef<HTMLInputElement>(null);

  const atCap = tags.length >= MAX_TAGS_PER_ENTITY;

  // Suggestions the client doesn't already have, matching what's been typed.
  const filteredSuggestions = useMemo(() => {
    const applied = new Set(tags.map((t) => tagKey(t.tag)));
    const typed = tagKey(draft);
    return suggestions
      .filter((s) => !applied.has(tagKey(s)))
      .filter((s) => (typed ? tagKey(s).includes(typed) : true))
      .slice(0, 8);
  }, [suggestions, tags, draft]);

  function handleAdd(raw: string) {
    const value = raw.trim();
    if (!value || isPending) return;

    if (tags.some((t) => tagKey(t.tag) === tagKey(value))) {
      setError(`"${value}" is already on this client`);
      return;
    }
    if (atCap) {
      setError(`A client can have at most ${MAX_TAGS_PER_ENTITY} tags`);
      return;
    }

    setError(null);
    setDraft('');

    const optimistic: EntityTag = {
      id: `${TEMP_PREFIX}${value}`,
      tag: value,
      created_at: new Date().toISOString(),
      created_by: null,
    };
    setTags((prev) => [...prev, optimistic]);

    startTransition(async () => {
      const result = await addClientTag(serviceUserId, value);
      if (!result.ok) {
        setTags((prev) => prev.filter((t) => t.id !== optimistic.id));
        setError(result.error ?? 'Could not add that tag');
        return;
      }
      // Swap the temp row for the real one so removal has a real id.
      setTags((prev) =>
        prev.map((t) =>
          t.id === optimistic.id ? { ...t, id: result.data!.id, tag: result.data!.tag } : t,
        ),
      );
    });
  }

  function handleRemove(tag: EntityTag) {
    if (isPending || tag.id.startsWith(TEMP_PREFIX)) return;

    setError(null);
    const before = tags;
    setTags((prev) => prev.filter((t) => t.id !== tag.id));

    startTransition(async () => {
      const result = await removeClientTag(tag.id);
      if (!result.ok) {
        setTags(before);
        setError(result.error ?? 'Could not remove that tag');
      }
    });
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <TagIcon size={14} className="text-teal-700" aria-hidden />
          <h3 className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
            Tags
          </h3>
        </div>
        <span className="text-[10px] tabular-nums text-slate-400">
          {tags.length}/{MAX_TAGS_PER_ENTITY}
        </span>
      </div>

      {/* Applied tags */}
      <ul className="mt-3 flex flex-wrap gap-1.5">
        {tags.length === 0 && (
          <li className="text-xs text-slate-400">
            No tags yet — add one to group this client with others like them.
          </li>
        )}
        {tags.map((tag) => (
          <li key={tag.id}>
            <span
              className={cn(
                'inline-flex items-center gap-1 rounded-full border border-teal-200 bg-teal-50',
                'py-0.5 pl-2.5 text-xs font-semibold text-teal-800',
                canEdit ? 'pr-1' : 'pr-2.5',
                tag.id.startsWith(TEMP_PREFIX) && 'opacity-60',
              )}
            >
              {tag.tag}
              {canEdit && (
                <button
                  type="button"
                  onClick={() => handleRemove(tag)}
                  aria-label={`Remove tag ${tag.tag}`}
                  className={cn(
                    'rounded-full p-0.5 text-teal-600 transition-colors',
                    'hover:bg-teal-200/60 hover:text-teal-900',
                    'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                  )}
                >
                  <X size={11} strokeWidth={3} />
                </button>
              )}
            </span>
          </li>
        ))}
      </ul>

      {canEdit && (
        <>
          {/* Add field */}
          <div className="mt-3 flex gap-2">
            <input
              ref={inputRef}
              type="text"
              value={draft}
              maxLength={TAG_MAX_LENGTH}
              disabled={atCap}
              onChange={(e) => {
                setDraft(e.target.value);
                if (error) setError(null);
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  e.preventDefault();
                  handleAdd(draft);
                }
              }}
              placeholder={atCap ? 'Tag limit reached' : 'e.g. Falls risk, Dementia, DoLS'}
              aria-label="Add a tag"
              className={cn(
                'min-w-0 flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-sm',
                'placeholder:text-slate-400',
                'focus:border-teal-500 focus:outline-none focus:ring-1 focus:ring-teal-500',
                'disabled:cursor-not-allowed disabled:bg-slate-50',
              )}
            />
            <button
              type="button"
              onClick={() => handleAdd(draft)}
              disabled={!draft.trim() || atCap || isPending}
              className={cn(
                'inline-flex shrink-0 items-center gap-1 rounded-lg bg-teal-700 px-3 py-1.5',
                'text-xs font-bold text-white transition-colors hover:bg-teal-800',
                'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                'disabled:cursor-not-allowed disabled:opacity-40',
              )}
            >
              <Plus size={13} strokeWidth={3} />
              Add
            </button>
          </div>

          {error && (
            <p role="alert" className="mt-2 text-xs font-medium text-red-600">
              {error}
            </p>
          )}

          {/* Suggestions from the rest of the organisation */}
          {filteredSuggestions.length > 0 && !atCap && (
            <div className="mt-3">
              <p className="text-[10px] font-bold uppercase tracking-widest text-slate-400">
                Used elsewhere in your agency
              </p>
              <ul className="mt-1.5 flex flex-wrap gap-1.5">
                {filteredSuggestions.map((s) => (
                  <li key={s}>
                    <button
                      type="button"
                      onClick={() => handleAdd(s)}
                      className={cn(
                        'rounded-full border border-slate-200 bg-white px-2.5 py-0.5',
                        'text-xs font-medium text-slate-600 transition-colors',
                        'hover:border-teal-300 hover:bg-teal-50 hover:text-teal-800',
                        'focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500',
                      )}
                    >
                      + {s}
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}
