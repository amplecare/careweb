-- =============================================================================
-- Migration 14 — device push tokens
-- =============================================================================
--
-- The alerts engine needs to reach a specific carer's handset: a rota change,
-- an urgent message from the office, a safeguarding escalation. That requires
-- storing the Expo push token each device reports.
--
-- One row per device, not per user. A carer may have a work phone and a
-- personal one, or replace a handset; each gets its own token and the old one
-- simply stops being seen. `last_seen_at` is how we retire dead tokens —
-- Expo returns DeviceNotRegistered for an uninstalled app, and anything not
-- seen for months is a phone that has been wiped or sold.
--
-- Tokens are tenant-scoped like everything else, so one agency's alert job can
-- never address another agency's device.
-- =============================================================================

CREATE TABLE IF NOT EXISTS device_tokens (
  id               uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id  uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id          uuid          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Expo push token, e.g. ExponentPushToken[xxxxxxxx]. Unique across the
  -- estate: if a phone is handed to another carer, the token moves with the
  -- device and must not deliver one person's alerts to another.
  token            text          NOT NULL UNIQUE,
  platform         text          NOT NULL CHECK (platform IN ('ios', 'android')),
  device_name      text,
  -- Set false rather than deleting, so a token that starts working again
  -- (app reinstalled) can be revived without losing its history.
  active           boolean       NOT NULL DEFAULT true,
  last_seen_at     timestamptz   NOT NULL DEFAULT now(),
  created_at       timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_device_tokens_user ON device_tokens(user_id) WHERE active;
CREATE INDEX IF NOT EXISTS idx_device_tokens_org  ON device_tokens(organisation_id) WHERE active;

ALTER TABLE device_tokens ENABLE ROW LEVEL SECURITY;

CREATE POLICY tenant_isolation_device_tokens ON device_tokens
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- ---------------------------------------------------------------------------
-- Do-not-disturb hours, per user.
--
-- Module 12 of the spec requires these. A carer who works mornings should not
-- be woken at 23:00 by a rota change for next Tuesday. Urgent messages and
-- safeguarding escalations deliberately ignore the window — the point is to
-- suppress noise, not to make someone unreachable in an emergency.
-- ---------------------------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS dnd_start time;
ALTER TABLE users ADD COLUMN IF NOT EXISTS dnd_end   time;

COMMENT ON COLUMN users.dnd_start IS
  'Start of quiet hours. Urgent alerts ignore this window by design.';

COMMENT ON TABLE device_tokens IS
  'Expo push tokens, one row per device. Retired by setting active=false so a '
  'reinstalled app can revive the row rather than losing its history.';
