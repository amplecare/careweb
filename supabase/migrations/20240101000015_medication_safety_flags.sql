-- =============================================================================
-- Migration 15 — controlled drug and covert administration flags
-- =============================================================================
--
-- Module 6 of the spec requires "controlled drug recording" and "covert
-- medication flagging", but `medications` had nowhere to record either. Both
-- change what a carer must do at the point of administration, so they cannot
-- live in a free-text note.
--
-- CONTROLLED DRUGS (Misuse of Drugs Regulations 2001)
-- Schedule 2 and 3 drugs — morphine, oxycodone, midazolam — require a witness
-- and a running balance in a CD register. In a domiciliary setting a second
-- carer is rarely present, so the app records who witnessed it when someone
-- was there and flags the administration for audit when nobody was.
--
-- COVERT ADMINISTRATION
-- Hiding medication in food is lawful only for a person who lacks capacity,
-- under a best-interests decision documented with the GP and pharmacist
-- (NICE SC1, Mental Capacity Act 2005). It is never a carer's call in the
-- moment. Recording the authorisation date and who agreed it means the carer
-- sees a specific instruction rather than deciding for themselves.
-- =============================================================================

ALTER TABLE medications ADD COLUMN IF NOT EXISTS is_controlled_drug   boolean NOT NULL DEFAULT false;
ALTER TABLE medications ADD COLUMN IF NOT EXISTS cd_schedule          smallint
  CHECK (cd_schedule IS NULL OR cd_schedule BETWEEN 1 AND 5);

ALTER TABLE medications ADD COLUMN IF NOT EXISTS is_covert            boolean NOT NULL DEFAULT false;
ALTER TABLE medications ADD COLUMN IF NOT EXISTS covert_authorised_on date;
ALTER TABLE medications ADD COLUMN IF NOT EXISTS covert_authorised_by text;
ALTER TABLE medications ADD COLUMN IF NOT EXISTS covert_instructions  text;

-- High-risk without being a controlled drug: insulin, warfarin, methotrexate.
-- These get a second confirmation step in the app.
ALTER TABLE medications ADD COLUMN IF NOT EXISTS is_high_risk         boolean NOT NULL DEFAULT false;

-- Covert administration is only lawful with a documented decision. A row
-- claiming covert with no authorisation on record is a compliance failure, so
-- the database refuses it outright rather than trusting the UI.
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'medications_covert_needs_authorisation') THEN
    ALTER TABLE medications
      ADD CONSTRAINT medications_covert_needs_authorisation
      CHECK (
        is_covert = false
        OR (covert_authorised_on IS NOT NULL AND covert_authorised_by IS NOT NULL)
      );
  END IF;
END $$;

CREATE INDEX IF NOT EXISTS idx_medications_controlled ON medications(service_user_id) WHERE is_controlled_drug;

COMMENT ON COLUMN medications.is_controlled_drug IS
  'Schedule 2/3 under the Misuse of Drugs Regulations. Requires a witness '
  'where one is available, and is always flagged for audit.';
COMMENT ON COLUMN medications.is_covert IS
  'Lawful only under a documented best-interests decision for a person who '
  'lacks capacity. Never a carer decision in the moment.';
COMMENT ON COLUMN medications.is_high_risk IS
  'Insulin, warfarin, methotrexate and similar. Triggers a second '
  'confirmation before the app records administration.';
