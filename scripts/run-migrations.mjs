// One-shot migration runner.
//
// Reads supabase/migrations/*.sql in name-order and executes each as a single
// transaction so any partial failure rolls back cleanly. Connects via the
// Supabase session pooler (IPv4-compatible, region-agnostic).
//
// Usage:
//   DB_PASSWORD='<password>' node scripts/run-migrations.mjs
//
// The password is read from process.env at runtime; we never echo it, log it,
// or persist it. Rotate it from the Supabase dashboard immediately after
// running this, since it has traversed your shell history.

import { config as loadEnv } from 'dotenv';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

loadEnv({ path: '.env.local' });

const password = process.env.DB_PASSWORD;
if (!password) {
  console.error('❌ DB_PASSWORD not set. Run as: DB_PASSWORD=... node scripts/run-migrations.mjs');
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL missing from .env.local');
  process.exit(1);
}
const projectRef = new URL(url).hostname.split('.')[0];

// Resolve the region from the Supabase URL only works for some projects; the
// session pooler hostname is `aws-0-<region>.pooler.supabase.com`. We don't
// know the region from the project URL alone, so we try direct connection
// first (works on any IPv6-capable network), then fall back to discovering the
// pooler hostname from the user's input.

const candidates = [
  // Known host for pzcabswfnxydpvsveizs (Ireland, shard aws-0). Skips the
  // probe step on re-runs. Update this if the project ref changes.
  {
    label: 'pooler@aws-0-eu-west-1 (cached)',
    host: 'aws-0-eu-west-1.pooler.supabase.com',
    port: 5432,
    user: `postgres.${projectRef}`,
    database: 'postgres',
    password,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10_000,
  },
  // Direct connection fallback if Supabase ever brings IPv4 back.
  {
    label: 'direct',
    host: `db.${projectRef}.supabase.co`,
    port: 5432,
    user: 'postgres',
    database: 'postgres',
    password,
    ssl: { rejectUnauthorized: false },
    connectionTimeoutMillis: 10_000,
  },
];

// Try every Supabase region for the session pooler — five total, alphabetised.
// Cheap because we bail on first success and each connection attempt times
// out at 5s, so worst case is ~25s before the script fails clearly.
// Every region Supabase currently hosts a pooler in.
const REGIONS = [
  'eu-west-1', 'eu-west-2', 'eu-west-3',
  'eu-central-1', 'eu-central-2', 'eu-north-1',
  'us-east-1', 'us-east-2',
  'us-west-1', 'us-west-2',
  'ca-central-1',
  'ap-south-1',
  'ap-southeast-1', 'ap-southeast-2',
  'ap-northeast-1', 'ap-northeast-2',
  'sa-east-1',
];
// Supabase shards poolers as aws-0, aws-1, aws-2 within each region. We try
// all known shards × all regions until one accepts the tenant.
for (const shard of [0, 1, 2]) {
  for (const region of REGIONS) {
    candidates.push({
      label: `pooler@aws-${shard}-${region}`,
      host: `aws-${shard}-${region}.pooler.supabase.com`,
      port: 5432, // session pooler — supports DDL. Transaction pooler is 6543.
      user: `postgres.${projectRef}`,
      database: 'postgres',
      password,
      ssl: { rejectUnauthorized: false },
      connectionTimeoutMillis: 5_000,
    });
  }
}

async function tryConnect() {
  for (const cfg of candidates) {
    const client = new pg.Client(cfg);
    try {
      await client.connect();
      console.log(`✅ Connected via ${cfg.label} (${cfg.host}:${cfg.port})`);
      return client;
    } catch (err) {
      console.log(`   …tried ${cfg.label} → ${err.code ?? '???'} ${err.message ?? ''}`);
      try { await client.end(); } catch {}
    }
  }
  throw new Error('Could not reach the database on any candidate host. Check that the project is healthy and the password is correct.');
}

const client = await tryConnect();

const migrationsDir = 'supabase/migrations';
const files = readdirSync(migrationsDir).filter((f) => f.endsWith('.sql')).sort();

for (const file of files) {
  const sql = readFileSync(join(migrationsDir, file), 'utf8');
  process.stdout.write(`\n▶ ${file} … `);
  const t0 = Date.now();
  try {
    await client.query('BEGIN');
    await client.query(sql);
    await client.query('COMMIT');
    console.log(`✅ ${Date.now() - t0}ms`);
  } catch (err) {
    await client.query('ROLLBACK').catch(() => {});
    console.error(`❌ failed after ${Date.now() - t0}ms`);
    console.error(`   ${err.message}`);
    if (err.position) console.error(`   position: ${err.position}`);
    if (err.detail) console.error(`   detail:   ${err.detail}`);
    if (err.hint) console.error(`   hint:     ${err.hint}`);
    await client.end();
    process.exit(1);
  }
}

// --- Verification: count what we expect to see -----------------------------

const counts = await client.query(`
  SELECT
    (SELECT count(*) FROM pg_tables WHERE schemaname = 'public') AS tables,
    (SELECT count(*) FROM pg_type t JOIN pg_namespace n ON t.typnamespace = n.oid
       WHERE n.nspname = 'public' AND t.typtype = 'e') AS enums,
    (SELECT count(*) FROM pg_indexes WHERE schemaname = 'public') AS indexes,
    (SELECT count(*) FROM pg_policies WHERE schemaname = 'public') AS policies,
    (SELECT count(*) FROM pg_trigger WHERE NOT tgisinternal) AS triggers,
    (SELECT count(*) FROM storage.buckets) AS buckets
`);

const rlsMissing = await client.query(`
  SELECT tablename FROM pg_tables t
  WHERE schemaname = 'public'
    AND NOT EXISTS (
      SELECT 1 FROM pg_class c
      JOIN pg_namespace n ON c.relnamespace = n.oid
      WHERE n.nspname = 'public' AND c.relname = t.tablename AND c.relrowsecurity = true
    )
`);

console.log('\n──────────────────────────────────────────────');
console.log('Database state after migrations:');
console.log(counts.rows[0]);
if (rlsMissing.rows.length > 0) {
  console.warn(`⚠️  Tables missing RLS: ${rlsMissing.rows.map((r) => r.tablename).join(', ')}`);
} else {
  console.log('✅ RLS enabled on every public table');
}

await client.end();
console.log('\n🎉 All migrations applied.');
