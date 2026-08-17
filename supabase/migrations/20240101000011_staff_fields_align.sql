-- =============================================================================
-- Migration 11 — align the staff HR columns with the Phase 3 UI vocabulary
-- =============================================================================
--
-- Migration 10 added staff fields using names I chose (`has_vehicle`,
-- `has_driving_licence`). The Phase 3 staff UI — written earlier and still on
-- disk — speaks a different and better-established vocabulary for the same
-- facts: `employee_number`, `own_vehicle`, `own_car`.
--
-- Rather than translate between the two in the mapping layer forever (where
-- the mismatch would quietly rot), the database moves to the UI's names. The
-- forms are the contract a care coordinator actually sees.
--
--   has_vehicle          -> own_vehicle       (rename, keeps any data)
--   has_driving_licence  -> own_car           (rename, keeps any data)
--   employee_number                            (new)
--
-- Renames rather than drop/add so nothing is lost if rows already exist.
-- Idempotent: each step checks the current state first.
-- =============================================================================

DO $$
BEGIN
  -- has_vehicle -> own_vehicle
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'has_vehicle'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'own_vehicle'
  ) THEN
    ALTER TABLE users RENAME COLUMN has_vehicle TO own_vehicle;
  END IF;

  -- has_driving_licence -> own_car
  IF EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'has_driving_licence'
  ) AND NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'users' AND column_name = 'own_car'
  ) THEN
    ALTER TABLE users RENAME COLUMN has_driving_licence TO own_car;
  END IF;
END $$;

-- Present in both cases: fresh install (migration 10 ran, renames applied) and
-- a database where neither column ever existed.
ALTER TABLE users ADD COLUMN IF NOT EXISTS own_vehicle     boolean NOT NULL DEFAULT false;
ALTER TABLE users ADD COLUMN IF NOT EXISTS own_car         boolean NOT NULL DEFAULT false;

-- The agency's own payroll/HR reference for this person. Unique per
-- organisation when set — two carers sharing a staff number is always an
-- error, but plenty of small agencies never use them at all, hence nullable.
ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_number text;

CREATE UNIQUE INDEX IF NOT EXISTS idx_users_employee_number_per_org
  ON users(organisation_id, employee_number)
  WHERE employee_number IS NOT NULL;

COMMENT ON COLUMN users.employee_number IS
  'Agency-assigned staff reference. Unique within the organisation when set.';
COMMENT ON COLUMN users.own_vehicle IS
  'Has access to a vehicle for visits — drives travel-time and rota planning.';
COMMENT ON COLUMN users.own_car IS
  'Specifically a car, as opposed to a bike/moped. Used by rota matching.';
