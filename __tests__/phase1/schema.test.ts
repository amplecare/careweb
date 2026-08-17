/**
 * @jest-environment node
 *
 * Schema integration tests — verify the live DB matches what migrations 1-6
 * are supposed to have produced. Gated behind `RUN_DB_TESTS=1`.
 *
 * Uses `pg` directly (not Supabase JS) so we can query pg_catalog tables
 * that aren't exposed over Supabase's REST API.
 */

import pg from 'pg';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: '.env.local' });

const hasCreds =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.DB_PASSWORD &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
  process.env.SUPABASE_SERVICE_ROLE_KEY !== 'test-service-role-key';

const describeMaybe = hasCreds ? describe : describe.skip;

// Tables that MUST exist in `public` schema. Trimmed list — adding the
// full 70+ table list here makes the test impractical when migrations
// evolve; we instead assert a representative core set plus a count.
const CORE_TABLES = [
  'organisations',
  'branches',
  'users',
  'service_users',
  'visits',
  'visit_notes',
  'care_plans',
  'medications',
  'medication_administrations',
  'incidents',
  'carers',
  'dbs_checks',
  'training_records',
  'supervisions',
  'invoices',
  'connect_agency_profiles',
  'audit_logs',
];

// Tables that hold tenant data and MUST have an organisation_id column for
// RLS scoping. Children of children (e.g. visit_notes) can be either fully
// denormalised (own org_id) or rely on a join — our convention is "every
// child carries its own org_id" so they should all be here.
const TENANT_SCOPED_TABLES = [
  'branches',
  'users',
  'service_users',
  'visits',
  'visit_notes',
  'care_plans',
  'incidents',
  'carers',
  'medications',
  'medication_administrations',
  'invoices',
  'audit_logs',
];

const EXPECTED_ENUMS: Record<string, string[]> = {
  subscription_tier: ['basic', 'business', 'enterprise'],
  org_type: ['domiciliary', 'supported_living', 'both'],
  user_role: ['admin', 'manager', 'coordinator', 'carer', 'family'],
};

describeMaybe('Phase 1 schema (integration)', () => {
  jest.setTimeout(60_000);

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const projectRef = new URL(url).hostname.split('.')[0];

  let client: pg.Client;

  beforeAll(async () => {
    client = new pg.Client({
      host: 'aws-0-eu-west-1.pooler.supabase.com',
      port: 5432,
      user: `postgres.${projectRef}`,
      database: 'postgres',
      password: process.env.DB_PASSWORD,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 10_000,
    });
    await client.connect();
  });

  afterAll(async () => {
    await client.end();
  });

  test('every core table exists in the public schema', async () => {
    const { rows } = await client.query<{ tablename: string }>(
      `SELECT tablename FROM pg_tables WHERE schemaname = 'public' AND tablename = ANY($1::text[])`,
      [CORE_TABLES],
    );
    const found = new Set(rows.map((r) => r.tablename));
    const missing = CORE_TABLES.filter((t) => !found.has(t));
    expect(missing).toEqual([]);
  });

  test('there are at least 50 tables in public (Phase 1 ship gate)', async () => {
    const { rows } = await client.query<{ count: string }>(
      `SELECT count(*)::text FROM pg_tables WHERE schemaname = 'public'`,
    );
    expect(Number(rows[0]!.count)).toBeGreaterThanOrEqual(50);
  });

  test('RLS is enabled on every public table', async () => {
    const { rows } = await client.query<{ tablename: string }>(`
      SELECT t.tablename
      FROM pg_tables t
      WHERE t.schemaname = 'public'
        AND NOT EXISTS (
          SELECT 1 FROM pg_class c
          JOIN pg_namespace n ON c.relnamespace = n.oid
          WHERE n.nspname = 'public'
            AND c.relname = t.tablename
            AND c.relrowsecurity = true
        )
    `);
    expect(rows.map((r) => r.tablename)).toEqual([]);
  });

  test('organisation_id column exists on every tenant-scoped table', async () => {
    const { rows } = await client.query<{ table_name: string }>(
      `SELECT table_name FROM information_schema.columns
       WHERE table_schema = 'public'
         AND table_name = ANY($1::text[])
         AND column_name = 'organisation_id'`,
      [TENANT_SCOPED_TABLES],
    );
    const found = new Set(rows.map((r) => r.table_name));
    const missing = TENANT_SCOPED_TABLES.filter((t) => !found.has(t));
    expect(missing).toEqual([]);
  });

  test('every expected enum exists with the correct values', async () => {
    for (const [enumName, expectedValues] of Object.entries(EXPECTED_ENUMS)) {
      const { rows } = await client.query<{ enumlabel: string }>(
        `SELECT enumlabel FROM pg_enum e
         JOIN pg_type t ON e.enumtypid = t.oid
         WHERE t.typname = $1
         ORDER BY e.enumsortorder`,
        [enumName],
      );
      const actual = rows.map((r) => r.enumlabel);
      expect(actual).toEqual(expectedValues);
    }
  });

  test('storage buckets defined in migration 5 exist', async () => {
    const expected = [
      'client-documents',
      'staff-documents',
      'visit-attachments',
      'audio-recordings',
      'exports',
      'avatars',
      'policy-documents',
    ];
    const { rows } = await client.query<{ id: string; public: boolean }>(
      `SELECT id, public FROM storage.buckets WHERE id = ANY($1::text[]) ORDER BY id`,
      [expected],
    );
    const ids = rows.map((r) => r.id).sort();
    expect(ids).toEqual([...expected].sort());

    const avatarsRow = rows.find((r) => r.id === 'avatars');
    expect(avatarsRow?.public).toBe(true);
  });

  test('get_storage_path helper exists and returns the canonical path', async () => {
    const { rows } = await client.query<{ path: string }>(
      `SELECT public.get_storage_path(
         'client-documents',
         '00000000-0000-0000-0000-000000000001'::uuid,
         '00000000-0000-0000-0000-000000000002'::uuid,
         'consent.pdf'
       ) AS path`,
    );
    expect(rows[0]!.path).toBe(
      '00000000-0000-0000-0000-000000000001/00000000-0000-0000-0000-000000000002/consent.pdf',
    );
  });

  test('connect_agency_profile auto-creates when an organisation is inserted', async () => {
    const stamp = Date.now();
    const { rows: orgRows } = await client.query<{ id: string }>(
      `INSERT INTO organisations (name, org_type, subscription_tier, trial_ends_at)
       VALUES ($1, 'domiciliary', 'basic', now() + interval '14 days')
       RETURNING id`,
      [`Schema test ${stamp}`],
    );
    const orgId = orgRows[0]!.id;

    try {
      const { rows: profileRows } = await client.query<{ listed: boolean }>(
        `SELECT listed FROM connect_agency_profiles WHERE organisation_id = $1`,
        [orgId],
      );
      expect(profileRows).toHaveLength(1);
      expect(profileRows[0]!.listed).toBe(true);
    } finally {
      try { await client.query(`DELETE FROM connect_agency_profiles WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM organisations WHERE id = $1`, [orgId]); } catch {}
    }
  });

  test('audit trigger fires on visits INSERT', async () => {
    const stamp = Date.now();

    // Build a self-contained mini-tenant so the test can clean itself up.
    const { rows: orgRows } = await client.query<{ id: string }>(
      `INSERT INTO organisations (name, org_type, subscription_tier, trial_ends_at)
       VALUES ($1, 'domiciliary', 'basic', now() + interval '14 days')
       RETURNING id`,
      [`Audit test ${stamp}`],
    );
    const orgId = orgRows[0]!.id;

    try {
      const { rows: suRows } = await client.query<{ id: string }>(
        `INSERT INTO service_users (organisation_id, first_name, last_name, status)
         VALUES ($1, 'Audit', 'Test', 'active')
         RETURNING id`,
        [orgId],
      );
      const serviceUserId = suRows[0]!.id;

      const { rows: beforeRows } = await client.query<{ count: string }>(
        `SELECT count(*)::text FROM audit_logs WHERE organisation_id = $1`,
        [orgId],
      );
      const before = Number(beforeRows[0]!.count);

      await client.query(
        `INSERT INTO visits (
           organisation_id, service_user_id, scheduled_start, scheduled_end, status, visit_type
         ) VALUES ($1, $2, now(), now() + interval '1 hour', 'scheduled', 'personal_care')`,
        [orgId, serviceUserId],
      );

      const { rows: afterRows } = await client.query<{ count: string }>(
        `SELECT count(*)::text FROM audit_logs WHERE organisation_id = $1`,
        [orgId],
      );
      const after = Number(afterRows[0]!.count);

      expect(after).toBeGreaterThan(before);
    } finally {
      // Tear down in dependency order. The audit trigger fires on visits
      // DELETE and writes a new audit_logs row referencing the org — so we
      // wipe audit_logs first, then visits, service_users, branches, and
      // finally the org. Each step is wrapped so a stray row doesn't mask
      // the real test outcome.
      try { await client.query(`DELETE FROM audit_logs WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM visits WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM audit_logs WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM service_users WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM branches WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM connect_agency_profiles WHERE organisation_id = $1`, [orgId]); } catch {}
      try { await client.query(`DELETE FROM organisations WHERE id = $1`, [orgId]); } catch {}
    }
  });
});
