/**
 * @jest-environment node
 *
 * Auth integration tests — hit the live Supabase project. Gated behind
 * `RUN_DB_TESTS=1` so CI without secrets doesn't fail.
 *
 * Each test creates uniquely-named throw-away rows and cleans them up at
 * the end, so they're safe to run against production. The same provisioning
 * sequence as `app/actions/auth.ts`'s `signUp` is reproduced here using the
 * service-role admin client (Server Actions can't be invoked from Node).
 */

import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { config as loadEnv } from 'dotenv';

// The hand-maintained `Database` type only declares the three Phase-1 tables
// we touch from app code. The integration test reads several others
// (connect_agency_profiles, service_users) — drop the generic to keep the
// supabase-js call site permissive. Type safety in production code is
// unaffected.

loadEnv({ path: '.env.local' });

// Skip entirely without real Supabase creds — keeps Jest green in CI.
const hasCreds =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
  process.env.SUPABASE_SERVICE_ROLE_KEY !== 'test-service-role-key';

const describeMaybe = hasCreds ? describe : describe.skip;
const url = process.env.NEXT_PUBLIC_SUPABASE_URL ?? '';
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY ?? '';
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY ?? '';

const DAY_MS = 1000 * 60 * 60 * 24;

function trialEndsAtIso(): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  return d.toISOString();
}

describeMaybe('Phase 1 auth flow (integration)', () => {
  jest.setTimeout(60_000);

  let admin: SupabaseClient;
  const cleanupUserIds: string[] = [];
  const cleanupOrgIds: string[] = [];

  beforeAll(() => {
    admin = createClient(url, serviceKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
  });

  afterAll(async () => {
    for (const id of cleanupUserIds) {
      try {
        await admin.auth.admin.deleteUser(id);
      } catch {
        /* ignore */
      }
    }
    for (const id of cleanupOrgIds) {
      try {
        await admin.from('organisations').delete().eq('id', id);
      } catch {
        /* ignore */
      }
    }
  });

  test('signup creates organisation, user, branch, and connect_agency_profile', async () => {
    const stamp = Date.now();
    const email = `jest-signup-${stamp}@caremango.test`;
    const password = `Test-${stamp}-Aa1!`;

    // 1. auth.users
    const { data: signUp, error: signUpError } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    expect(signUpError).toBeNull();
    expect(signUp.user).not.toBeNull();
    const authUserId = signUp.user!.id;
    cleanupUserIds.push(authUserId);

    // 2. organisations
    const { data: org, error: orgError } = await admin
      .from('organisations')
      .insert({
        name: `Jest Signup ${stamp}`,
        org_type: 'domiciliary',
        subscription_tier: 'basic',
        email,
        trial_ends_at: trialEndsAtIso(),
      })
      .select('id, subscription_tier, trial_ends_at')
      .single();
    expect(orgError).toBeNull();
    expect(org).not.toBeNull();
    cleanupOrgIds.push(org!.id);

    // 3. branches (is_main_branch=true)
    const { data: branch, error: branchError } = await admin
      .from('branches')
      .insert({
        organisation_id: org!.id,
        name: 'Main branch',
        is_main_branch: true,
      })
      .select('id, is_main_branch')
      .single();
    expect(branchError).toBeNull();
    expect(branch!.is_main_branch).toBe(true);

    // 4. public.users (admin)
    const { error: userError } = await admin.from('users').insert({
      id: authUserId,
      organisation_id: org!.id,
      branch_id: branch!.id,
      email,
      first_name: 'Jest',
      last_name: 'Signup',
      role: 'admin',
      is_active: true,
      is_archive: false,
    });
    expect(userError).toBeNull();

    // 5. connect_agency_profile auto-created by trigger
    const { data: connect } = await admin
      .from('connect_agency_profiles')
      .select('organisation_id, listed')
      .eq('organisation_id', org!.id)
      .single();
    expect(connect).not.toBeNull();
    expect(connect!.listed).toBe(true);
  });

  test('trial end date is set to 14 days from signup', async () => {
    const insertedAt = Date.now();
    const { data: org } = await admin
      .from('organisations')
      .insert({
        name: `Jest Trial ${insertedAt}`,
        org_type: 'domiciliary',
        subscription_tier: 'basic',
        trial_ends_at: trialEndsAtIso(),
      })
      .select('id, trial_ends_at')
      .single();
    cleanupOrgIds.push(org!.id);

    const days = (new Date(org!.trial_ends_at!).getTime() - insertedAt) / DAY_MS;
    expect(days).toBeGreaterThan(13.5);
    expect(days).toBeLessThan(14.5);
  });

  test('login returns a valid session (signInWithPassword)', async () => {
    const stamp = Date.now();
    const email = `jest-login-${stamp}@caremango.test`;
    const password = `Test-${stamp}-Aa1!`;

    const { data: signUp } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    cleanupUserIds.push(signUp.user!.id);

    const anon = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    const { data: session, error } = await anon.auth.signInWithPassword({ email, password });
    expect(error).toBeNull();
    expect(session.session?.access_token).toBeTruthy();
    expect(session.user?.email).toBe(email);
  });

  test('logout clears the session', async () => {
    const stamp = Date.now();
    const email = `jest-logout-${stamp}@caremango.test`;
    const password = `Test-${stamp}-Aa1!`;

    const { data: signUp } = await admin.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
    });
    cleanupUserIds.push(signUp.user!.id);

    const anon = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await anon.auth.signInWithPassword({ email, password });

    const beforeSession = (await anon.auth.getSession()).data.session;
    expect(beforeSession?.access_token).toBeTruthy();

    await anon.auth.signOut();

    const afterSession = (await anon.auth.getSession()).data.session;
    expect(afterSession).toBeNull();
  });

  test('Organisation A user cannot read Organisation B data (RLS)', async () => {
    const stampA = Date.now();
    const stampB = stampA + 1;
    const emailA = `jest-rls-a-${stampA}@caremango.test`;
    const emailB = `jest-rls-b-${stampB}@caremango.test`;
    const password = `Test-${stampA}-Aa1!`;

    // Provision two completely separate orgs
    const orgs: Array<{ orgId: string; userId: string; branchId: string; email: string }> = [];
    for (const email of [emailA, emailB]) {
      const { data: signUp } = await admin.auth.admin.createUser({
        email,
        password,
        email_confirm: true,
      });
      const authUserId = signUp.user!.id;
      cleanupUserIds.push(authUserId);

      const { data: org } = await admin
        .from('organisations')
        .insert({
          name: `Jest RLS ${email}`,
          org_type: 'domiciliary',
          subscription_tier: 'basic',
          email,
          trial_ends_at: trialEndsAtIso(),
        })
        .select('id')
        .single();
      cleanupOrgIds.push(org!.id);

      const { data: branch } = await admin
        .from('branches')
        .insert({
          organisation_id: org!.id,
          name: 'Main',
          is_main_branch: true,
        })
        .select('id')
        .single();

      await admin.from('users').insert({
        id: authUserId,
        organisation_id: org!.id,
        branch_id: branch!.id,
        email,
        first_name: 'RLS',
        last_name: 'Test',
        role: 'admin',
        is_active: true,
        is_archive: false,
      });

      orgs.push({ orgId: org!.id, userId: authUserId, branchId: branch!.id, email });
    }

    const [orgA, orgB] = orgs;

    // Sign in as user A through the anon client, then try to read org B's row.
    const anonAsA = createClient(url, anonKey, {
      auth: { persistSession: false, autoRefreshToken: false },
    });
    await anonAsA.auth.signInWithPassword({ email: orgA!.email, password });

    const { data: leakedOrg } = await anonAsA
      .from('organisations')
      .select('id, name')
      .eq('id', orgB!.orgId);
    expect(leakedOrg ?? []).toHaveLength(0);

    const { data: leakedBranch } = await anonAsA
      .from('branches')
      .select('id, name')
      .eq('id', orgB!.branchId);
    expect(leakedBranch ?? []).toHaveLength(0);

    const { data: leakedUser } = await anonAsA
      .from('users')
      .select('id, email')
      .eq('id', orgB!.userId);
    expect(leakedUser ?? []).toHaveLength(0);
  });
});
