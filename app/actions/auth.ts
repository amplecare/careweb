'use server';

/**
 * Canonical auth Server Actions (Prompt 4).
 *
 * Every action:
 *   1. Re-parses the input through Zod (NEVER trust client validation alone).
 *   2. Uses the cookie-bound server Supabase client so the session refresh
 *      flow in middleware stays consistent.
 *   3. Returns `{ ok: true } | { ok: false, error, code, fieldErrors }` on
 *      validation/auth failures; success paths `redirect()` and never return.
 *
 * Sign-up is the tricky one: we provision auth.users → public.organisations
 * → public.users → public.branches (main branch). The connect_agency_profile
 * row is auto-created by the `trg_auto_create_connect_profile` trigger
 * inside the same INSERT, so no manual step here. Steps 2-4 use the SERVICE
 * ROLE client because RLS would otherwise block the cross-tenant INSERTs
 * (the user has no org yet, so `get_user_organisation_id()` is null).
 */

import 'server-only';
import { redirect } from 'next/navigation';
import { revalidatePath } from 'next/cache';
import type { ZodError } from 'zod';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { publicEnv } from '@/lib/env';
import {
  signInSchema,
  signUpSchema,
  forgotPasswordSchema,
  resetPasswordSchema,
} from '@/lib/validations/auth';
import type { AuthActionResult } from '@/types/auth';

// ===========================================================================
// Helpers
// ===========================================================================

function fieldErrorsFromZod(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

/**
 * Map a Supabase Auth error to a copy-safe message + retained code. We never
 * surface raw Supabase strings to end users — they leak internal naming and
 * can be confusing (e.g. "Invalid login credentials" vs "Email not confirmed"
 * both come back as 400).
 */
function friendlyAuthError(err: { message?: string; code?: string; status?: number }): {
  message: string;
  code?: string;
} {
  const code = err.code;
  const msg = (err.message ?? '').toLowerCase();

  if (code === 'invalid_credentials' || msg.includes('invalid login credentials')) {
    return { code, message: 'Email or password is incorrect.' };
  }
  if (code === 'email_not_confirmed' || msg.includes('email not confirmed')) {
    return {
      code,
      message: 'Please confirm your email before signing in. Check your inbox for the link.',
    };
  }
  if (code === 'user_not_found' || msg.includes('user not found')) {
    return { code, message: 'No account found with that email.' };
  }
  if (
    code === 'over_email_send_rate_limit' ||
    code === 'over_request_rate_limit' ||
    msg.includes('too many') ||
    err.status === 429
  ) {
    return { code, message: 'Too many attempts. Please wait a few minutes and try again.' };
  }
  if (code === 'weak_password' || msg.includes('weak password')) {
    return {
      code,
      message: 'Choose a stronger password — at least 8 characters with an uppercase and a number.',
    };
  }
  if (
    code === 'user_already_exists' ||
    msg.includes('already registered') ||
    msg.includes('already exists')
  ) {
    return {
      code,
      message: 'An account with this email already exists. Try signing in instead.',
    };
  }
  if (code === 'same_password' || msg.includes('new password should be different')) {
    return { code, message: 'New password must be different from your current one.' };
  }
  // Default — friendly fallback.
  return {
    code,
    message: 'Something went wrong. Please try again, and contact support if it persists.',
  };
}

/**
 * Trial expiry — 14 days from signup. Phase 10 makes this configurable per
 * plan; for Phase 1 every new agency just gets the standard window.
 */
function defaultTrialEndsAt(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  return d.toISOString();
}

/**
 * Accept only known post-login in-app routes to avoid redirecting users to
 * stale or non-existent paths like `/admin`.
 */
function isAllowedPostLoginRedirect(path: string): boolean {
  return (
    path === '/dashboard' ||
    path.startsWith('/dashboard/') ||
    path === '/onboarding' ||
    path.startsWith('/onboarding/')
  );
}

// ===========================================================================
// signIn
// ===========================================================================

export async function signIn(formData: FormData): Promise<AuthActionResult> {
  const parsed = signInSchema.safeParse({
    email: formData.get('email'),
    password: formData.get('password'),
    rememberMe: formData.get('rememberMe'),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const supabase = createClient();
  const { data, error } = await supabase.auth.signInWithPassword({
    email: parsed.data.email,
    password: parsed.data.password,
  });
  if (error || !data.user) {
    const friendly = friendlyAuthError(error ?? {});
    return { ok: false, error: friendly.message, code: friendly.code };
  }

  // Pick the landing target — /onboarding if the org hasn't filled in basic
  // details yet, /dashboard otherwise. Optional `redirect` from FormData wins
  // (the middleware uses it to bounce users back to where they were going).
  const explicitRedirect = (formData.get('redirect') as string | null)?.toString();
  const target =
    explicitRedirect &&
    explicitRedirect.startsWith('/') &&
    !explicitRedirect.startsWith('//') &&
    isAllowedPostLoginRedirect(explicitRedirect)
      ? explicitRedirect
      : (await isOnboardingComplete(data.user.id))
        ? '/dashboard'
        : '/onboarding';

  revalidatePath('/', 'layout');
  redirect(target);
}

/**
 * Returns true if the org has finished the post-signup onboarding wizard.
 * The wizard's last step stamps `organisations.onboarding_completed_at`; until
 * then we route fresh admins to /onboarding instead of /dashboard.
 */
async function isOnboardingComplete(authUserId: string): Promise<boolean> {
  const admin = createAdminClient();
  const { data: profile } = await admin
    .from('users')
    .select('organisation_id')
    .eq('id', authUserId)
    .single();
  if (!profile) return false;
  const { data: org } = await admin
    .from('organisations')
    .select('onboarding_completed_at')
    .eq('id', profile.organisation_id)
    .single();
  return !!org && !!org.onboarding_completed_at;
}

// ===========================================================================
// signUp — creates auth user + organisation + admin profile + main branch.
// ===========================================================================

export async function signUp(formData: FormData): Promise<AuthActionResult> {
  const parsed = signUpSchema.safeParse({
    organisationName: formData.get('organisationName'),
    organisationType: formData.get('organisationType'),
    organisationTier: formData.get('organisationTier') ?? 'basic',
    firstName: formData.get('firstName'),
    lastName: formData.get('lastName'),
    email: formData.get('email'),
    phone: formData.get('phone'),
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
    acceptTerms: formData.get('acceptTerms'),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  const supabase = createClient();
  const admin = createAdminClient();

  // 1) Create the auth user. signUp returns the user even when email
  // confirmation is required, which is what we need to wire up the org row.
  const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
    email: input.email,
    password: input.password,
    options: {
      emailRedirectTo: `${publicEnv.NEXT_PUBLIC_APP_URL}/auth/callback`,
      data: {
        first_name: input.firstName,
        last_name: input.lastName,
        phone: input.phone,
      },
    },
  });
  if (signUpError || !signUpData.user) {
    const friendly = friendlyAuthError(signUpError ?? {});
    return { ok: false, error: friendly.message, code: friendly.code };
  }
  const authUserId = signUpData.user.id;

  // 2-5) Provision the org graph. On any failure we hard-delete the auth user
  // so the next attempt doesn't collide on "email already registered".
  try {
    // 2) organisations row — triggers `trg_auto_create_connect_profile`
    //    which auto-creates the connect_agency_profile row in the same txn.
    const { data: org, error: orgError } = await admin
      .from('organisations')
      .insert({
        name: input.organisationName,
        org_type: input.organisationType,
        subscription_tier: input.organisationTier,
        email: input.email,
        phone: input.phone,
        trial_ends_at: defaultTrialEndsAt(),
      })
      .select('id')
      .single();
    if (orgError || !org) {
      throw new Error(orgError?.message ?? 'Failed to create organisation');
    }

    // 3) main branch — every agency starts with one. Onboarding lets the user
    //    rename it / set the address. is_main_branch=true is what every other
    //    feature in Phase 4 onward uses to find the default branch.
    const { data: branch, error: branchError } = await admin
      .from('branches')
      .insert({
        organisation_id: org.id,
        name: 'Main branch',
        is_main_branch: true,
      })
      .select('id')
      .single();
    if (branchError || !branch) {
      throw new Error(branchError?.message ?? 'Failed to create main branch');
    }

    // 4) public.users — the submitter as the org's first admin, attached to
    //    the main branch.
    const { error: userError } = await admin.from('users').insert({
      id: authUserId,
      organisation_id: org.id,
      branch_id: branch.id,
      email: input.email,
      first_name: input.firstName,
      last_name: input.lastName,
      role: 'admin',
      phone: input.phone,
      is_active: true,
      is_archive: false,
    });
    if (userError) throw new Error(userError.message);

    // 5) Stamp the registered_manager FK on the org now that the user exists.
    await admin
      .from('organisations')
      .update({ registered_manager: authUserId })
      .eq('id', org.id);
  } catch (err) {
    await admin.auth.admin.deleteUser(authUserId).catch(() => {});
    return {
      ok: false,
      error: err instanceof Error ? err.message : 'Sign up failed',
    };
  }

  revalidatePath('/', 'layout');
  redirect('/onboarding');
}

// ===========================================================================
// signOut
// ===========================================================================

export async function signOut(): Promise<void> {
  const supabase = createClient();
  await supabase.auth.signOut();
  revalidatePath('/', 'layout');
  redirect('/login');
}

// ===========================================================================
// resetPassword — sends the reset email.
// ===========================================================================

export async function resetPassword(formData: FormData): Promise<AuthActionResult> {
  const parsed = forgotPasswordSchema.safeParse({ email: formData.get('email') });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.resetPasswordForEmail(parsed.data.email, {
    redirectTo: `${publicEnv.NEXT_PUBLIC_APP_URL}/reset-password`,
  });

  // Always return ok — we don't want to reveal which emails are registered.
  // Log the error server-side so we can spot delivery issues without leaking
  // user-existence info to the client.
  if (error) {
    console.error('[auth.resetPassword] resetPasswordForEmail failed', error);
  }
  return { ok: true };
}

// ===========================================================================
// updatePassword — used by /reset-password after clicking the email link.
// ===========================================================================

export async function updatePassword(formData: FormData): Promise<AuthActionResult> {
  const parsed = resetPasswordSchema.safeParse({
    password: formData.get('password'),
    confirmPassword: formData.get('confirmPassword'),
  });
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }

  const supabase = createClient();
  const { error } = await supabase.auth.updateUser({ password: parsed.data.password });
  if (error) {
    const friendly = friendlyAuthError(error);
    return { ok: false, error: friendly.message, code: friendly.code };
  }

  revalidatePath('/', 'layout');
  redirect('/login?reset=success');
}
