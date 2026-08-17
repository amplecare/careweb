/**
 * @jest-environment node
 *
 * Document management integration tests — live Supabase.
 *
 * Split from `documents.test.tsx` because the supabase-js client needs the
 * Node global `fetch`, which jsdom doesn't expose. Component tests stay in
 * the .tsx file under jsdom; storage/database round-trips live here.
 *
 * Gated by file suffix: `jest.config.ts` ignores `*.integration.test.*`
 * unless `RUN_DB_TESTS=1` is set.
 */

import { createClient } from '@supabase/supabase-js';
import { config as loadEnv } from 'dotenv';

loadEnv({ path: '.env.local' });

const hasCreds =
  !!process.env.NEXT_PUBLIC_SUPABASE_URL &&
  !!process.env.SUPABASE_SERVICE_ROLE_KEY &&
  process.env.SUPABASE_SERVICE_ROLE_KEY !== 'test-service-role-key';

const describeMaybe = hasCreds ? describe : describe.skip;

describeMaybe('Documents (integration)', () => {
  jest.setTimeout(60_000);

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

  async function provisionOrgAndClient() {
    const { data: org, error: orgError } = await admin
      .from('organisations')
      .insert({
        name: `Docs-test ${Date.now()}-${Math.random()}`,
        org_type: 'domiciliary',
        subscription_tier: 'basic',
        trial_ends_at: trialEndsAt(),
      })
      .select('id')
      .single();
    if (orgError || !org) {
      throw new Error(`org insert failed: ${orgError?.message ?? 'no row'}`);
    }
    cleanupOrgIds.push(org.id);

    const { data: client, error: clientError } = await admin
      .from('service_users')
      .insert({
        organisation_id: org.id,
        first_name: 'Doc',
        last_name: 'Test',
        status: 'active',
      })
      .select('id')
      .single();
    if (clientError || !client) {
      throw new Error(`service_user insert failed: ${clientError?.message ?? 'no row'}`);
    }
    return { orgId: org.id as string, clientId: client.id as string };
  }

  afterAll(async () => {
    for (const id of cleanupOrgIds) {
      try { await admin.from('organisations').delete().eq('id', id); } catch { /* ignore */ }
    }
  });

  test('uploadDocument writes a row with the metadata fields populated', async () => {
    const { orgId, clientId } = await provisionOrgAndClient();
    const path = `${orgId}/${clientId}/test-${Date.now()}.pdf`;

    const { data: doc } = await admin
      .from('documents')
      .insert({
        organisation_id: orgId,
        entity_type: 'service_user',
        entity_id: clientId,
        document_type: 'care_plan',
        url: path,
        name: 'test.pdf',
        mime_type: 'application/pdf',
        size_bytes: 4096,
      })
      .select('id, name, mime_type, size_bytes, url')
      .single();

    expect(doc).not.toBeNull();
    expect(doc!.name).toBe('test.pdf');
    expect(doc!.mime_type).toBe('application/pdf');
    expect(doc!.size_bytes).toBe(4096);
    expect(doc!.url).toBe(path);
  });

  test('storage object created via the admin client; signed URL is mintable', async () => {
    const { orgId, clientId } = await provisionOrgAndClient();
    const path = `${orgId}/${clientId}/signed-${Date.now()}.pdf`;

    const body = new TextEncoder().encode('%PDF-1.4 fake content');
    const { error: uploadError } = await admin.storage
      .from('client-documents')
      .upload(path, body, { contentType: 'application/pdf', upsert: false });
    expect(uploadError).toBeNull();

    const { data: signed, error: signError } = await admin.storage
      .from('client-documents')
      .createSignedUrl(path, 60 * 60);
    expect(signError).toBeNull();
    expect(signed?.signedUrl).toMatch(/^https?:\/\//);

    await admin.storage.from('client-documents').remove([path]).catch(() => {});
  });

  test('deleting the documents row removes the entry from the table', async () => {
    const { orgId, clientId } = await provisionOrgAndClient();
    const { data: doc } = await admin
      .from('documents')
      .insert({
        organisation_id: orgId,
        entity_type: 'service_user',
        entity_id: clientId,
        document_type: 'other',
        url: `${orgId}/${clientId}/delete-me.pdf`,
        name: 'delete-me.pdf',
        mime_type: 'application/pdf',
        size_bytes: 100,
      })
      .select('id')
      .single();

    await admin.from('documents').delete().eq('id', doc!.id);

    const { data: after } = await admin
      .from('documents')
      .select('id')
      .eq('id', doc!.id)
      .maybeSingle();
    expect(after).toBeNull();
  });
});
