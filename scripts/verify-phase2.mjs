// End-to-end Phase 2 verification, executed AS THE DEMO USER so every read and
// write goes through RLS exactly as the app does. Mirrors what the server
// actions write, then removes everything it created.
//
//   node scripts/verify-phase2.mjs
//
// Exits non-zero if anything fails, so it can gate a release.

import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadEnv({ path: '.env.local' });

const URL = process.env.NEXT_PUBLIC_SUPABASE_URL;
const ANON = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const admin = createClient(URL, process.env.SUPABASE_SERVICE_ROLE_KEY, {
  auth: { persistSession: false },
});

let pass = 0;
let fail = 0;
const ok = (m) => {
  pass++;
  console.log('  PASS  ' + m);
};
const bad = (m, e) => {
  fail++;
  console.log('  FAIL  ' + m + (e ? ' :: ' + (e.message ?? e) : ''));
};

const anon = createClient(URL, ANON, { auth: { persistSession: false } });
// Demo credentials live in .env.local, never in source — this file is public.
const { data: session, error: signInErr } = await anon.auth.signInWithPassword({
  email: process.env.DEMO_EMAIL ?? 'demo@amplecare.co.uk',
  password: process.env.DEMO_PASSWORD ?? '',
});
if (signInErr) {
  console.log('Cannot sign in:', signInErr.message);
  console.log('(Is DEMO_PASSWORD set in .env.local?)');
  process.exit(1);
}
ok('sign in as demo@amplecare.co.uk');

const sb = createClient(URL, ANON, {
  auth: { persistSession: false },
  global: { headers: { Authorization: 'Bearer ' + session.session.access_token } },
});

const { data: me } = await sb.from('users').select('id, organisation_id, role').single();
const ORG = me.organisation_id;
const created = { client: null, tag: null, contact: null, audits: [] };

try {
  // 1. Create a client — the createClient_ write path.
  const { data: cl, error: e1 } = await sb
    .from('service_users')
    .insert({
      organisation_id: ORG,
      first_name: 'Verify',
      last_name: 'Tester',
      dob: '1950-01-01',
      address: '1 Test Street, Manchester, M1 1AA',
      status: 'active',
      funding_type: 'private',
      preferred_carer_gender: 'no_preference',
      secondary_conditions: [],
    })
    .select('id')
    .single();
  if (e1) bad('create client', e1);
  else {
    created.client = cl.id;
    ok('create client');
  }

  // 2. Tag it — the addClientTag write path.
  const { data: tg, error: e2 } = await sb
    .from('tags')
    .insert({
      organisation_id: ORG,
      entity_type: 'service_user',
      entity_id: created.client,
      tag: 'Verify Tag',
      created_by: me.id,
    })
    .select('id')
    .single();
  if (e2) bad('add tag', e2);
  else {
    created.tag = tg.id;
    ok('add tag');
  }

  // 3. The gap that was closed: status -> on_hold, plus a name correction.
  const { error: e3 } = await sb
    .from('service_users')
    .update({ status: 'on_hold', first_name: 'Verified' })
    .eq('id', created.client)
    .eq('organisation_id', ORG);
  if (e3) bad('edit client to on_hold', e3);
  else {
    const { data: after } = await sb
      .from('service_users')
      .select('status, first_name')
      .eq('id', created.client)
      .single();
    if (after.status === 'on_hold' && after.first_name === 'Verified') {
      ok('edit client to on_hold (status + name persisted)');
    } else {
      bad('edit client to on_hold (got status=' + after.status + ')');
    }
  }

  // 4. Branch reassignment — also previously impossible after intake.
  const { data: branches } = await sb
    .from('branches')
    .select('id')
    .eq('organisation_id', ORG)
    .limit(1);
  const { error: e4 } = await sb
    .from('service_users')
    .update({ branch_id: branches[0].id })
    .eq('id', created.client);
  if (e4) bad('reassign branch', e4);
  else ok('reassign branch');

  // 5. Contact — the addContact write path.
  const { data: ct, error: e5 } = await sb
    .from('service_user_contacts')
    .insert({
      organisation_id: ORG,
      service_user_id: created.client,
      full_name: 'Verify NOK',
      is_nok: true,
      has_portal_access: false,
    })
    .select('id')
    .single();
  if (e5) bad('add contact', e5);
  else {
    created.contact = ct.id;
    ok('add contact');
  }

  // 6a. Audit integrity: `audit_logs` is append-only from the outside. A
  //     signed-in user must NOT be able to insert rows directly, or they could
  //     forge or backdate their own paper trail. Rejection here is a PASS.
  const { error: forgeErr } = await sb.from('audit_logs').insert({
    organisation_id: ORG,
    user_id: me.id,
    action: 'INSERT',
    entity_type: 'service_user',
    entity_id: created.client,
  });
  if (forgeErr) ok('audit_logs rejects direct writes from a signed-in user (append-only)');
  else bad('AUDIT INTEGRITY - a user can forge audit rows');

  // 6b. …but the server actions write them through the admin client, which is
  //     the path `logAudit()` now takes. This is what the app actually does.
  const { data: au, error: e6 } = await admin
    .from('audit_logs')
    .insert([
      { organisation_id: ORG, user_id: me.id, action: 'INSERT', entity_type: 'service_user', entity_id: created.client },
      { organisation_id: ORG, user_id: me.id, action: 'UPDATE', entity_type: 'service_user', entity_id: created.client },
    ])
    .select('id');
  if (e6) bad('server-side audit write (admin client)', e6);
  else {
    created.audits = au.map((a) => a.id);
    ok('server-side audit write (admin client)');
  }

  // 6c. …and the user can READ their own org's audit trail, which is what the
  //     client profile's Audit tab renders.
  const { count: auditCount } = await sb
    .from('audit_logs')
    .select('id', { count: 'exact', head: true })
    .eq('entity_id', created.client);
  if (auditCount >= 2) ok('audit trail readable by the user (' + auditCount + ' rows for this client)');
  else bad('audit trail readable by the user (got ' + auditCount + ')');

  // 7. Tag filter semantics — the case-insensitive fold getClients relies on.
  const { data: tagRows } = await sb
    .from('tags')
    .select('entity_id, tag')
    .eq('organisation_id', ORG)
    .eq('entity_type', 'service_user');
  const key = (t) => t.replace(/\s+/g, ' ').trim().toLowerCase();
  const matched = tagRows.filter((r) => key(r.tag) === key('  verify   TAG ')).map((r) => r.entity_id);
  if (matched.includes(created.client)) {
    ok('tag filter matches case-insensitively and ignores extra whitespace');
  } else {
    bad('tag filter case-insensitive match');
  }

  // 8. Search — the ilike OR-group used by getClients.
  const { data: found } = await sb
    .from('service_users')
    .select('id')
    .eq('organisation_id', ORG)
    .or('first_name.ilike.%verif%,last_name.ilike.%verif%,address.ilike.%verif%');
  if (found.some((r) => r.id === created.client)) ok('search finds the client by partial name');
  else bad('search by partial name');

  // 9. RLS — another organisation's client must be neither readable nor writable.
  const { data: foreign } = await admin
    .from('service_users')
    .select('id')
    .neq('organisation_id', ORG)
    .limit(1);
  if (foreign && foreign.length) {
    const { data: leak } = await sb
      .from('service_users')
      .select('id')
      .eq('id', foreign[0].id)
      .maybeSingle();
    if (leak === null) ok('RLS blocks reading another organisation clients');
    else bad('RLS LEAK - foreign client readable');

    await sb.from('service_users').update({ first_name: 'HACKED' }).eq('id', foreign[0].id);
    const { data: check } = await admin
      .from('service_users')
      .select('first_name')
      .eq('id', foreign[0].id)
      .single();
    if (check.first_name !== 'HACKED') ok('RLS blocks writing to another organisation clients');
    else bad('RLS LEAK - foreign client writable');
  }

  // 10. Storage — the bucket both the wizard and the edit form upload to.
  // The bucket is restricted to image/jpeg|png|webp, so upload a real 1x1 PNG
  // rather than a text blob — an octet-stream rejection would be this test
  // being wrong, not the app.
  const onePixelPng = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==',
    'base64',
  );
  const avatarPath = ORG + '/verify-' + Date.now() + '.png';
  const { error: upErr } = await sb.storage
    .from('avatars')
    .upload(avatarPath, onePixelPng, { upsert: true, contentType: 'image/png' });
  if (upErr) bad('upload to avatars bucket', upErr);
  else {
    ok('upload to avatars bucket');
    await admin.storage.from('avatars').remove([avatarPath]);
  }
} finally {
  // Leave the demo agency exactly as we found it.
  if (created.audits.length) await admin.from('audit_logs').delete().in('id', created.audits);
  if (created.contact) await admin.from('service_user_contacts').delete().eq('id', created.contact);
  if (created.tag) await admin.from('tags').delete().eq('id', created.tag);
  if (created.client) {
    await admin.from('audit_logs').delete().eq('entity_id', created.client);
    await admin.from('service_users').delete().eq('id', created.client);
  }
  console.log('  ----  test data removed');
}

console.log('\n' + pass + ' passed, ' + fail + ' failed');
process.exit(fail ? 1 : 0);
