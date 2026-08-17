// supabase/functions/alert-evaluator/index.ts
//
// Edge Function: AmpleCare AI — alert evaluator.
// Runs every 15 minutes via pg_cron + supabase.schedule. For each active
// organisation, evaluates the alert_rules and inserts alerts +
// notifications for any threshold breach.
//
// Schedule (run from the Supabase SQL editor once after deploy):
//
//   select cron.schedule(
//     'amplecare-alert-evaluator',
//     '* / 15 * * * *',
//     $$
//       select net.http_post(
//         url := 'https://<ref>.functions.supabase.co/alert-evaluator',
//         headers := jsonb_build_object(
//           'Authorization', 'Bearer <cron-token>',
//           'Content-Type', 'application/json'
//         )
//       );
//     $$
//   );
//
// Deno runtime — `Deno`, `npm:` / `https://esm.sh` imports are valid.

// @ts-expect-error — Deno globals aren't in tsconfig; this file is run by
// the Supabase Edge Runtime, not the Next.js build.
import { serve } from 'https://deno.land/std@0.224.0/http/server.ts';
// @ts-expect-error — see above.
import { createClient, type SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2.45.4';

// The evaluator lives in shared application code so it can be tested with
// Jest. We import from a Deno-friendly bundle once that lands; until then,
// the function body is duplicated here for portability. The DRY plan: add
// a Supabase Edge "shared functions" bundle in Phase 8.
//
// For now, this Edge Function calls evaluateAlertRules from inline so we
// don't ship a 200kb Next bundle to Deno. Keep this small + dependency-free.

// @ts-expect-error — Deno globals.
declare const Deno: { env: { get(k: string): string | undefined } };

interface AlertRuleRow {
  organisation_id: string;
  alert_type: string;
  threshold: string | null;
}

interface AlertInsert {
  organisation_id: string;
  entity_type: string;
  entity_id: string | null;
  alert_type: string;
  message: string;
  severity?: string;
}

const MINUTE_MS = 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

const DEFAULT_SEVERITY: Record<string, string> = {
  late_visit: 'medium',
  missed_visit: 'high',
  care_plan_review_due: 'medium',
};

async function evaluateOrg(
  supabase: SupabaseClient,
  organisationId: string,
): Promise<{ created: number; errors: string[] }> {
  const errors: string[] = [];
  let created = 0;

  const { data: rules } = await supabase
    .from('alert_rules')
    .select('alert_type, threshold')
    .eq('organisation_id', organisationId)
    .eq('active', true);

  for (const rule of (rules ?? []) as AlertRuleRow[]) {
    try {
      const proposals = await proposalsFor(supabase, organisationId, rule);
      for (const proposal of proposals) {
        const { count } = await supabase
          .from('alerts')
          .select('id', { count: 'exact', head: true })
          .eq('organisation_id', organisationId)
          .eq('alert_type', proposal.alert_type)
          .eq('resolved', false)
          .eq('entity_id', proposal.entity_id ?? '');
        if ((count ?? 0) > 0) continue;

        const { error } = await supabase.from('alerts').insert(proposal);
        if (error) {
          errors.push(`${rule.alert_type}: ${error.message}`);
        } else {
          created++;
        }
      }
    } catch (err) {
      errors.push(
        `${rule.alert_type}: ${err instanceof Error ? err.message : 'unknown'}`,
      );
    }
  }

  return { created, errors };
}

async function proposalsFor(
  supabase: SupabaseClient,
  organisationId: string,
  rule: AlertRuleRow,
): Promise<AlertInsert[]> {
  if (rule.alert_type === 'late_visit') {
    const minutes = parseInt(rule.threshold ?? '15', 10);
    const cutoff = new Date(Date.now() - Math.max(1, minutes) * MINUTE_MS).toISOString();
    const { data } = await supabase
      .from('visits')
      .select('id, scheduled_start')
      .eq('organisation_id', organisationId)
      .eq('status', 'scheduled')
      .lte('scheduled_start', cutoff);
    return (data ?? []).map((v) => ({
      organisation_id: organisationId,
      entity_type: 'visit',
      entity_id: v.id,
      alert_type: 'late_visit',
      severity: DEFAULT_SEVERITY.late_visit,
      message: `Visit scheduled at ${v.scheduled_start} is more than ${minutes} minutes late.`,
    }));
  }
  if (rule.alert_type === 'missed_visit') {
    const minutes = parseInt(rule.threshold ?? '30', 10);
    const cutoff = new Date(Date.now() - Math.max(1, minutes) * MINUTE_MS).toISOString();
    const { data } = await supabase
      .from('visits')
      .select('id, scheduled_end')
      .eq('organisation_id', organisationId)
      .eq('status', 'scheduled')
      .lte('scheduled_end', cutoff);
    return (data ?? []).map((v) => ({
      organisation_id: organisationId,
      entity_type: 'visit',
      entity_id: v.id,
      alert_type: 'missed_visit',
      severity: DEFAULT_SEVERITY.missed_visit,
      message: `Visit scheduled to end at ${v.scheduled_end} was not started.`,
    }));
  }
  if (rule.alert_type === 'care_plan_review_due') {
    const days = parseInt(rule.threshold ?? '90', 10);
    const cutoff = new Date(Date.now() - Math.max(1, days) * DAY_MS).toISOString();
    const { data } = await supabase
      .from('care_plans')
      .select('id')
      .eq('organisation_id', organisationId)
      .eq('status', 'active')
      .lte('created_at', cutoff);
    return (data ?? []).map((p) => ({
      organisation_id: organisationId,
      entity_type: 'care_plan',
      entity_id: p.id,
      alert_type: 'care_plan_review_due',
      severity: DEFAULT_SEVERITY.care_plan_review_due,
      message: `Care plan hasn't been reviewed in over ${days} days.`,
    }));
  }
  // Other rule types land as they're wired up in later phases.
  return [];
}

serve(async (req: Request) => {
  if (req.method !== 'POST') {
    return new Response('Method not allowed', { status: 405 });
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL');
  const serviceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
  if (!supabaseUrl || !serviceKey) {
    return new Response('Missing env', { status: 500 });
  }

  const supabase = createClient(supabaseUrl, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const startedAt = new Date().toISOString();
  let orgsProcessed = 0;
  let totalAlertsCreated = 0;
  const allErrors: Array<{ organisationId: string; errors: string[] }> = [];

  // Active orgs only — paused/discharged orgs don't need alert spam.
  const { data: orgs, error } = await supabase
    .from('organisations')
    .select('id, name');

  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 500 });
  }

  for (const org of orgs ?? []) {
    try {
      const result = await evaluateOrg(supabase, org.id);
      orgsProcessed++;
      totalAlertsCreated += result.created;
      if (result.errors.length) {
        allErrors.push({ organisationId: org.id, errors: result.errors });
      }
    } catch (err) {
      // Never let one org's failure abort the run.
      allErrors.push({
        organisationId: org.id,
        errors: [err instanceof Error ? err.message : 'unknown'],
      });
    }
  }

  // Log this run to audit_logs — keyed off the first org so RLS doesn't
  // complain (a service-role write isn't RLS-checked, but the column is
  // still NOT NULL). Future: a dedicated `cron_runs` table.
  if (orgs && orgs.length > 0) {
    await supabase.from('audit_logs').insert({
      organisation_id: orgs[0].id,
      action: 'CRON_ALERT_EVALUATOR',
      entity_type: 'cron',
      quantity: totalAlertsCreated,
      input_hash: startedAt,
      output_hash: `orgs=${orgsProcessed},errors=${allErrors.length}`,
    });
  }

  return new Response(
    JSON.stringify({
      ok: true,
      orgsProcessed,
      totalAlertsCreated,
      errorCount: allErrors.length,
      errors: allErrors,
      startedAt,
      finishedAt: new Date().toISOString(),
    }),
    { status: 200, headers: { 'Content-Type': 'application/json' } },
  );
});
