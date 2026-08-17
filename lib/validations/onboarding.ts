/**
 * Validation schemas for the post-signup onboarding wizard.
 *
 * Each step's schema is exported separately so the server action and the
 * client form share the same source of truth. Phone numbers are normalised
 * through the same UK rule used in auth, dropped here verbatim to keep the
 * single-file usage shallow.
 */

import { z } from 'zod';
import { ORG_TYPES, USER_ROLES } from '@/types/global';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/** Strip whitespace + accept +44, 0044, or leading 0; normalise to +44…  */
const ukPhoneRule = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ''))
  .refine(
    (v) => /^(?:\+44|0044|0)\d{9,10}$/.test(v),
    'Enter a valid UK phone number (e.g. 07123 456789 or +44 7123 456789)',
  )
  .transform((v) => {
    if (v.startsWith('+44')) return v;
    if (v.startsWith('0044')) return '+44' + v.slice(4);
    return '+44' + v.slice(1);
  });

/** Looser UK rule for fields that are optional and can come back empty. */
const ukPhoneOptional = z
  .union([z.literal(''), ukPhoneRule])
  .transform((v) => (v === '' ? null : v))
  .nullable();

// ---------------------------------------------------------------------------
// Step 1: Organisation details
// ---------------------------------------------------------------------------

export const organisationDetailsSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Agency name must be at least 2 characters')
    .max(120, 'Agency name is too long'),
  orgType: z.enum(ORG_TYPES, {
    errorMap: () => ({ message: 'Pick the type of care you provide' }),
  }),
  cqcLocationId: z
    .string()
    .trim()
    .max(40, 'CQC location ID looks too long')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null)),
  phone: ukPhoneRule,
  address: z
    .string()
    .trim()
    .min(8, 'Enter your full registered address')
    .max(400, 'Address is too long'),
  logoUrl: z
    .string()
    .url('Logo URL must be valid')
    .optional()
    .or(z.literal(''))
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
});
export type OrganisationDetailsInput = z.infer<typeof organisationDetailsSchema>;

// ---------------------------------------------------------------------------
// Step 2: First branch
// ---------------------------------------------------------------------------

export const firstBranchSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Branch name must be at least 2 characters')
    .max(120, 'Branch name is too long'),
  address: z
    .string()
    .trim()
    .min(8, 'Enter the branch address')
    .max(400, 'Address is too long'),
  phone: ukPhoneRule,
});
export type FirstBranchInput = z.infer<typeof firstBranchSchema>;

// ---------------------------------------------------------------------------
// Step 3: Registered manager
// ---------------------------------------------------------------------------

export const registeredManagerSchema = z
  .object({
    iAmRegisteredManager: z.coerce.boolean(),
    rmFirstName: z.string().trim().max(60).optional().or(z.literal('')),
    rmLastName: z.string().trim().max(60).optional().or(z.literal('')),
    rmEmail: z
      .string()
      .trim()
      .toLowerCase()
      .optional()
      .or(z.literal(''))
      .transform((v) => (v ? v : null)),
    rmPhone: ukPhoneOptional,
  })
  .superRefine((data, ctx) => {
    if (data.iAmRegisteredManager) return; // self → no additional fields
    if (!data.rmFirstName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rmFirstName'],
        message: 'First name is required',
      });
    }
    if (!data.rmLastName) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rmLastName'],
        message: 'Last name is required',
      });
    }
    if (!data.rmEmail) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rmEmail'],
        message: 'Email is required so we can send the invite',
      });
    } else if (!z.string().email().safeParse(data.rmEmail).success) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rmEmail'],
        message: 'Enter a valid email',
      });
    }
    if (!data.rmPhone) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['rmPhone'],
        message: 'Phone is required',
      });
    }
  });
export type RegisteredManagerInput = z.infer<typeof registeredManagerSchema>;

// ---------------------------------------------------------------------------
// Step 4: Team invites — up to 5 people
// ---------------------------------------------------------------------------

const TEAM_INVITE_ROLES = ['manager', 'coordinator', 'carer'] as const;
export type TeamInviteRole = (typeof TEAM_INVITE_ROLES)[number];

export const teamInviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  role: z.enum(TEAM_INVITE_ROLES, {
    errorMap: () => ({ message: 'Pick a role' }),
  }),
});
export type TeamInviteInput = z.infer<typeof teamInviteSchema>;

export const inviteTeamSchema = z.object({
  members: z
    .array(teamInviteSchema)
    .max(5, 'You can invite up to 5 people during onboarding'),
});
export type InviteTeamInput = z.infer<typeof inviteTeamSchema>;

// Re-export so step components can read the role list without re-importing
// from this file's depths.
export { TEAM_INVITE_ROLES, USER_ROLES };
