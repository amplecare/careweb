/**
 * Validation for branch management.
 *
 * A branch is a registered location of the agency. For CQC purposes each
 * physical location that delivers regulated activity has its own CQC location
 * ID, which is why that field is here rather than only on the organisation.
 *
 * Phone normalisation matches `lib/validations/clients.ts` — same rules, so a
 * number entered on a branch and the same number on a client store identically.
 */

import { z } from 'zod';

const ukPhoneOptional = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ''))
  .refine((v) => v === '' || /^(?:\+44|0044|0)\d{9,10}$/.test(v), {
    message: 'Enter a valid UK phone number',
  })
  .transform((v) =>
    v === ''
      ? null
      : v.startsWith('+44')
        ? v
        : v.startsWith('0044')
          ? '+44' + v.slice(4)
          : '+44' + v.slice(1),
  )
  .nullable()
  .or(z.literal('').transform(() => null));

export const branchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Give the branch a name')
    .max(100, 'Branch names must be 100 characters or fewer'),
  address: z
    .string()
    .trim()
    .max(300, 'Address must be 300 characters or fewer')
    .optional()
    .transform((v) => (v ? v : null)),
  phone: ukPhoneOptional.optional().default(null),
  /**
   * CQC location IDs look like `1-123456789`. We don't hard-validate the
   * format — CQC has issued several over the years and rejecting a valid ID
   * because our regex is stale would be worse than storing a typo.
   */
  cqcLocationId: z
    .string()
    .trim()
    .max(50, 'CQC location ID must be 50 characters or fewer')
    .optional()
    .transform((v) => (v ? v : null)),
  /** Promoting a branch to main demotes whichever branch currently holds it. */
  isMain: z.boolean().optional().default(false),
});

export type BranchInput = z.input<typeof branchSchema>;
export type BranchParsed = z.output<typeof branchSchema>;
