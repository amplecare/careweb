-- =============================================================================
-- Migration 12 — revert migrations 10 and 11
-- =============================================================================
--
-- Migrations 10 and 11 added employment fields to `public.users`:
-- dob, address, employment_type, hourly_rate, employment_start_date,
-- national_insurance_no, emergency_contact_name, emergency_contact_phone,
-- own_vehicle, own_car, employee_number, notes.
--
-- That was a mistake. The schema has separated these concerns since migration
-- 2 and I did not check before adding:
--
--   users  — the auth identity. 35 columns across the schema reference it.
--   carers — the employment record, joined by carers.user_id. 21 columns
--            reference it, including every `carer_id` in visits, visit_notes,
--            supervisions, dbs_checks, training_records and the rest.
--
-- `carers` already had employee_number, employment_type, hourly_rate, address,
-- dob, own_vehicle and own_car. Duplicating them onto `users` created a second
-- home for the same facts, and any HR data written there would never join to a
-- visit or a supervision.
--
-- Safe to drop: verified before writing this migration that all of these
-- columns are empty across every row, and `carers` is empty too, so nothing
-- is lost. IF EXISTS on each so a re-run is harmless.
--
-- The genuinely new fields that `carers` never had — employment_start_date,
-- national_insurance_no, emergency contact — are added to `carers` below,
-- where they belong.
-- =============================================================================

-- 1. Remove the duplicates from users -----------------------------------------
DROP INDEX IF EXISTS idx_users_employment_type;
DROP INDEX IF EXISTS idx_users_employee_number_per_org;

ALTER TABLE users DROP CONSTRAINT IF EXISTS users_hourly_rate_sane;

ALTER TABLE users DROP COLUMN IF EXISTS dob;
ALTER TABLE users DROP COLUMN IF EXISTS address;
ALTER TABLE users DROP COLUMN IF EXISTS employment_type;
ALTER TABLE users DROP COLUMN IF EXISTS hourly_rate;
ALTER TABLE users DROP COLUMN IF EXISTS employment_start_date;
ALTER TABLE users DROP COLUMN IF EXISTS national_insurance_no;
ALTER TABLE users DROP COLUMN IF EXISTS emergency_contact_name;
ALTER TABLE users DROP COLUMN IF EXISTS emergency_contact_phone;
ALTER TABLE users DROP COLUMN IF EXISTS own_vehicle;
ALTER TABLE users DROP COLUMN IF EXISTS own_car;
ALTER TABLE users DROP COLUMN IF EXISTS employee_number;
ALTER TABLE users DROP COLUMN IF EXISTS notes;

-- `is_active` is genuinely a property of the login, not the employment
-- record, so its index stays.
CREATE INDEX IF NOT EXISTS idx_users_is_active ON users(is_active);

-- 2. Add the fields carers was actually missing --------------------------------
ALTER TABLE carers ADD COLUMN IF NOT EXISTS employment_start_date   date;
ALTER TABLE carers ADD COLUMN IF NOT EXISTS national_insurance_no   text;
ALTER TABLE carers ADD COLUMN IF NOT EXISTS emergency_contact_name  text;
ALTER TABLE carers ADD COLUMN IF NOT EXISTS emergency_contact_phone text;
ALTER TABLE carers ADD COLUMN IF NOT EXISTS notes                   text;

DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'carers_hourly_rate_sane') THEN
    ALTER TABLE carers
      ADD CONSTRAINT carers_hourly_rate_sane
      CHECK (hourly_rate IS NULL OR (hourly_rate >= 0 AND hourly_rate <= 1000));
  END IF;
END $$;

-- An employee number must be unique within an agency when set, but plenty of
-- small agencies never use them — hence the partial index rather than NOT NULL.
CREATE UNIQUE INDEX IF NOT EXISTS idx_carers_employee_number_per_org
  ON carers(organisation_id, employee_number)
  WHERE employee_number IS NOT NULL;

CREATE INDEX IF NOT EXISTS idx_carers_employment_type ON carers(employment_type);

COMMENT ON TABLE carers IS
  'Employment record for a member of care staff. One row per users row that '
  'delivers care, joined by user_id. Every carer_id column in the schema '
  'references carers(id), never users(id).';
