/**
 * Server-side helpers for creating alerts and notifications.
 *
 * Marked `server-only` so they can never leak into a client bundle — these
 * use a privileged Supabase client (often service-role from cron) and write
 * across multiple users at once.
 *
 * The functions take a `SupabaseClient` explicitly rather than constructing
 * one internally, so they're equally callable from:
 *
 *   - Server Actions (cookie-bound client, RLS-scoped)
 *   - Background workers / cron (service-role client, RLS-bypassing)
 *   - Tests (any mocked client)
 */

import 'server-only';
import type { SupabaseClient } from '@supabase/supabase-js';
import type { Database } from '@/types/database';
import {
  ALERT_DEFAULT_SEVERITY,
  ALERT_LABELS,
  type Alert,
  type AlertWithNotificationInput,
  type CreateAlertInput,
  type CreateNotificationInput,
  type Notification,
} from './types';

type Client = SupabaseClient<Database>;

/**
 * Insert one row into `alerts`. Returns the new row so the caller can
 * forward it (e.g., realtime broadcast confirms locally) or `null` if the
 * insert failed. Errors are logged but never thrown — alerts must never
 * block the calling action.
 */
export async function createAlert(
  supabase: Client,
  input: CreateAlertInput,
): Promise<Alert | null> {
  const { data, error } = await supabase
    .from('alerts')
    .insert({
      organisation_id: input.organisationId,
      alert_type: input.alertType,
      entity_type: input.entityType,
      entity_id: input.entityId ?? null,
      message: input.message,
      severity: input.severity ?? ALERT_DEFAULT_SEVERITY[input.alertType],
      received_by: input.receivedBy ?? null,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[alerts.createAlert]', error);
    return null;
  }
  return data as Alert;
}

/**
 * Insert one row into `notifications` targeted at the given user.
 *
 * `userId` is intentionally a separate argument (not part of the body) to
 * match the spec and force the caller to be explicit about who's notified.
 */
export async function createNotification(
  supabase: Client,
  userId: string,
  input: CreateNotificationInput,
): Promise<Notification | null> {
  const { data, error } = await supabase
    .from('notifications')
    .insert({
      organisation_id: input.organisationId,
      user_id: userId,
      title: input.title,
      body: input.body ?? null,
      entity_type: input.entityType ?? null,
      entity_id: input.entityId ?? null,
    })
    .select('*')
    .single();

  if (error) {
    console.error('[alerts.createNotification]', error);
    return null;
  }
  return data as Notification;
}

/**
 * Fan-out: insert one notification per admin/manager user in the
 * organisation. Returns the count of notifications actually written so the
 * caller can log "notified 3 managers" etc.
 *
 * If `notifyUserIds` is provided, those override the org-wide fan-out —
 * useful when a specific user owns the action (e.g., DBS expiry → notify
 * the carer's line manager only).
 */
export async function notifyOrganisationManagers(
  supabase: Client,
  organisationId: string,
  notification: CreateNotificationInput,
  notifyUserIds?: string[],
): Promise<number> {
  let userIds: string[];

  if (notifyUserIds && notifyUserIds.length > 0) {
    userIds = notifyUserIds;
  } else {
    const { data, error } = await supabase
      .from('users')
      .select('id')
      .eq('organisation_id', organisationId)
      .in('role', ['admin', 'manager'])
      .eq('is_active', true);
    if (error) {
      console.error('[alerts.notifyOrganisationManagers] roster lookup', error);
      return 0;
    }
    userIds = (data ?? []).map((u) => u.id);
  }

  if (userIds.length === 0) return 0;

  const rows = userIds.map((user_id) => ({
    organisation_id: organisationId,
    user_id,
    title: notification.title,
    body: notification.body ?? null,
    entity_type: notification.entityType ?? null,
    entity_id: notification.entityId ?? null,
  }));

  const { error } = await supabase.from('notifications').insert(rows);
  if (error) {
    console.error('[alerts.notifyOrganisationManagers] insert', error);
    return 0;
  }
  return rows.length;
}

/**
 * One-shot helper: create the alert AND notify everyone who needs to act on
 * it. Used by every action that wants the full alert-engine surface
 * (Late visit detected → row in `alerts` + bell pings for the duty manager).
 *
 * Returns the alert plus how many people were notified.
 */
export async function createAlertWithNotification(
  supabase: Client,
  input: AlertWithNotificationInput,
): Promise<{ alert: Alert | null; notified: number }> {
  const alert = await createAlert(supabase, input);
  if (!alert) return { alert: null, notified: 0 };

  const notified = await notifyOrganisationManagers(
    supabase,
    input.organisationId,
    {
      organisationId: input.organisationId,
      title: input.notificationTitle ?? ALERT_LABELS[input.alertType],
      body: input.notificationBody ?? input.message,
      entityType: 'alert',
      entityId: alert.id,
    },
    input.notifyUserIds,
  );

  return { alert, notified };
}
