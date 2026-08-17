-- =============================================================================
-- AmpleCare AI — Migration 7
-- Extends the service_users row with the columns Phase 2's client management
-- module needs but the initial Phase 1 schema didn't cover:
--
--   phone                       — service user's own phone (optional)
--   email                       — service user's own email (optional)
--   secondary_conditions        — array of strings, captured at intake
--   cultural_religious_notes    — free-text considerations (faith, dietary,
--                                 cultural preferences)
--
-- All four are nullable so existing rows keep working without backfill.
-- =============================================================================

ALTER TABLE service_users
  ADD COLUMN IF NOT EXISTS phone                    text,
  ADD COLUMN IF NOT EXISTS email                    text,
  ADD COLUMN IF NOT EXISTS secondary_conditions     jsonb       NOT NULL DEFAULT '[]'::jsonb,
  ADD COLUMN IF NOT EXISTS cultural_religious_notes text;

COMMENT ON COLUMN service_users.secondary_conditions IS
  'Array of plain-text condition names captured at intake (e.g. ["Diabetes Type 2","Hypertension"]). Stored as jsonb for shape flexibility.';
COMMENT ON COLUMN service_users.cultural_religious_notes IS
  'Free-text on dietary, cultural, religious or language considerations.';
