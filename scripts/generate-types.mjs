// Generates types/database.ts by introspecting the live Postgres schema.
//
// Replaces the hand-maintained type file, which had drifted in ways that only
// showed up at runtime (a query for a column that didn't exist, or a column
// typed non-null that was actually nullable). Introspection reads
// information_schema directly, so nullability, defaults, enums and array types
// are exactly what the database says they are.
//
// This is the stand-in for `supabase gen types typescript`, which needs the
// Supabase CLI and a management token — neither of which is installed here.
// The pooler connection we already use for migrations is enough.
//
//   DB_PASSWORD='...' node scripts/generate-types.mjs
//
// Re-run after every migration.

import pg from 'pg';
import { writeFileSync } from 'node:fs';

const PROJECT_REF = 'pzcabswfnxydpvsveizs';
const HOST = 'aws-0-eu-west-1.pooler.supabase.com';
const OUT = 'types/database.ts';

if (!process.env.DB_PASSWORD) {
  console.error('Set DB_PASSWORD (Supabase → Settings → Database).');
  process.exit(1);
}

const client = new pg.Client({
  host: HOST,
  port: 5432,
  database: 'postgres',
  user: `postgres.${PROJECT_REF}`,
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 20000,
});

await client.connect();

// --- enums ------------------------------------------------------------------
const { rows: enumRows } = await client.query(`
  select t.typname as name, e.enumlabel as label
  from pg_type t
  join pg_enum e on e.enumtypid = t.oid
  join pg_namespace n on n.oid = t.typnamespace
  where n.nspname = 'public'
  order by t.typname, e.enumsortorder
`);
const enums = new Map();
for (const r of enumRows) {
  if (!enums.has(r.name)) enums.set(r.name, []);
  enums.get(r.name).push(r.label);
}

// --- columns ----------------------------------------------------------------
const { rows: colRows } = await client.query(`
  select c.table_name, c.column_name, c.is_nullable, c.data_type, c.udt_name,
         c.column_default, c.ordinal_position
  from information_schema.columns c
  join information_schema.tables t
    on t.table_name = c.table_name and t.table_schema = c.table_schema
  where c.table_schema = 'public' and t.table_type = 'BASE TABLE'
  order by c.table_name, c.ordinal_position
`);

// --- functions (RPC) --------------------------------------------------------
const { rows: fnRows } = await client.query(`
  select p.proname as name,
         pg_get_function_arguments(p.oid) as args,
         pg_get_function_result(p.oid) as result
  from pg_proc p
  join pg_namespace n on n.oid = p.pronamespace
  where n.nspname = 'public'
    and p.prokind = 'f'
    and p.proname not like 'pgp_%'
    and p.proname not like 'armor%'
    and p.proname not like 'crypt%'
    and p.proname not like 'gen_%'
    and p.proname not like 'dearmor%'
    and p.proname not like 'hmac%'
    and p.proname not like 'digest%'
  order by p.proname
`);

await client.end();

// --- type mapping -----------------------------------------------------------

/** Postgres udt_name -> TypeScript. Arrays arrive prefixed with an underscore. */
function tsType(udt, dataType) {
  if (dataType === 'ARRAY') {
    const inner = udt.replace(/^_/, '');
    return `${tsType(inner, '')}[]`;
  }
  if (enums.has(udt)) {
    return enums.get(udt).map((l) => `'${l}'`).join(' | ');
  }
  switch (udt) {
    case 'uuid':
    case 'text':
    case 'varchar':
    case 'bpchar':
    case 'name':
    case 'citext':
    case 'inet':
    case 'date':
    case 'time':
    case 'timetz':
    case 'timestamp':
    case 'timestamptz':
    case 'interval':
      return 'string';
    case 'int2':
    case 'int4':
    case 'int8':
    case 'float4':
    case 'float8':
    case 'numeric':
      return 'number';
    case 'bool':
      return 'boolean';
    case 'json':
    case 'jsonb':
      return 'Json';
    default:
      return 'unknown';
  }
}

function tsReturn(result) {
  const r = result.toLowerCase();
  if (r.startsWith('setof ')) return `${tsReturn(r.slice(6))}[]`;
  if (['integer', 'bigint', 'smallint', 'numeric', 'real', 'double precision'].includes(r)) return 'number';
  if (r === 'boolean') return 'boolean';
  if (r === 'void') return 'undefined';
  if (r === 'uuid' || r === 'text' || r.startsWith('character')) return 'string';
  if (r === 'json' || r === 'jsonb') return 'Json';
  if (r === 'trigger') return 'unknown';
  return 'unknown';
}

// --- assemble ---------------------------------------------------------------
const byTable = new Map();
for (const c of colRows) {
  if (!byTable.has(c.table_name)) byTable.set(c.table_name, []);
  byTable.get(c.table_name).push(c);
}

const L = [];
L.push('/**');
L.push(' * Database types — GENERATED. Do not edit by hand.');
L.push(' *');
L.push(' *   DB_PASSWORD=\'...\' node scripts/generate-types.mjs');
L.push(' *');
L.push(' * Introspected directly from the live Postgres schema, so nullability,');
L.push(' * defaults, enum members and array types match the database exactly. This');
L.push(' * file used to be hand-maintained, which let it drift from reality — the');
L.push(' * kind of bug that only shows up as a failed query at runtime.');
L.push(' *');
L.push(' * Re-run the generator after every migration.');
L.push(' */');
L.push('');
L.push('export type Json =');
L.push('  | string');
L.push('  | number');
L.push('  | boolean');
L.push('  | null');
L.push('  | { [key: string]: Json | undefined }');
L.push('  | Json[];');
L.push('');
L.push('export interface Database {');
L.push('  public: {');
L.push('    Tables: {');

for (const [table, cols] of [...byTable].sort()) {
  L.push(`      ${table}: {`);
  L.push('        Row: {');
  for (const c of cols) {
    const t = tsType(c.udt_name, c.data_type);
    L.push(`          ${c.column_name}: ${t}${c.is_nullable === 'YES' ? ' | null' : ''};`);
  }
  L.push('        };');
  L.push('        Insert: {');
  for (const c of cols) {
    const t = tsType(c.udt_name, c.data_type);
    // Optional when the database can fill it in for us: nullable, or has a
    // default (including identity/serial).
    const optional = c.is_nullable === 'YES' || c.column_default !== null;
    L.push(
      `          ${c.column_name}${optional ? '?' : ''}: ${t}${c.is_nullable === 'YES' ? ' | null' : ''};`,
    );
  }
  L.push('        };');
  L.push(`        Update: Partial<Database['public']['Tables']['${table}']['Insert']>;`);
  L.push('        Relationships: [];');
  L.push('      };');
}

L.push('    };');
L.push('    Views: Record<never, never>;');
L.push('    Functions: {');
for (const f of fnRows) {
  // Trigger functions aren't callable over RPC; skip the noise.
  if (f.result.toLowerCase() === 'trigger') continue;
  const args = f.args
    .split(',')
    .map((a) => a.trim())
    .filter(Boolean)
    .map((a) => {
      const parts = a.split(/\s+/);
      const name = parts[0];
      const type = parts.slice(1).join(' ');
      return `${name}: ${tsReturn(type)}`;
    });
  L.push(`      ${f.name}: {`);
  L.push(`        Args: ${args.length ? `{ ${args.join('; ')} }` : 'Record<never, never>'};`);
  L.push(`        Returns: ${tsReturn(f.result)};`);
  L.push('      };');
}
L.push('    };');
L.push('    Enums: {');
for (const [name, labels] of [...enums].sort()) {
  L.push(`      ${name}: ${labels.map((l) => `'${l}'`).join(' | ')};`);
}
L.push('    };');
L.push('    CompositeTypes: Record<never, never>;');
L.push('  };');
L.push('}');
L.push('');

writeFileSync(OUT, L.join('\n'), 'utf8');
console.log(
  `Wrote ${OUT}: ${byTable.size} tables, ${enums.size} enums, ` +
    `${fnRows.filter((f) => f.result.toLowerCase() !== 'trigger').length} functions.`,
);
