-- =============================================================================
-- AmpleCare AI — Migration 1
-- Core foundation: ENUM types, organisations, branches, users, and the
-- get_user_organisation_id() helper used by every downstream RLS policy.
--
-- Conventions enforced here (and re-applied in migrations 2 & 3):
--   * id          uuid DEFAULT gen_random_uuid() PRIMARY KEY
--   * created_at  timestamptz NOT NULL DEFAULT now()
--   * organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE
--   * RLS enabled on every table
--   * Tenant isolation policy: organisation_id = get_user_organisation_id()
-- =============================================================================

-- gen_random_uuid() lives in pgcrypto. Supabase enables this by default but we
-- declare the dependency explicitly so a fresh database bootstraps cleanly.
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- =============================================================================
-- ENUM TYPES
-- The first block matches the explicit list in the prompt. The second block
-- covers every other status/category/type column referenced in productspec.md
-- so we never fall back to free-form text for known controlled vocabularies.
-- =============================================================================

CREATE TYPE subscription_tier AS ENUM ('basic', 'business', 'enterprise');
CREATE TYPE org_type AS ENUM ('domiciliary', 'supported_living', 'both');
CREATE TYPE user_role AS ENUM ('admin', 'manager', 'coordinator', 'carer', 'family');
CREATE TYPE employment_type AS ENUM ('full_time', 'part_time', 'bank', 'self_employed');
CREATE TYPE dbs_status AS ENUM ('pending', 'clear', 'barred', 'expired', 'renewal_in_progress');
CREATE TYPE visit_status AS ENUM ('scheduled', 'in_progress', 'completed', 'missed', 'cancelled');
CREATE TYPE visit_type AS ENUM (
  'personal_care', 'medication', 'domestic', 'social',
  'night_sit', 'waking_night', 'other'
);
CREATE TYPE care_plan_status AS ENUM ('draft', 'active', 'archived', 'under_review');
CREATE TYPE risk_level AS ENUM ('low', 'medium', 'high', 'very_high');
CREATE TYPE medication_outcome AS ENUM ('administered', 'refused', 'missed', 'not_required');
CREATE TYPE incident_status AS ENUM ('open', 'under_review', 'resolved', 'closed');
CREATE TYPE invoice_status AS ENUM ('draft', 'sent', 'paid', 'overdue', 'cancelled');
CREATE TYPE ai_job_status AS ENUM ('pending', 'processing', 'complete', 'failed');
CREATE TYPE alert_severity AS ENUM ('low', 'medium', 'high', 'critical');
CREATE TYPE connect_enquiry_status AS ENUM ('new', 'assigned', 'contacted', 'converted', 'closed');
CREATE TYPE connect_source AS ENUM (
  'organic', 'paid_search', 'paid_social',
  'social_worker', 'hospital', 'gp', 'partner'
);

-- Secondary enums (referenced as `enum` columns in productspec.md but not in the
-- explicit prompt list). Keep these in sync with types/global.ts as we go.
CREATE TYPE skill_level AS ENUM ('beginner', 'competent', 'advanced', 'expert');
CREATE TYPE dbs_check_type AS ENUM ('enhanced', 'standard', 'basic');
CREATE TYPE contract_type AS ENUM ('permanent', 'fixed_term', 'zero_hours', 'casual', 'agency');
CREATE TYPE disciplinary_type AS ENUM (
  'verbal_warning', 'written_warning', 'final_warning',
  'dismissal', 'capability', 'grievance'
);
CREATE TYPE day_of_week AS ENUM (
  'monday', 'tuesday', 'wednesday', 'thursday',
  'friday', 'saturday', 'sunday'
);
CREATE TYPE unavailability_reason AS ENUM (
  'sickness', 'holiday', 'training', 'personal', 'bereavement', 'other'
);
CREATE TYPE service_user_status AS ENUM ('active', 'on_hold', 'discharged', 'deceased');
CREATE TYPE care_gender_preference AS ENUM ('male', 'female', 'no_preference');
CREATE TYPE funding_type AS ENUM ('council', 'private', 'nhs', 'mixed', 'self_funded');
CREATE TYPE care_task_category AS ENUM (
  'personal_care', 'medication', 'meal_prep', 'domestic',
  'social', 'mobility', 'wellbeing', 'other'
);
CREATE TYPE risk_type AS ENUM (
  'falls', 'environmental', 'moving_handling', 'coshh',
  'medication', 'choking', 'fire', 'lone_working',
  'pressure_sore', 'nutrition', 'other'
);
CREATE TYPE risk_likelihood AS ENUM (
  'rare', 'unlikely', 'possible', 'likely', 'almost_certain'
);
CREATE TYPE risk_impact AS ENUM (
  'minor', 'moderate', 'major', 'severe', 'catastrophic'
);
CREATE TYPE recurrence_pattern AS ENUM (
  'daily', 'weekly', 'biweekly', 'monthly', 'custom'
);
CREATE TYPE shift_swap_status AS ENUM ('pending', 'approved', 'rejected', 'cancelled');
CREATE TYPE incident_category AS ENUM (
  'fall', 'medication_error', 'safeguarding', 'near_miss',
  'complaint', 'injury', 'behaviour', 'missing_person',
  'abuse', 'pressure_sore', 'other'
);
CREATE TYPE outcome_status AS ENUM (
  'not_started', 'in_progress', 'achieved', 'paused', 'discontinued'
);
CREATE TYPE maintenance_status AS ENUM ('open', 'in_progress', 'resolved', 'cancelled');
CREATE TYPE payment_method AS ENUM (
  'bank_transfer', 'card', 'direct_debit', 'cash', 'cheque', 'other'
);
CREATE TYPE billing_rate_type AS ENUM (
  'standard', 'weekend', 'bank_holiday', 'overnight', 'double_up', 'mileage'
);
CREATE TYPE xero_sync_status AS ENUM ('pending', 'success', 'failed');
CREATE TYPE ai_job_type AS ENUM (
  'care_plan_generation', 'risk_assessment_generation', 'voice_to_note',
  'compliance_monitor', 'smart_schedule', 'anomaly_detection',
  'family_update', 'reporting_query', 'invoice_anomaly',
  'wellbeing_monitor', 'onboarding_assistant', 'expiry_predictor'
);
CREATE TYPE alert_type AS ENUM (
  'late_visit', 'missed_visit', 'missed_medication', 'medication_refusal',
  'safeguarding_concern', 'dbs_expiry', 'training_expiry',
  'right_to_work_expiry', 'care_plan_review_due',
  'policy_acknowledgement_outstanding', 'compliance_score_drop',
  'invoice_overdue', 'incident_escalation', 'ai_anomaly'
);
CREATE TYPE referral_partner_type AS ENUM (
  'hospital', 'social_worker', 'gp', 'discharge_team',
  'community_nurse', 'local_authority', 'other'
);

-- =============================================================================
-- CORE TABLES — organisations, branches, users
-- =============================================================================

-- The tenant root. Every other table cascades from organisations.id.
-- registered_manager FK is added after `users` is created to break the cycle.
CREATE TABLE organisations (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  name                text          NOT NULL,
  org_type            org_type      NOT NULL DEFAULT 'domiciliary',
  phone               text,
  email               text,
  address             text,
  cqc_location_id     text,
  registered_manager  uuid,
  subscription_tier   subscription_tier NOT NULL DEFAULT 'basic',
  trial_ends_at       timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);

CREATE TABLE branches (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  name                text          NOT NULL,
  address             text,
  phone               text,
  cqc_location_id     text,
  is_main_branch      boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);

-- public.users mirrors auth.users 1:1. The id column is the auth user id so we
-- can resolve the signed-in user's organisation without a second lookup.
-- ON DELETE CASCADE — if a Supabase auth user is hard-deleted, their app row
-- and (via FK chains) everything they exclusively own is removed too.
CREATE TABLE users (
  id                  uuid          PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  branch_id           uuid          REFERENCES branches(id) ON DELETE SET NULL,
  email               text          NOT NULL UNIQUE,
  first_name          text,
  last_name           text,
  role                user_role     NOT NULL DEFAULT 'carer',
  phone               text,
  is_active           boolean       NOT NULL DEFAULT true,
  is_archive          boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);

-- Close the loop now that users exists.
ALTER TABLE organisations
  ADD CONSTRAINT organisations_registered_manager_fkey
  FOREIGN KEY (registered_manager) REFERENCES users(id) ON DELETE SET NULL;

-- -----------------------------------------------------------------------------
-- Indexes
-- -----------------------------------------------------------------------------

CREATE INDEX idx_organisations_created_at        ON organisations(created_at DESC);
CREATE INDEX idx_organisations_subscription_tier ON organisations(subscription_tier);
CREATE INDEX idx_organisations_registered_manager ON organisations(registered_manager);

CREATE INDEX idx_branches_organisation_id        ON branches(organisation_id);
CREATE INDEX idx_branches_created_at             ON branches(created_at DESC);

CREATE INDEX idx_users_organisation_id           ON users(organisation_id);
CREATE INDEX idx_users_branch_id                 ON users(branch_id);
CREATE INDEX idx_users_role                      ON users(role);
CREATE INDEX idx_users_email                     ON users(email);
CREATE INDEX idx_users_created_at                ON users(created_at DESC);

-- =============================================================================
-- HELPER FUNCTION — get_user_organisation_id()
--
-- SECURITY DEFINER + STABLE so it bypasses RLS on the users table (otherwise
-- the policy would recurse on itself). Used by every tenant-isolation policy
-- across migrations 2 and 3.
-- =============================================================================

CREATE OR REPLACE FUNCTION public.get_user_organisation_id()
RETURNS uuid
LANGUAGE sql
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT organisation_id FROM public.users WHERE id = auth.uid();
$$;

GRANT EXECUTE ON FUNCTION public.get_user_organisation_id() TO authenticated;

-- =============================================================================
-- ROW LEVEL SECURITY
-- =============================================================================

ALTER TABLE organisations ENABLE ROW LEVEL SECURITY;
ALTER TABLE branches      ENABLE ROW LEVEL SECURITY;
ALTER TABLE users         ENABLE ROW LEVEL SECURITY;

-- organisations: a signed-in user can only see their own org row.
CREATE POLICY tenant_isolation_organisations ON organisations
  FOR ALL TO authenticated
  USING      (id = public.get_user_organisation_id())
  WITH CHECK (id = public.get_user_organisation_id());

CREATE POLICY tenant_isolation_branches ON branches
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- users: see your own row (handles the very first request after signup, before
-- the org link is fully materialised) AND everyone in your org.
CREATE POLICY tenant_isolation_users ON users
  FOR ALL TO authenticated
  USING      (id = auth.uid() OR organisation_id = public.get_user_organisation_id())
  WITH CHECK (id = auth.uid() OR organisation_id = public.get_user_organisation_id());
