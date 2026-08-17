'use server';

/**
 * Legacy import path for auth Server Actions. The canonical home is now
 * `@/app/actions/auth` (matches Prompt 4 placement). This shim wraps each
 * action so existing call sites compile without churn.
 *
 * `'use server'` files only allow async-function exports, so we can't use
 * `export { x } from …` — each function is re-wrapped instead.
 *
 * New code should import from `@/app/actions/auth`.
 */

import {
  signIn as _signIn,
  signUp as _signUp,
  signOut as _signOut,
  resetPassword as _resetPassword,
  updatePassword as _updatePassword,
} from '@/app/actions/auth';
import type { AuthActionResult } from '@/types/auth';

export async function signIn(formData: FormData): Promise<AuthActionResult> {
  return _signIn(formData);
}

export async function signUp(formData: FormData): Promise<AuthActionResult> {
  return _signUp(formData);
}

export async function signOut(): Promise<void> {
  return _signOut();
}

export async function resetPassword(formData: FormData): Promise<AuthActionResult> {
  return _resetPassword(formData);
}

export async function updatePassword(formData: FormData): Promise<AuthActionResult> {
  return _updatePassword(formData);
}

/** @deprecated Use `signUp` instead. */
export async function signUpAgency(formData: FormData): Promise<AuthActionResult> {
  return _signUp(formData);
}

/** @deprecated Use `resetPassword` instead. */
export async function requestPasswordReset(formData: FormData): Promise<AuthActionResult> {
  return _resetPassword(formData);
}
