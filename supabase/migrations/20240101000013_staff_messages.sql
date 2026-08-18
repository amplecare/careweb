-- =============================================================================
-- Migration 13 — staff messages (carer ↔ office)
-- =============================================================================
--
-- Module 14 of the product spec lists "secure messaging with agency" as a
-- Carer App feature, but no table existed for it. The two that looked close
-- are not:
--
--   family_messages — family portal. from_id, to_id AND service_user_id are
--                     all NOT NULL, so it cannot carry "can someone cover my
--                     4pm?", which is about the carer, not a client.
--   notifications   — one-way, system to user. No reply.
--
-- So: a simple threaded table. A message belongs to the organisation and has
-- a sender; `to_id` is nullable because most carer messages are addressed to
-- "the office" rather than to a named person, and the on-call manager who
-- picks it up is not known at send time.
--
-- Deliberately NOT a general chat system. Care staff messaging each other
-- directly about clients would sit outside the audit trail, which is exactly
-- what CQC would object to. Every message here is carer ↔ office, on the
-- record, inside the tenant.
-- =============================================================================

CREATE TABLE IF NOT EXISTS staff_messages (
  id               uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id  uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  from_id          uuid          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  -- Null means "the office" — any manager or coordinator may pick it up.
  to_id            uuid          REFERENCES users(id) ON DELETE SET NULL,
  -- Optional context: a message may be about a visit, or about nothing.
  visit_id         uuid          REFERENCES visits(id) ON DELETE SET NULL,
  service_user_id  uuid          REFERENCES service_users(id) ON DELETE SET NULL,
  message          text          NOT NULL CHECK (length(trim(message)) > 0),
  -- Urgent messages bypass do-not-disturb hours in the Phase 6 alert engine.
  is_urgent        boolean       NOT NULL DEFAULT false,
  read_at          timestamptz,
  created_at       timestamptz   NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_staff_messages_org      ON staff_messages(organisation_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_messages_from     ON staff_messages(from_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_staff_messages_to       ON staff_messages(to_id, created_at DESC);
-- Powers the office's "unanswered" queue.
CREATE INDEX IF NOT EXISTS idx_staff_messages_unread   ON staff_messages(organisation_id) WHERE read_at IS NULL;

ALTER TABLE staff_messages ENABLE ROW LEVEL SECURITY;

-- Same single-equality tenant check every other table uses.
CREATE POLICY tenant_isolation_staff_messages ON staff_messages
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

COMMENT ON TABLE staff_messages IS
  'Carer to office messaging. to_id null means addressed to the office rather '
  'than a named person. Not a general staff chat: every message stays inside '
  'the tenant and on the audit trail.';
