-- =============================================================================
-- AmpleCare AI — Migration 6
-- Onboarding columns on organisations.
--
-- Adds two nullable columns used exclusively by the post-signup wizard:
--
--   onboarding_completed_at — timestamptz. NULL until the wizard's final step
--                             flips it via `completeOnboarding()`. The signIn
--                             action checks this to decide whether to bounce
--                             new admins to /onboarding or /dashboard.
--
--   logo_url               — text. Public URL (or storage path) of the agency
--                             logo uploaded to the `avatars` bucket during the
--                             OrganisationDetails step. Optional — agencies
--                             can complete onboarding without one.
--
-- Both are nullable so existing rows (pre-Phase-1.5) keep working.
-- =============================================================================

ALTER TABLE organisations
  ADD COLUMN IF NOT EXISTS onboarding_completed_at timestamptz,
  ADD COLUMN IF NOT EXISTS logo_url                text;

CREATE INDEX IF NOT EXISTS idx_organisations_onboarding_completed_at
  ON organisations(onboarding_completed_at);

COMMENT ON COLUMN organisations.onboarding_completed_at IS
  'Timestamp the post-signup onboarding wizard was completed. NULL = still pending; the auth signIn action routes to /onboarding while this is null.';
COMMENT ON COLUMN organisations.logo_url IS
  'Logo image URL stored in the public avatars bucket. Path convention <org_id>/<org_id>/logo.<ext>.';
