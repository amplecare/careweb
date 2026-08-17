/**
 * Auth-related TypeScript types.
 *
 * Mirrors the database shape from `supabase/migrations/20240101000001_enums_and_core.sql`
 * for the `users` and `organisations` tables, plus a couple of API-shaped
 * helpers (form-input and error shapes) that travel between the server actions
 * and the client.
 *
 * Keep this file in lockstep with the SQL — when a column is added there, add
 * it here too. The hand-maintained Database type lives in `types/database.ts`
 * and uses the same names; we don't import from it here to avoid a circular
 * dep at the type level.
 */

import type {
  Tier,
  UserRole,
  OrgType,
} from '@/types/global';

// ---------------------------------------------------------------------------
// Public user — mirror of public.users (1:1 with auth.users.id).
// ---------------------------------------------------------------------------

export interface AuthUser {
  id: string;
  organisation_id: string;
  branch_id: string | null;
  email: string;
  first_name: string | null;
  last_name: string | null;
  role: UserRole;
  phone: string | null;
  is_active: boolean;
  is_archive: boolean;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Organisation — mirror of public.organisations.
// ---------------------------------------------------------------------------

export interface Organisation {
  id: string;
  name: string;
  org_type: OrgType;
  phone: string | null;
  email: string | null;
  address: string | null;
  cqc_location_id: string | null;
  registered_manager: string | null;
  subscription_tier: Tier;
  trial_ends_at: string | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Form input shapes — what the client passes to the server actions.
// `confirmPassword` and `acceptTerms` are dropped server-side after the
// schema match; they don't end up on the row.
// ---------------------------------------------------------------------------

export interface SignInFormData {
  email: string;
  password: string;
  rememberMe?: boolean;
}

export interface SignUpFormData {
  organisationName: string;
  organisationType: OrgType;
  organisationTier?: Tier;
  firstName: string;
  lastName: string;
  email: string;
  phone: string;
  password: string;
  confirmPassword: string;
  acceptTerms: boolean;
}

export interface ForgotPasswordFormData {
  email: string;
}

export interface ResetPasswordFormData {
  password: string;
  confirmPassword: string;
}

// ---------------------------------------------------------------------------
// API result envelope.
// Every Server Action returns one of these on failure; on success they
// `redirect()` and the client never sees the success shape (Next throws).
// ---------------------------------------------------------------------------

export interface AuthError {
  /** Human-friendly message safe to render directly. */
  message: string;
  /** Original Supabase code (e.g. 'invalid_credentials'), if we have one. */
  code?: string;
  /** Per-field validation errors keyed by form field name. */
  fieldErrors?: Record<string, string[]>;
}

export type AuthActionResult<T = undefined> =
  | { ok: true; data?: T }
  | { ok: false; error: string; code?: string; fieldErrors?: Record<string, string[]> };
