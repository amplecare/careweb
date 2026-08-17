// Run a single migration file against the live Supabase pooler.
// Usage:
//   DB_PASSWORD='...' node scripts/run-single-migration.mjs 20240101000005_storage_v2.sql
//
// Useful when re-running run-migrations.mjs would fail because earlier
// migrations declare CREATE TYPE / CREATE FUNCTION statements that are not
// idempotent. Each migration is wrapped in BEGIN/COMMIT so a partial failure
// rolls back cleanly.

import { config as loadEnv } from 'dotenv';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import pg from 'pg';

loadEnv({ path: '.env.local' });

const target = process.argv[2];
if (!target) {
  console.error('Usage: node scripts/run-single-migration.mjs <filename>');
  process.exit(1);
}

const password = process.env.DB_PASSWORD;
if (!password) {
  console.error('❌ DB_PASSWORD env var is required.');
  process.exit(1);
}

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
if (!url) {
  console.error('❌ NEXT_PUBLIC_SUPABASE_URL missing from .env.local');
  process.exit(1);
}
const projectRef = new URL(url).hostname.split('.')[0];

const client = new pg.Client({
  host: 'aws-0-eu-west-1.pooler.supabase.com',
  port: 5432,
  user: `postgres.${projectRef}`,
  database: 'postgres',
  password,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10_000,
});

await client.connect();
console.log(`✅ Connected to ${projectRef} via pooler`);

const sql = readFileSync(join('supabase/migrations', target), 'utf8');

process.stdout.write(`\n▶ ${target} … `);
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

await client.end();
