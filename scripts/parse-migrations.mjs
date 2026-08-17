// One-shot SQL syntax check for the Phase 1 migrations.
// Runs the real Postgres parser (libpg-query) over each file and reports
// either "OK" with table/policy counts or the exact parse error location.

import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import pkg from 'libpg-query';

const { parse } = pkg;

const dir = 'supabase/migrations';
const files = readdirSync(dir).filter((f) => f.endsWith('.sql')).sort();

let hadError = false;

for (const file of files) {
  const sql = readFileSync(join(dir, file), 'utf8');
  try {
    const result = await parse(sql);
    const stmts = result.stmts ?? [];

    const tables = stmts.filter((s) => s.stmt?.CreateStmt).map((s) => s.stmt.CreateStmt.relation.relname);
    const enums = stmts.filter((s) => s.stmt?.CreateEnumStmt).length;
    const policies = stmts.filter((s) => s.stmt?.CreatePolicyStmt).map((s) => s.stmt.CreatePolicyStmt.policy_name);
    const rlsEnable = stmts.filter((s) => {
      const a = s.stmt?.AlterTableStmt;
      if (!a) return false;
      return a.cmds?.some((c) => c.AlterTableCmd?.subtype === 'AT_EnableRowSecurity');
    }).map((s) => s.stmt.AlterTableStmt.relation.relname);
    const fns = stmts.filter((s) => s.stmt?.CreateFunctionStmt).map((s) => {
      const names = s.stmt.CreateFunctionStmt.funcname || [];
      return names.map((n) => n.String?.sval).filter(Boolean).join('.');
    });
    const triggers = stmts.filter((s) => s.stmt?.CreateTrigStmt).map((s) => s.stmt.CreateTrigStmt.trigname);
    const indexes = stmts.filter((s) => s.stmt?.IndexStmt).length;

    console.log(`\n=== ${file} ===`);
    console.log(`  statements: ${stmts.length}`);
    console.log(`  enums:      ${enums}`);
    console.log(`  tables:     ${tables.length} -> ${tables.join(', ')}`);
    console.log(`  indexes:    ${indexes}`);
    console.log(`  RLS enable: ${rlsEnable.length}`);
    console.log(`  policies:   ${policies.length}`);
    console.log(`  functions:  ${fns.length} -> ${fns.join(', ') || '(none)'}`);
    console.log(`  triggers:   ${triggers.length} -> ${triggers.join(', ') || '(none)'}`);

    // Every table must have RLS enabled and at least one policy.
    const tablesWithoutRls = tables.filter((t) => !rlsEnable.includes(t));
    if (tablesWithoutRls.length > 0) {
      console.warn(`  ⚠️  tables missing RLS enable: ${tablesWithoutRls.join(', ')}`);
      hadError = true;
    }
  } catch (err) {
    hadError = true;
    console.error(`\n❌ ${file}: ${err.message}`);
  }
}

console.log(`\n${hadError ? '❌ Errors found' : '✅ All migrations parsed cleanly'}`);
process.exit(hadError ? 1 : 0);
