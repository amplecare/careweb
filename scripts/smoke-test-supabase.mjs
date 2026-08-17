// Smoke test: confirm both Supabase clients can authenticate with the keys in
// .env.local. No DDL, no migrations — just a handshake. Run once to catch a
// typo'd key BEFORE we start running migrations against the live DB.

import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

// Next reads .env.local for local dev — match that here so a single source of
// truth covers both `next dev` and our admin scripts.
loadEnv({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anon = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const service = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !anon || !service) {
  console.error('❌ Missing one of NEXT_PUBLIC_SUPABASE_URL / _ANON_KEY / SERVICE_ROLE_KEY');
  process.exit(1);
}

console.log(`URL: ${url}`);
console.log(`Project ref: ${new URL(url).hostname.split('.')[0]}`);

// --- 1) Anon client handshake ---------------------------------------------
// Calling getSession on a fresh anon client doesn't require any tables to
// exist; it just verifies the URL + anon key reach gotrue and get a 200.
{
  const sb = createClient(url, anon, { auth: { persistSession: false } });
  const { error } = await sb.auth.getSession();
  if (error) {
    console.error(`❌ Anon key rejected: ${error.message}`);
    process.exit(1);
  }
  console.log('✅ Anon key accepted by Supabase Auth');
}

// --- 2) Service role handshake --------------------------------------------
// listUsers is admin-only — succeeds only with a valid service_role key.
{
  const admin = createClient(url, service, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await admin.auth.admin.listUsers({ page: 1, perPage: 1 });
  if (error) {
    console.error(`❌ Service-role key rejected: ${error.message}`);
    process.exit(1);
  }
  console.log(`✅ Service-role key accepted (auth.users count visible: ${data.users.length})`);
}

console.log('\n🎉 Both keys work. Safe to run migrations.');
