/**
 * Shared types for the alerts + notifications subsystem. Lives outside
 * `create.ts` because that file is `'use server'` and can't export plain
 * types or constants.
 */

import type { Database } from '@/types/database';

export type AlertType = Database['public']['Enums']['alert_type'];
export type AlertSeverity = Database['public']['Enums']['alert_severity'];
export type Alert = Database['public']['Tables']['alerts']['Row'];
export type Notification = Database['public']['Tables']['notifications']['Row'];

/** Default severity per alert type — overridden by the rule when one exists. */
export const ALERT_DEFAULT_SEVERITY: Record<AlertType, AlertSeverity> = {
  late_visit:                         'medium',
  missed_visit:                       'high',
  missed_medication:                  'high',
  medication_refusal:                 'medium',
  safeguarding_concern:               'critical',
  dbs_expiry:                         'high',
  training_expiry:                    'medium',
  right_to_work_expiry:               'high',
  care_plan_review_due:               'medium',
  policy_acknowledgement_outstanding: 'low',
  compliance_score_drop:              'high',
  invoice_overdue:                    'medium',
  incident_escalation:                'critical',
  ai_anomaly:                         'medium',
};

/** Human-readable label per alert type for the UI / messages. */
export const ALERT_LABELS: Record<AlertType, string> = {
  late_visit:                         'Late visit',
  missed_visit:                       'Missed visit',
  missed_medication:                  'Missed medication',
  medication_refusal:                 'Medication refusal',
  safeguarding_concern:               'Safeguarding concern',
  dbs_expiry:                         'DBS expiry',
  training_expiry:                    'Training expiry',
  right_to_work_expiry:               'Right to work expiry',
  care_plan_review_due:               'Care plan review due',
  policy_acknowledgement_outstanding: 'Policy acknowledgement outstanding',
  compliance_score_drop:              'Compliance score drop',
  invoice_overdue:                    'Invoice overdue',
  incident_escalation:                'Incident escalation',
  ai_anomaly:                         'AI anomaly',
};

// ---------------------------------------------------------------------------
// Insert shapes for the create helpers.
// ---------------------------------------------------------------------------

export interface CreateAlertInput {
  organisationId: string;
  alertType: AlertType;
  entityType: string;
  entityId?: string | null;
  message: string;
  /** Defaults to `ALERT_DEFAULT_SEVERITY[alertType]` if omitted. */
  severity?: AlertSeverity;
  /** User id intended to action this — usually the duty manager. */
  receivedBy?: string | null;
}

export interface CreateNotificationInput {
  organisationId: string;
  title: string;
  body?: string | null;
  entityType?: string | null;
  entityId?: string | null;
}

export interface AlertWithNotificationInput extends CreateAlertInput {
  /** Override notification title (falls back to the alert message). */
  notificationTitle?: string;
  /** Override notification body (defaults to the alert label). */
  notificationBody?: string;
  /** Only notify these user ids; if omitted, every admin/manager in the org. */
  notifyUserIds?: string[];
}
