/**
 * Validation schemas for the Phase 2 client-management module.
 *
 * Three top-level forms:
 *   - createClient   — full multi-step intake from the New-Client wizard
 *   - updateClient   — same shape but every field is optional (PATCH-style)
 *   - contact        — add / update one service_user_contacts row
 *
 * Each step of the wizard has its own sub-schema so the wizard can validate
 * a single step in isolation before persisting it.
 */

import { z } from 'zod';

// ---------------------------------------------------------------------------
// Enum literals — mirror the postgres enums declared in migration 1.
// ---------------------------------------------------------------------------

export const SERVICE_USER_STATUSES = ['active', 'on_hold', 'discharged', 'deceased'] as const;
export type ServiceUserStatus = (typeof SERVICE_USER_STATUSES)[number];

export const CARE_GENDER_PREFS = ['male', 'female', 'no_preference'] as const;
export type CareGenderPref = (typeof CARE_GENDER_PREFS)[number];

export const FUNDING_TYPES = ['council', 'private', 'nhs', 'mixed', 'self_funded'] as const;
export type FundingType = (typeof FUNDING_TYPES)[number];

// ---------------------------------------------------------------------------
// Shared field rules
// ---------------------------------------------------------------------------

const ukPhoneOptional = z
  .string()
  .trim()
  .transform((v) => v.replace(/[\s\-().]/g, ''))
  .refine((v) => v === '' || /^(?:\+44|0044|0)\d{9,10}$/.test(v), {
    message: 'Enter a valid UK phone number',
  })
  .transform((v) => (v === '' ? null : v.startsWith('+44') ? v : v.startsWith('0044') ? '+44' + v.slice(4) : '+44' + v.slice(1)))
  .nullable()
  .or(z.literal('').transform(() => null));

const emailOptional = z
  .string()
  .trim()
  .toLowerCase()
  .max(254)
  .email('Enter a valid email')
  .or(z.literal('').transform(() => null))
  .nullable();

const dobRule = z
  .string()
  .trim()
  .refine((v) => /^\d{4}-\d{2}-\d{2}$/.test(v), 'Use YYYY-MM-DD')
  .refine((v) => {
    const date = new Date(v);
    return !Number.isNaN(date.getTime()) && date < new Date();
  }, 'Date of birth must be in the past');

// ---------------------------------------------------------------------------
// Wizard step 1 — Personal details
// ---------------------------------------------------------------------------

export const clientStep1Schema = z.object({
  firstName: z.string().trim().min(1, 'First name is required').max(60),
  lastName: z.string().trim().min(1, 'Last name is required').max(60),
  dob: dobRule,
  address: z.string().trim().min(8, 'Enter the full address').max(400),
  phone: ukPhoneOptional,
  email: emailOptional,
  preferredCarerGender: z.enum(CARE_GENDER_PREFS).default('no_preference'),
  culturalReligiousNotes: z
    .string()
    .trim()
    .max(1000, 'Keep notes under 1000 characters')
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
  photoUrl: z
    .string()
    .url()
    .or(z.literal(''))
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
});
export type ClientStep1Input = z.infer<typeof clientStep1Schema>;

// ---------------------------------------------------------------------------
// Wizard step 2 — Medical & Care
// ---------------------------------------------------------------------------

export const clientStep2Schema = z.object({
  primaryDiagnosis: z
    .string()
    .trim()
    .max(200)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
  secondaryConditions: z
    .array(z.string().trim().min(1).max(120))
    .max(20, 'Up to 20 conditions')
    .default([]),
  gpName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
  gpPhone: ukPhoneOptional,
  fundingType: z.enum(FUNDING_TYPES).default('private'),
  keySafeCode: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
  branchId: z
    .string()
    .uuid('Pick a branch')
    .optional()
    .or(z.literal('').transform(() => undefined)),
  status: z.enum(SERVICE_USER_STATUSES).default('active'),
});
export type ClientStep2Input = z.infer<typeof clientStep2Schema>;

// ---------------------------------------------------------------------------
// Wizard step 3 — Contacts & Family
// ---------------------------------------------------------------------------

export const contactSchema = z.object({
  fullName: z.string().trim().min(2, 'Name is required').max(120),
  relationship: z
    .string()
    .trim()
    .max(60)
    .optional()
    .transform((v) => (v && v.length > 0 ? v : null))
    .nullable(),
  phone: ukPhoneOptional,
  email: emailOptional,
  isNok: z.coerce.boolean().default(false),
  hasPortalAccess: z.coerce.boolean().default(false),
});
export type ContactInput = z.infer<typeof contactSchema>;

const contactsArrayRule = z
  .array(contactSchema)
  .min(1, 'Add at least one contact (NOK is required)')
  .superRefine((rows, ctx) => {
    const noks = rows.filter((c) => c.isNok);
    if (noks.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Mark one contact as Next of Kin',
      });
    }
    if (noks.length > 1) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: 'Only one Next of Kin allowed',
      });
    }
  });

export const clientStep3Schema = z.object({
  contacts: contactsArrayRule,
});
export type ClientStep3Input = z.infer<typeof clientStep3Schema>;

// ---------------------------------------------------------------------------
// Full create — concatenation of all three steps
// ---------------------------------------------------------------------------

export const createClientSchema = clientStep1Schema
  .merge(clientStep2Schema)
  .extend({ contacts: contactsArrayRule });
export type CreateClientInput = z.infer<typeof createClientSchema>;

// ---------------------------------------------------------------------------
// Update — same fields, all optional (PATCH).
// ---------------------------------------------------------------------------

const baseUpdate = clientStep1Schema.partial().merge(clientStep2Schema.partial());
export const updateClientSchema = baseUpdate;
export type UpdateClientInput = z.infer<typeof updateClientSchema>;
