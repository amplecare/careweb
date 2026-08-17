/**
 * Auth form validation schemas (canonical location).
 *
 * Used by both the client form (react-hook-form + @hookform/resolvers/zod) AND
 * the server action (re-parsing the FormData before touching Supabase). Never
 * trust client validation alone — every server action re-runs the schema.
 *
 * Password policy (per productspec / Prompt 4):
 *   - minimum 8 characters
 *   - at least one uppercase letter
 *   - at least one number
 *
 * Phone numbers are normalised (spaces and dashes stripped) before the regex
 * check so users can paste numbers in any common format.
 */

import { z } from 'zod';
import { ORG_TYPES, TIERS } from '@/types/global';

// ---------------------------------------------------------------------------
// Shared primitives
// ---------------------------------------------------------------------------

/**
 * Password rule per spec: min 8 chars, ≥1 uppercase, ≥1 number.
 * Other rules (lowercase, special chars) are allowed but not required so the
 * UI copy can stay short.
 */
const passwordRule = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long')
  .regex(/[A-Z]/, 'Include at least one uppercase letter')
  .regex(/[0-9]/, 'Include at least one number');

/**
 * UK phone validation. Accepts `+44`, `0044`, or leading `0`, with optional
 * spaces / hyphens / parentheses; normalised to digits-only `+44…` form.
 * The end-state must be 10–11 digits after the country prefix.
 */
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

// ---------------------------------------------------------------------------
// Sign in
// ---------------------------------------------------------------------------

export const signInSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
  password: z.string().min(1, 'Password is required'),
  rememberMe: z.coerce.boolean().optional().default(false),
});
export type SignInInput = z.infer<typeof signInSchema>;

// ---------------------------------------------------------------------------
// Sign up — creates the auth user, organisation, and admin profile in one go.
// ---------------------------------------------------------------------------

export const signUpSchema = z
  .object({
    // Organisation
    organisationName: z
      .string()
      .trim()
      .min(2, 'Agency name must be at least 2 characters')
      .max(120, 'Agency name is too long'),
    organisationType: z.enum(ORG_TYPES, {
      errorMap: () => ({ message: 'Pick the type of care you provide' }),
    }),
    organisationTier: z.enum(TIERS).default('basic'),

    // Admin user
    firstName: z.string().trim().min(1, 'First name is required').max(60),
    lastName: z.string().trim().min(1, 'Last name is required').max(60),
    email: z.string().trim().toLowerCase().email('Enter a valid email'),
    phone: ukPhoneRule,
    password: passwordRule,
    confirmPassword: z.string().min(1, 'Please confirm your password'),

    acceptTerms: z.coerce.boolean().refine((v) => v === true, {
      message: 'You must accept the terms to continue',
    }),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type SignUpInput = z.infer<typeof signUpSchema>;

// ---------------------------------------------------------------------------
// Forgot password — request a reset email.
// ---------------------------------------------------------------------------

export const forgotPasswordSchema = z.object({
  email: z.string().trim().toLowerCase().email('Enter a valid email'),
});
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

// ---------------------------------------------------------------------------
// Reset password — set a new one after clicking the email link.
// ---------------------------------------------------------------------------

export const resetPasswordSchema = z
  .object({
    password: passwordRule,
    confirmPassword: z.string(),
  })
  .refine((d) => d.password === d.confirmPassword, {
    path: ['confirmPassword'],
    message: 'Passwords do not match',
  });
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;
