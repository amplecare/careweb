-- =============================================================================
-- Migration 10 — Phase 3 staff HR fields on public.users
-- =============================================================================
--
-- Phase 3 calls for "full carer records — employment type, hourly rate,
-- address, DOB". `public.users` was built in Phase 1 as an auth mirror
-- (identity + role + branch) and carries none of that.
--
-- These live on `users` rather than a separate `staff` table because a carer
-- IS a user: they sign into the Carer App, they own visits and care notes via
-- `carer_id` foreign keys that already point at `users.id`, and RLS across
-- the schema is written against `users`. A parallel staff table would mean
-- every one of those joins gains a hop, and two rows to keep in step.
--
-- Every column is nullable. An agency invites a carer by email long before
-- payroll details exist, and a half-filled profile must never block a login.
-- Completeness is reported in the UI (an onboarding checklist), not enforced
-- by NOT NULL constraints that would break the invite flow.
--
-- All statements are idempotent so re-running is safe.
-- =============================================================================

-- Identity / personal ---------------------------------------------------------
ALTER TABLE users ADD COLUMN IF NOT EXISTS dob                     date;
ALTER TABLE users ADD COLUMN IF NOT EXISTS address                 text;

-- Employment ------------------------------------------------------------------
-- `employment_type` and `contract_type` are distinct on purpose:
--   employment_type = the working pattern (full time / part time / bank)
--   contract_type   = the legal contract, which lives per-document in
--                     `staff_contracts` and can change over time.
ALTER TABLE users ADD COLUMN IF NOT EXISTS employment_type         employment_type;
ALTER TABLE users ADD COLUMN IF NOT EXISTS hourly_rate             numeric(10, 2);
ALTER TABLE users ADD COLUMN IF NOT EXISTS employment_start_date   date;

-- UK payroll + safety ----------------------------------------------------------
-- NI number is needed for payroll (Phase 7) and is standard on a UK HR record.
ALTER TABLE users ADD COLUMN IF NOT EXISTS national_insurance_no   text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact_name  text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS emergency_contact_phone text;

-- Lone-worker context a coordinator needs at a glance when allocating visits.
ALTER TABLE users ADD COLUMN IF NOT EXISTS has_driving_licence     boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS has_vehicle             boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS notes                   text;

-- A negative hourly rate is always a data-entry error; the upper bound is a
-- sanity ceiling, not a business rule.
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'users_hourly_rate_sane'
  ) THEN
    ALTER TABLE users
      ADD CONSTRAINT users_hourly_rate_sane
      CHECK (hourly_rate IS NULL OR (hourly_rate >= 0 AND hourly_rate <= 1000));
  END IF;
END $$;

-- Indexes ----------------------------------------------------------------------
-- The staff list filters by employment type and sorts/filters active staff, so
-- both are worth an index once an agency has a few hundred carers.
CREATE INDEX IF NOT EXISTS idx_users_employment_type ON users(employment_type);
CREATE INDEX IF NOT EXISTS idx_users_is_active       ON users(is_active);

COMMENT ON COLUMN users.employment_type IS
  'Working pattern. The legal contract lives per-document in staff_contracts.';
COMMENT ON COLUMN users.hourly_rate IS
  'Base rate in GBP. Overtime and bank-holiday multipliers arrive in Phase 7.';
