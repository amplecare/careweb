// Verify migration 5 was applied: 7 buckets, RLS policies, get_storage_path.
import { config as loadEnv } from 'dotenv';
import pg from 'pg';

loadEnv({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const projectRef = new URL(url).hostname.split('.')[0];

const client = new pg.Client({
  host: 'aws-0-eu-west-1.pooler.supabase.com',
  port: 5432,
  user: `postgres.${projectRef}`,
  database: 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
});

await client.connect();

const expected = [
  'client-documents', 'staff-documents', 'visit-attachments',
  'audio-recordings', 'exports', 'avatars', 'policy-documents',
];

const { rows: buckets } = await client.query(
  `SELECT id, public, file_size_limit FROM storage.buckets WHERE id = ANY($1::text[]) ORDER BY id`,
  [expected],
);
console.log(`\nBuckets (${buckets.length}/${expected.length} expected):`);
for (const b of buckets) {
  console.log(`  ${b.id.padEnd(20)} public=${String(b.public).padEnd(5)} limit=${(b.file_size_limit / 1024 / 1024).toFixed(0)}MB`);
}

const { rows: policies } = await client.query(`
  SELECT policyname FROM pg_policies
  WHERE schemaname = 'storage' AND tablename = 'objects'
    AND (policyname LIKE 'tenant_isolation_storage_%' OR policyname LIKE 'avatars_%')
  ORDER BY policyname
`);
console.log(`\nStorage policies (${policies.length}):`);
for (const p of policies) console.log(`  ${p.policyname}`);

const { rows: fn } = await client.query(`
  SELECT pronargs FROM pg_proc p
  JOIN pg_namespace n ON p.pronamespace = n.oid
  WHERE n.nspname = 'public' AND p.proname = 'get_storage_path'
`);
console.log(`\nget_storage_path function: ${fn.length > 0 ? `✅ found (${fn[0].pronargs} args)` : '❌ MISSING'}`);

// Spot-check the function works
const { rows: testPath } = await client.query(
  `SELECT public.get_storage_path('client-documents', '00000000-0000-0000-0000-000000000001'::uuid, '00000000-0000-0000-0000-000000000002'::uuid, 'consent.pdf') AS path`,
);
console.log(`Sample path: ${testPath[0].path}`);

await client.end();
