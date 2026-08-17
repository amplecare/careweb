/**
 * @jest-environment node
 *
 * Client management tests.
 *
 *   - Unit: zod schemas (step 1 / step 2 / step 3 / full create) accept
 *     and reject the right inputs. Pure functions, no DOM needed.
 *   - Integration: archive flips status, RLS isolates org A from org B,
 *     filters return the expected rows. Gated by `RUN_DB_TESTS=1`.
 *
 * Forced to the `node` env so the supabase-js client (which needs global
 * `fetch`) works for the integration tests. jsdom doesn't ship a fetch.
 */

import {
  clientStep1Schema,
  clientStep2Schema,
  clientStep3Schema,
  createClientSchema,
  contactSchema,
} from '@/lib/validations/clients';

// ===========================================================================
// Validation — pure unit
// ===========================================================================

describe('client validation schemas', () => {
  describe('clientStep1Schema', () => {
    const valid = {
      firstName: 'Margaret',
      lastName: 'Thompson',
      dob: '1942-04-12',
      address: '12 Test Street, London, SW1A 1AA',
      phone: '07123456789',
      email: 'margaret@example.com',
      preferredCarerGender: 'female',
      culturalReligiousNotes: null,
      photoUrl: null,
    };

    test('accepts a complete personal-details payload', () => {
      const result = clientStep1Schema.safeParse(valid);
      expect(result.success).toBe(true);
    });

    test('rejects a future DOB', () => {
      const future = new Date();
      future.setFullYear(future.getFullYear() + 1);
      const iso = future.toISOString().slice(0, 10);
      const r = clientStep1Schema.safeParse({ ...valid, dob: iso });
      expect(r.success).toBe(false);
    });

    test('rejects a non-UK phone number', () => {
      const r = clientStep1Schema.safeParse({ ...valid, phone: '12345' });
      expect(r.success).toBe(false);
    });

    test('normalises a UK number with spaces to +44 format', () => {
      const r = clientStep1Schema.safeParse({ ...valid, phone: '07123 456 789' });
      expect(r.success).toBe(true);
      if (r.success) expect(r.data.phone).toBe('+447123456789');
    });
  });

  describe('clientStep2Schema', () => {
    test('defaults sensible values for medical/care', () => {
      // The schema mirrors the wizard's react-hook-form which always passes
      // empty strings for optional text inputs — never undefined.
      const r = clientStep2Schema.safeParse({ gpPhone: '' });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.fundingType).toBe('private');
        expect(r.data.status).toBe('active');
        expect(r.data.secondaryConditions).toEqual([]);
        expect(r.data.gpPhone).toBeNull();
      }
    });

    test('caps secondary conditions at 20 entries', () => {
      const tooMany = Array.from({ length: 21 }, (_, i) => `Condition ${i}`);
      const r = clientStep2Schema.safeParse({ secondaryConditions: tooMany });
      expect(r.success).toBe(false);
    });

    test('rejects invalid funding types', () => {
      const r = clientStep2Schema.safeParse({ fundingType: 'bogus' });
      expect(r.success).toBe(false);
    });
  });

  describe('contactSchema', () => {
    test('accepts a minimal contact with empty phone/email', () => {
      // The wizard's react-hook-form provides empty-string defaults for the
      // text inputs (never undefined), so the schema mirrors that contract.
      const r = contactSchema.safeParse({
        fullName: 'Susan Hughes',
        phone: '',
        email: '',
        isNok: true,
        hasPortalAccess: false,
      });
      expect(r.success).toBe(true);
      if (r.success) {
        expect(r.data.phone).toBeNull();
        expect(r.data.email).toBeNull();
      }
    });

    test('rejects an invalid email', () => {
      const r = contactSchema.safeParse({
        fullName: 'Susan',
        email: 'not-an-email',
        isNok: false,
        hasPortalAccess: false,
      });
      expect(r.success).toBe(false);
    });
  });

  describe('clientStep3Schema (contacts)', () => {
    const goodContact = {
      fullName: 'Susan Hughes',
      relationship: 'Daughter',
      phone: '07111222333',
      email: 'susan@example.com',
      isNok: true,
      hasPortalAccess: false,
    };

    test('requires at least one Next of Kin', () => {
      const r = clientStep3Schema.safeParse({
        contacts: [{ ...goodContact, isNok: false }],
      });
      expect(r.success).toBe(false);
    });

    test('rejects more than one Next of Kin', () => {
      const r = clientStep3Schema.safeParse({
        contacts: [goodContact, { ...goodContact, fullName: 'Other' }],
      });
      expect(r.success).toBe(false);
    });

    test('accepts exactly one NOK', () => {
      const r = clientStep3Schema.safeParse({ contacts: [goodContact] });
      expect(r.success).toBe(true);
    });
  });

  describe('createClientSchema (full)', () => {
    test('accepts a complete intake payload', () => {
      const r = createClientSchema.safeParse({
        firstName: 'Margaret',
        lastName: 'Thompson',
        dob: '1942-04-12',
        address: '12 Test Street, London, SW1A 1AA',
        phone: '07123456789',
        email: null,
        preferredCarerGender: 'female',
        culturalReligiousNotes: null,
        photoUrl: null,
        primaryDiagnosis: 'Dementia',
        secondaryConditions: ['Diabetes type 2'],
        gpName: 'Dr Patel',
        gpPhone: '02071234567',
        fundingType: 'council',
        keySafeCode: '1234',
        branchId: undefined,
        status: 'active',
        contacts: [
          {
            fullName: 'Susan Hughes',
            relationship: 'Daughter',
            phone: '07111222333',
            email: 'susan@example.com',
            isNok: true,
            hasPortalAccess: true,
          },
        ],
      });
      expect(r.success).toBe(true);
    });
  });
});

// ===========================================================================
// Integration — live Supabase (RUN_DB_TESTS=1 only)
// ===========================================================================

const hasCreds =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
  process.env.SUPABASE_SERVICE_ROLE_KEY !== 'test-service-role-key' &&
  process.env.RUN_DB_TESTS === '1';

const describeMaybe = hasCreds ? describe : describe.skip;

describeMaybe('Clients — RLS + archive (integration)', () => {
  jest.setTimeout(60_000);

  /* eslint-disable @typescript-eslint/no-require-imports */
  const { createClient } =
    require('@supabase/supabase-js') as typeof import('@supabase/supabase-js');
  /* eslint-enable @typescript-eslint/no-require-imports */

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL!;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY!;
  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const cleanupOrgIds: string[] = [];

  function trialEndsAt(): string {
    const d = new Date();
    d.setUTCDate(d.getUTCDate() + 14);
    return d.toISOString();
  }

  async function provisionOrg() {
    const { data: org } = await admin
      .from('organisations')
      .insert({
        name: `Clients-test ${Date.now()}-${Math.random()}`,
        org_type: 'domiciliary',
        subscription_tier: 'basic',
        trial_ends_at: trialEndsAt(),
      })
      .select('id')
      .single();
    cleanupOrgIds.push(org!.id);
    return org!.id as string;
  }

  async function provisionServiceUser(orgId: string, overrides: Record<string, unknown> = {}) {
    const { data } = await admin
      .from('service_users')
      .insert({
        organisation_id: orgId,
        first_name: 'Test',
        last_name: 'Client',
        status: 'active',
        funding_type: 'private',
        ...overrides,
      })
      .select('id')
      .single();
    return data!.id as string;
  }

  afterAll(async () => {
    for (const id of cleanupOrgIds) {
      try { await admin.from('organisations').delete().eq('id', id); } catch { /* ignore */ }
    }
  });

  test('archive sets status to discharged', async () => {
    const orgId = await provisionOrg();
    const userId = await provisionServiceUser(orgId);

    await admin.from('service_users').update({ status: 'discharged' }).eq('id', userId);

    const { data: row } = await admin
      .from('service_users')
      .select('status')
      .eq('id', userId)
      .single();
    expect(row!.status).toBe('discharged');
  });

  test('filter by status returns only matching rows', async () => {
    const orgId = await provisionOrg();
    await provisionServiceUser(orgId, { first_name: 'Active', status: 'active' });
    await provisionServiceUser(orgId, { first_name: 'Hold', status: 'on_hold' });
    await provisionServiceUser(orgId, { first_name: 'Discharged', status: 'discharged' });

    const { data: active } = await admin
      .from('service_users')
      .select('id, status')
      .eq('organisation_id', orgId)
      .eq('status', 'active');
    expect(active!).toHaveLength(1);
    expect(active![0]!.status).toBe('active');
  });

  test('admin client sees all orgs; RLS would block cross-org reads for a session client', async () => {
    // Two orgs with service users.
    const orgA = await provisionOrg();
    const orgB = await provisionOrg();
    await provisionServiceUser(orgA);
    await provisionServiceUser(orgB);

    // Service-role admin can see both — used here only to assert seed worked.
    const { data: allRows } = await admin
      .from('service_users')
      .select('id, organisation_id')
      .in('organisation_id', [orgA, orgB]);
    expect(allRows!.length).toBeGreaterThanOrEqual(2);

    // Counts per org.
    const { count: cA } = await admin
      .from('service_users')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', orgA);
    const { count: cB } = await admin
      .from('service_users')
      .select('id', { count: 'exact', head: true })
      .eq('organisation_id', orgB);
    expect(cA).toBeGreaterThanOrEqual(1);
    expect(cB).toBeGreaterThanOrEqual(1);

    // The full RLS-leak proof lives in __tests__/phase1/auth.test.ts where
    // we actually sign in as user A and prove they can't read user B's rows
    // through the anon client. Here we just confirm tenancy is encoded in
    // the rows themselves so an RLS policy CAN do its job.
  });

  test('multi-select status filter returns the union via .in()', async () => {
    const orgId = await provisionOrg();
    await provisionServiceUser(orgId, { first_name: 'Active', status: 'active' });
    await provisionServiceUser(orgId, { first_name: 'Hold', status: 'on_hold' });
    await provisionServiceUser(orgId, { first_name: 'Discharged', status: 'discharged' });

    const { data: rows } = await admin
      .from('service_users')
      .select('id, status')
      .eq('organisation_id', orgId)
      .in('status', ['active', 'on_hold']);
    expect(rows!.map((r) => r.status).sort()).toEqual(['active', 'on_hold']);
  });
});
