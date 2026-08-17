/**
 * Tag validation.
 *
 * Tags are free text typed by coordinators under time pressure, so the rules
 * are deliberately forgiving on input and strict on storage:
 *
 *   "  Falls Risk  "  →  "Falls Risk"     (trimmed, inner spacing collapsed)
 *   "falls risk"      →  duplicate of the above (matching is case-insensitive)
 *
 * Display case is preserved because "DoLS" and "PEG feed" are not the same
 * word as "dols" and "peg feed" to a human reading a care record.
 */

import { z } from 'zod';

/** Anything longer stops being a tag and starts being a note. */
export const TAG_MAX_LENGTH = 40;

/** Per-entity cap — mirrors the 20-item limit on secondary conditions. */
export const MAX_TAGS_PER_ENTITY = 20;

/**
 * Collapses whitespace and trims. Applied before both validation and
 * comparison so " falls   risk " and "falls risk" can never both be stored.
 */
export function normaliseTag(raw: string): string {
  return raw.replace(/\s+/g, ' ').trim();
}

/** Case-insensitive comparison key. Never stored — only used for dedupe. */
export function tagKey(raw: string): string {
  return normaliseTag(raw).toLowerCase();
}

export const tagSchema = z
  .string()
  .transform(normaliseTag)
  .pipe(
    z
      .string()
      .min(1, 'Enter a tag')
      .max(TAG_MAX_LENGTH, `Tags must be ${TAG_MAX_LENGTH} characters or fewer`)
      // Commas would break any future "tag1, tag2" paste-import, and slashes
      // read as hierarchy that this flat table doesn't support.
      .regex(/^[^,/]+$/, 'Tags cannot contain commas or slashes'),
  );

export type TagInput = z.input<typeof tagSchema>;
