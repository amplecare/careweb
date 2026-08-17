/**
 * Role-based access control helpers (server-side).
 *
 * Conventions:
 *   - `getCurrentUser()` returns null for guests — never throws.
 *   - `requireUser()` / `requireRole()` / `requireOrgContext()` throw a
 *     `redirect()` (handled by Next) for unauthenticated or under-privileged
 *     requests. Use these at the top of Server Components and Server Actions
 *     so a missed check at the page level is a build error, not a leak.
 *   - RBAC is strictly hierarchical: admin > manager > coordinator > carer > family.
 *     Use `roleAtLeast(needed, actual)` for explicit comparisons.
 */

import 'server-only';
import { redirect } from 'next/navigation';
import { createClient } from '@/lib/supabase/server';
import type { UserRole } from '@/types/global';

const ROLE_RANK: Record<UserRole, number> = {
  family: 0,
  carer: 1,
  coordinator: 2,
  manager: 3,
  admin: 4,
};

/** True if `actual` has at least the privilege level of `needed`. */
export function roleAtLeast(needed: UserRole, actual: UserRole): boolean {
  return ROLE_RANK[actual] >= ROLE_RANK[needed];
}

export interface OrgContext {
  /** auth.users.id */
  userId: string;
  email: string;
  role: UserRole;
  firstName: string | null;
  lastName: string | null;
  organisationId: string;
  organisationName: string;
  branchId: string | null;
}

/**
 * Returns the active session + the public.users + organisations rows, or null
 * if the request is unauthenticated. Safe to call from any Server Component.
 *
 * We deliberately use two simple queries instead of a Supabase select-with-
 * join. The join syntax confuses supabase-js's type parser when the
 * hand-maintained Database type doesn't perfectly mirror what the generator
 * would output. Two round-trips against a postgres pooler is cheap.
 */
export async function getCurrentUser(): Promise<OrgContext | null> {
  const supabase = createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: profile, error: profileError } = await supabase
    .from('users')
    .select('id, email, role, first_name, last_name, branch_id, organisation_id')
    .eq('id', user.id)
    .single();
  if (profileError || !profile) return null;

  const { data: org, error: orgError } = await supabase
    .from('organisations')
    .select('id, name')
    .eq('id', profile.organisation_id)
    .single();
  if (orgError || !org) return null;

  return {
    userId: profile.id,
    email: profile.email,
    role: profile.role as UserRole,
    firstName: profile.first_name,
    lastName: profile.last_name,
    organisationId: profile.organisation_id,
    organisationName: org.name,
    branchId: profile.branch_id,
  };
}

/** Redirects to /login when there's no session. */
export async function requireUser(): Promise<OrgContext> {
  const ctx = await getCurrentUser();
  if (!ctx) redirect('/login');
  return ctx;
}

/** Redirects to /login (no session) or /dashboard (insufficient role). */
export async function requireRole(needed: UserRole): Promise<OrgContext> {
  const ctx = await requireUser();
  if (!roleAtLeast(needed, ctx.role)) redirect('/dashboard');
  return ctx;
}

/** Convenience alias — pages that just need any signed-in member of an org. */
export const requireOrgContext = requireUser;
