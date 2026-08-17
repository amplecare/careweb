/**
 * Alert rule evaluator.
 *
 * Called every 15 minutes by the `alert-evaluator` Edge Function (pg_cron).
 * For each active `alert_rules` row in the org, we run the matching
 * evaluator and create alerts where thresholds are breached. New alerts +
 * notifications go through `createAlertWithNotification` so the fan-out
 * behaviour stays consistent with action-triggered alerts.
 *
 * Each evaluator:
 *   - takes (supabase, organisationId, threshold)
 *   - reads whatever rows it needs
 *   - returns the list of `CreateAlertInput` rows it wants written
 *   - never throws; logs on failure so one rule's bug doesn't blow up the
 *     whole batch
 */

import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import { createAlertWithNotification } from './create';
import type { AlertType, CreateAlertInput } from './types';

type Client = SupabaseClient<Database>;

const MS = {
  minute: 60 * 1000,
  hour: 60 * 60 * 1000,
  day: 24 * 60 * 60 * 1000,
};

export interface RuleEvalSummary {
  organisationId: string;
  alertsCreated: number;
  notified: number;
  errors: Array<{ alertType: AlertType; message: string }>;
}

/**
 * Top-level entry point — iterates the rule rows for one org and creates
 * alerts where applicable.
 */
export async function evaluateAlertRules(
  supabase: Client,
  organisationId: string,
): Promise<RuleEvalSummary> {
  const summary: RuleEvalSummary = {
    organisationId,
    alertsCreated: 0,
    notified: 0,
    errors: [],
  };

  const { data: rules, error } = await supabase
    .from('alert_rules')
    .select('alert_type, threshold')
    .eq('organisation_id', organisationId)
    .eq('active', true);

  if (error) {
    summary.errors.push({ alertType: 'ai_anomaly', message: error.message });
    return summary;
  }

  for (const rule of rules ?? []) {
    try {
      const evaluator = EVALUATORS[rule.alert_type];
      if (!evaluator) continue;
      const proposals = await evaluator(supabase, organisationId, rule.threshold);

      for (const proposal of proposals) {
        if (await hasOpenAlert(supabase, organisationId, proposal)) continue;
        const { alert, notified } = await createAlertWithNotification(supabase, proposal);
        if (alert) {
          summary.alertsCreated++;
          summary.notified += notified;
        }
      }
    } catch (err) {
      summary.errors.push({
        alertType: rule.alert_type,
        message: err instanceof Error ? err.message : 'unknown',
      });
    }
  }

  return summary;
}

/**
 * Skip if the same (alert_type + entity_id) is already open. Prevents the
 * 15-minute cron from spamming the same row over and over.
 */
async function hasOpenAlert(
  supabase: Client,
  organisationId: string,
  proposal: CreateAlertInput,
): Promise<boolean> {
  let q = supabase
    .from('alerts')
    .select('id', { count: 'exact', head: true })
    .eq('organisation_id', organisationId)
    .eq('alert_type', proposal.alertType)
    .eq('resolved', false);
  if (proposal.entityId) q = q.eq('entity_id', proposal.entityId);
  const { count } = await q;
  return (count ?? 0) > 0;
}

// ===========================================================================
// Per-type evaluators
// ===========================================================================

type Evaluator = (
  supabase: Client,
  organisationId: string,
  threshold: string | null,
) => Promise<CreateAlertInput[]>;

const EVALUATORS: Partial<Record<AlertType, Evaluator>> = {
  late_visit: evalLateVisits,
  missed_visit: evalMissedVisits,
  care_plan_review_due: evalCarePlanReviewDue,
  // Other types intentionally unimplemented in Phase 2 — DBS/training expiry
  // and friends live in the HR module (Phase 3), invoice overdue in Finance
  // (Phase 7), etc. Their entries in EVALUATORS will be filled in as those
  // modules land. The cron will simply skip rule rows whose evaluator
  // isn't wired yet.
};

/**
 * A visit is "late" when its scheduled_start is in the past, the status is
 * still `scheduled` (not started), and the lateness exceeds the threshold
 * (default 15 minutes).
 */
async function evalLateVisits(
  supabase: Client,
  organisationId: string,
  threshold: string | null,
): Promise<CreateAlertInput[]> {
  const minutes = parseInt(threshold ?? '15', 10);
  const cutoff = new Date(Date.now() - Math.max(1, minutes) * MS.minute).toISOString();

  const { data, error } = await supabase
    .from('visits')
    .select('id, service_user_id, scheduled_start, scheduled_end')
    .eq('organisation_id', organisationId)
    .eq('status', 'scheduled')
    .lte('scheduled_start', cutoff);

  if (error || !data) return [];

  return data.map((v) => ({
    organisationId,
    alertType: 'late_visit' as const,
    entityType: 'visit',
    entityId: v.id,
    message: `Visit scheduled at ${new Date(v.scheduled_start).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} is more than ${minutes} minutes late.`,
  }));
}

/**
 * A visit is "missed" when its scheduled_end has passed and status is still
 * `scheduled` (no carer ever started it). Threshold is the grace window
 * after scheduled_end (default 30 minutes).
 */
async function evalMissedVisits(
  supabase: Client,
  organisationId: string,
  threshold: string | null,
): Promise<CreateAlertInput[]> {
  const minutes = parseInt(threshold ?? '30', 10);
  const cutoff = new Date(Date.now() - Math.max(1, minutes) * MS.minute).toISOString();

  const { data, error } = await supabase
    .from('visits')
    .select('id, service_user_id, scheduled_end')
    .eq('organisation_id', organisationId)
    .eq('status', 'scheduled')
    .lte('scheduled_end', cutoff);

  if (error || !data) return [];

  return data.map((v) => ({
    organisationId,
    alertType: 'missed_visit' as const,
    entityType: 'visit',
    entityId: v.id,
    message: `Visit scheduled to end at ${new Date(v.scheduled_end).toLocaleString('en-GB')} was not started.`,
  }));
}

/**
 * A care plan needs review every N days (default 90). `created_at`-based
 * check until Phase 5 lands a dedicated `last_reviewed_at` column.
 */
async function evalCarePlanReviewDue(
  supabase: Client,
  organisationId: string,
  threshold: string | null,
): Promise<CreateAlertInput[]> {
  const days = parseInt(threshold ?? '90', 10);
  const cutoff = new Date(Date.now() - Math.max(1, days) * MS.day).toISOString();

  const { data, error } = await supabase
    .from('care_plans')
    .select('id, service_user_id, created_at')
    .eq('organisation_id', organisationId)
    .eq('status', 'active')
    .lte('created_at', cutoff);

  if (error || !data) return [];

  return data.map((p) => ({
    organisationId,
    alertType: 'care_plan_review_due' as const,
    entityType: 'care_plan',
    entityId: p.id,
    message: `Care plan hasn't been reviewed in over ${days} days.`,
  }));
}
