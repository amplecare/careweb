-- =============================================================================
-- AmpleCare AI — Migration 2
-- Staff & HR, clients (service users), care delivery (visits, care plans,
-- risk assessments), and medication management.
--
-- Every table:
--   * has id uuid DEFAULT gen_random_uuid() PRIMARY KEY
--   * has created_at timestamptz NOT NULL DEFAULT now()
--   * has organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE
--     (denormalised onto child tables so RLS is a single check per query)
--   * has RLS enabled with a single tenant_isolation policy keyed on
--     get_user_organisation_id() (defined in migration 1)
--   * has indexes on organisation_id, all FKs, status columns, created_at
-- =============================================================================

-- =============================================================================
-- STAFF & HR
-- =============================================================================

-- carers — extends users with HR/employment fields. user_id is the FK back to
-- the auth/profile row in public.users; one carers row per user.
CREATE TABLE carers (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id             uuid          NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  employee_number     text,
  employment_type     employment_type NOT NULL DEFAULT 'part_time',
  hourly_rate         numeric(10,2),
  address             text,
  dob                 date,
  own_vehicle         boolean       NOT NULL DEFAULT false,
  own_car             boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_carers_organisation_id ON carers(organisation_id);
CREATE INDEX idx_carers_user_id         ON carers(user_id);
CREATE INDEX idx_carers_created_at      ON carers(created_at DESC);
ALTER TABLE carers ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_carers ON carers
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- carer_skills — competency matrix per carer.
CREATE TABLE carer_skills (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  skill_name          text          NOT NULL,
  skill_level         skill_level   NOT NULL DEFAULT 'competent',
  verified            boolean       NOT NULL DEFAULT false,
  verified_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_carer_skills_organisation_id ON carer_skills(organisation_id);
CREATE INDEX idx_carer_skills_carer_id        ON carer_skills(carer_id);
CREATE INDEX idx_carer_skills_verified_by     ON carer_skills(verified_by);
CREATE INDEX idx_carer_skills_skill_level     ON carer_skills(skill_level);
CREATE INDEX idx_carer_skills_created_at      ON carer_skills(created_at DESC);
ALTER TABLE carer_skills ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_carer_skills ON carer_skills
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- dbs_checks — Disclosure & Barring Service records, one per check.
CREATE TABLE dbs_checks (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id                uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  certificate_number      text,
  check_type              dbs_check_type NOT NULL DEFAULT 'enhanced',
  issued_date             date,
  expiry_date             date,
  status                  dbs_status    NOT NULL DEFAULT 'pending',
  document_url            text,
  update_service_enrolled boolean       NOT NULL DEFAULT false,
  last_checked_at         timestamptz,
  renewal_triggered_at    timestamptz,
  renewal_completed_at    timestamptz,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_dbs_checks_organisation_id ON dbs_checks(organisation_id);
CREATE INDEX idx_dbs_checks_carer_id        ON dbs_checks(carer_id);
CREATE INDEX idx_dbs_checks_status          ON dbs_checks(status);
CREATE INDEX idx_dbs_checks_expiry_date     ON dbs_checks(expiry_date);
CREATE INDEX idx_dbs_checks_created_at      ON dbs_checks(created_at DESC);
ALTER TABLE dbs_checks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_dbs_checks ON dbs_checks
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- right_to_work
CREATE TABLE right_to_work (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  document_type       text          NOT NULL,
  expiry_date         date,
  verified_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  document_url        text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_right_to_work_organisation_id ON right_to_work(organisation_id);
CREATE INDEX idx_right_to_work_carer_id        ON right_to_work(carer_id);
CREATE INDEX idx_right_to_work_verified_by     ON right_to_work(verified_by);
CREATE INDEX idx_right_to_work_expiry_date     ON right_to_work(expiry_date);
CREATE INDEX idx_right_to_work_created_at      ON right_to_work(created_at DESC);
ALTER TABLE right_to_work ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_right_to_work ON right_to_work
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- staff_contracts
CREATE TABLE staff_contracts (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  contract_type       contract_type NOT NULL DEFAULT 'permanent',
  hours_per_week      numeric(5,2),
  start_date          date,
  end_date            date,
  document_url        text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_staff_contracts_organisation_id ON staff_contracts(organisation_id);
CREATE INDEX idx_staff_contracts_carer_id        ON staff_contracts(carer_id);
CREATE INDEX idx_staff_contracts_contract_type   ON staff_contracts(contract_type);
CREATE INDEX idx_staff_contracts_created_at      ON staff_contracts(created_at DESC);
ALTER TABLE staff_contracts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_staff_contracts ON staff_contracts
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- staff_onboarding_checklists
CREATE TABLE staff_onboarding_checklists (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  item                text          NOT NULL,
  completed_at        timestamptz,
  completed_by        uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_staff_onboarding_organisation_id ON staff_onboarding_checklists(organisation_id);
CREATE INDEX idx_staff_onboarding_carer_id        ON staff_onboarding_checklists(carer_id);
CREATE INDEX idx_staff_onboarding_completed_by    ON staff_onboarding_checklists(completed_by);
CREATE INDEX idx_staff_onboarding_completed_at    ON staff_onboarding_checklists(completed_at);
CREATE INDEX idx_staff_onboarding_created_at      ON staff_onboarding_checklists(created_at DESC);
ALTER TABLE staff_onboarding_checklists ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_staff_onboarding ON staff_onboarding_checklists
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- disciplinary_records
CREATE TABLE disciplinary_records (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  type                disciplinary_type NOT NULL,
  date                date          NOT NULL,
  outcome             text,
  reviewed_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  confidential        boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_disciplinary_records_organisation_id ON disciplinary_records(organisation_id);
CREATE INDEX idx_disciplinary_records_carer_id        ON disciplinary_records(carer_id);
CREATE INDEX idx_disciplinary_records_reviewed_by     ON disciplinary_records(reviewed_by);
CREATE INDEX idx_disciplinary_records_type            ON disciplinary_records(type);
CREATE INDEX idx_disciplinary_records_created_at      ON disciplinary_records(created_at DESC);
ALTER TABLE disciplinary_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_disciplinary_records ON disciplinary_records
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- staff_mileage_expenses — FK to visits is deferred (visits table not yet
-- created). We add the constraint after visits is defined further down.
CREATE TABLE staff_mileage_expenses (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  visit_id            uuid,
  miles               numeric(10,2),
  amount              numeric(10,2),
  approved_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  paid_at             timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_staff_mileage_organisation_id ON staff_mileage_expenses(organisation_id);
CREATE INDEX idx_staff_mileage_carer_id        ON staff_mileage_expenses(carer_id);
CREATE INDEX idx_staff_mileage_visit_id        ON staff_mileage_expenses(visit_id);
CREATE INDEX idx_staff_mileage_approved_by     ON staff_mileage_expenses(approved_by);
CREATE INDEX idx_staff_mileage_paid_at         ON staff_mileage_expenses(paid_at);
CREATE INDEX idx_staff_mileage_created_at      ON staff_mileage_expenses(created_at DESC);
ALTER TABLE staff_mileage_expenses ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_staff_mileage ON staff_mileage_expenses
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- training_records
CREATE TABLE training_records (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  training_name       text          NOT NULL,
  provider            text,
  completed_at        timestamptz,
  expiry_date         date,
  mandatory           boolean       NOT NULL DEFAULT false,
  document_url        text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_training_records_organisation_id ON training_records(organisation_id);
CREATE INDEX idx_training_records_carer_id        ON training_records(carer_id);
CREATE INDEX idx_training_records_expiry_date     ON training_records(expiry_date);
CREATE INDEX idx_training_records_mandatory       ON training_records(mandatory);
CREATE INDEX idx_training_records_created_at      ON training_records(created_at DESC);
ALTER TABLE training_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_training_records ON training_records
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- supervisions
CREATE TABLE supervisions (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  supervisor_id       uuid          REFERENCES users(id) ON DELETE SET NULL,
  conducted_at        timestamptz,
  notes               text,
  next_due_at         date,
  signed_at           timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_supervisions_organisation_id ON supervisions(organisation_id);
CREATE INDEX idx_supervisions_carer_id        ON supervisions(carer_id);
CREATE INDEX idx_supervisions_supervisor_id   ON supervisions(supervisor_id);
CREATE INDEX idx_supervisions_next_due_at     ON supervisions(next_due_at);
CREATE INDEX idx_supervisions_created_at      ON supervisions(created_at DESC);
ALTER TABLE supervisions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_supervisions ON supervisions
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- staff_supervision_actions
CREATE TABLE staff_supervision_actions (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  supervision_id      uuid          NOT NULL REFERENCES supervisions(id) ON DELETE CASCADE,
  action_agreed       text          NOT NULL,
  due_date            date,
  completed_at        timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_supervision_actions_organisation_id ON staff_supervision_actions(organisation_id);
CREATE INDEX idx_supervision_actions_supervision_id  ON staff_supervision_actions(supervision_id);
CREATE INDEX idx_supervision_actions_due_date        ON staff_supervision_actions(due_date);
CREATE INDEX idx_supervision_actions_completed_at    ON staff_supervision_actions(completed_at);
CREATE INDEX idx_supervision_actions_created_at      ON staff_supervision_actions(created_at DESC);
ALTER TABLE staff_supervision_actions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_supervision_actions ON staff_supervision_actions
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- carer_availability
CREATE TABLE carer_availability (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  day_of_week         day_of_week   NOT NULL,
  start_time          time          NOT NULL,
  end_time            time          NOT NULL,
  effective_from      date          NOT NULL DEFAULT current_date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_carer_availability_organisation_id ON carer_availability(organisation_id);
CREATE INDEX idx_carer_availability_carer_id        ON carer_availability(carer_id);
CREATE INDEX idx_carer_availability_day_of_week     ON carer_availability(day_of_week);
CREATE INDEX idx_carer_availability_created_at      ON carer_availability(created_at DESC);
ALTER TABLE carer_availability ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_carer_availability ON carer_availability
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- carer_unavailability
CREATE TABLE carer_unavailability (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  reason              unavailability_reason NOT NULL,
  start_datetime      timestamptz   NOT NULL,
  end_datetime        timestamptz   NOT NULL,
  approved_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_carer_unavailability_organisation_id ON carer_unavailability(organisation_id);
CREATE INDEX idx_carer_unavailability_carer_id        ON carer_unavailability(carer_id);
CREATE INDEX idx_carer_unavailability_approved_by     ON carer_unavailability(approved_by);
CREATE INDEX idx_carer_unavailability_reason          ON carer_unavailability(reason);
CREATE INDEX idx_carer_unavailability_window          ON carer_unavailability(start_datetime, end_datetime);
CREATE INDEX idx_carer_unavailability_created_at      ON carer_unavailability(created_at DESC);
ALTER TABLE carer_unavailability ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_carer_unavailability ON carer_unavailability
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- CLIENTS (service users) + family
-- =============================================================================

-- service_users
-- key_safe_code: marked as sensitive (productspec calls out "encrypted"). For
-- now we store plain text; column-level encryption via pgsodium can be added
-- without changing callers since it operates at the storage layer.
CREATE TABLE service_users (
  id                       uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id          uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  branch_id                uuid          REFERENCES branches(id) ON DELETE SET NULL,
  first_name               text          NOT NULL,
  last_name                text          NOT NULL,
  dob                      date,
  address                  text,
  gp_name                  text,
  gp_phone                 text,
  primary_diagnosis        text,
  status                   service_user_status NOT NULL DEFAULT 'active',
  preferred_carer_gender   care_gender_preference NOT NULL DEFAULT 'no_preference',
  funding_type             funding_type  NOT NULL DEFAULT 'private',
  key_safe_code            text,
  photo_url                text,
  created_at               timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_service_users_organisation_id ON service_users(organisation_id);
CREATE INDEX idx_service_users_branch_id       ON service_users(branch_id);
CREATE INDEX idx_service_users_status          ON service_users(status);
CREATE INDEX idx_service_users_funding_type    ON service_users(funding_type);
CREATE INDEX idx_service_users_created_at      ON service_users(created_at DESC);
ALTER TABLE service_users ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_service_users ON service_users
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- service_user_contacts
CREATE TABLE service_user_contacts (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  full_name           text          NOT NULL,
  relationship        text,
  phone               text,
  email               text,
  is_nok              boolean       NOT NULL DEFAULT false,
  has_portal_access   boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_service_user_contacts_organisation_id ON service_user_contacts(organisation_id);
CREATE INDEX idx_service_user_contacts_service_user_id ON service_user_contacts(service_user_id);
CREATE INDEX idx_service_user_contacts_is_nok          ON service_user_contacts(is_nok);
CREATE INDEX idx_service_user_contacts_created_at      ON service_user_contacts(created_at DESC);
ALTER TABLE service_user_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_service_user_contacts ON service_user_contacts
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- family_members
CREATE TABLE family_members (
  id                          uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id             uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id             uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  full_name                   text          NOT NULL,
  relationship                text,
  email                       text,
  phone                       text,
  portal_access               boolean       NOT NULL DEFAULT false,
  notification_preferences    jsonb         NOT NULL DEFAULT '{}'::jsonb,
  created_at                  timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_family_members_organisation_id ON family_members(organisation_id);
CREATE INDEX idx_family_members_service_user_id ON family_members(service_user_id);
CREATE INDEX idx_family_members_email           ON family_members(email);
CREATE INDEX idx_family_members_created_at      ON family_members(created_at DESC);
ALTER TABLE family_members ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_family_members ON family_members
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- family_messages — direction-agnostic; from_id/to_id can each be a user or
-- family_member, resolved at the app layer.
CREATE TABLE family_messages (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  from_id             uuid          NOT NULL,
  to_id               uuid          NOT NULL,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  message             text          NOT NULL,
  read_at             timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_family_messages_organisation_id ON family_messages(organisation_id);
CREATE INDEX idx_family_messages_service_user_id ON family_messages(service_user_id);
CREATE INDEX idx_family_messages_from_id         ON family_messages(from_id);
CREATE INDEX idx_family_messages_to_id           ON family_messages(to_id);
CREATE INDEX idx_family_messages_read_at         ON family_messages(read_at);
CREATE INDEX idx_family_messages_created_at      ON family_messages(created_at DESC);
ALTER TABLE family_messages ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_family_messages ON family_messages
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- family_portal_sessions
CREATE TABLE family_portal_sessions (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  family_member_id    uuid          NOT NULL REFERENCES family_members(id) ON DELETE CASCADE,
  login_at            timestamptz   NOT NULL DEFAULT now(),
  last_active         timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_family_portal_sessions_organisation_id ON family_portal_sessions(organisation_id);
CREATE INDEX idx_family_portal_sessions_family_member   ON family_portal_sessions(family_member_id);
CREATE INDEX idx_family_portal_sessions_login_at        ON family_portal_sessions(login_at DESC);
CREATE INDEX idx_family_portal_sessions_created_at      ON family_portal_sessions(created_at DESC);
ALTER TABLE family_portal_sessions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_family_portal_sessions ON family_portal_sessions
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- CARE DELIVERY
-- =============================================================================

-- care_plans
CREATE TABLE care_plans (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  created_by          uuid          REFERENCES users(id) ON DELETE SET NULL,
  version             integer       NOT NULL DEFAULT 1,
  title               text          NOT NULL,
  summary             text,
  support_level       text,
  last_reviewed_at    date,
  reviewed_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  approved_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  status              care_plan_status NOT NULL DEFAULT 'draft',
  ai_generated        boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_care_plans_organisation_id   ON care_plans(organisation_id);
CREATE INDEX idx_care_plans_service_user_id   ON care_plans(service_user_id);
CREATE INDEX idx_care_plans_created_by        ON care_plans(created_by);
CREATE INDEX idx_care_plans_reviewed_by       ON care_plans(reviewed_by);
CREATE INDEX idx_care_plans_approved_by       ON care_plans(approved_by);
CREATE INDEX idx_care_plans_status            ON care_plans(status);
CREATE INDEX idx_care_plans_created_at        ON care_plans(created_at DESC);
ALTER TABLE care_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_care_plans ON care_plans
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- care_plan_tasks — guide_notes is the count of attached guidance notes
-- (productspec types it as int; we keep it as an integer counter).
CREATE TABLE care_plan_tasks (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  care_plan_id        uuid          NOT NULL REFERENCES care_plans(id) ON DELETE CASCADE,
  title               text          NOT NULL,
  description         text,
  category            care_task_category NOT NULL DEFAULT 'personal_care',
  frequency           text,
  guide_notes         integer       NOT NULL DEFAULT 0,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_care_plan_tasks_organisation_id ON care_plan_tasks(organisation_id);
CREATE INDEX idx_care_plan_tasks_care_plan_id    ON care_plan_tasks(care_plan_id);
CREATE INDEX idx_care_plan_tasks_category        ON care_plan_tasks(category);
CREATE INDEX idx_care_plan_tasks_created_at      ON care_plan_tasks(created_at DESC);
ALTER TABLE care_plan_tasks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_care_plan_tasks ON care_plan_tasks
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- risk_assessments
-- level is the derived overall risk (likelihood × impact) — managers may also
-- override it manually; we don't recompute server-side automatically.
CREATE TABLE risk_assessments (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  risk_type           risk_type     NOT NULL,
  description         text          NOT NULL,
  likelihood          risk_likelihood NOT NULL,
  impact              risk_impact   NOT NULL,
  level               risk_level    NOT NULL DEFAULT 'low',
  control_measures    text,
  reviewed_at         date,
  reviewed_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  ai_generated        boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_risk_assessments_organisation_id ON risk_assessments(organisation_id);
CREATE INDEX idx_risk_assessments_service_user_id ON risk_assessments(service_user_id);
CREATE INDEX idx_risk_assessments_reviewed_by     ON risk_assessments(reviewed_by);
CREATE INDEX idx_risk_assessments_risk_type       ON risk_assessments(risk_type);
CREATE INDEX idx_risk_assessments_level           ON risk_assessments(level);
CREATE INDEX idx_risk_assessments_created_at      ON risk_assessments(created_at DESC);
ALTER TABLE risk_assessments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_risk_assessments ON risk_assessments
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- visits
CREATE TABLE visits (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id         uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  carer_id                uuid          REFERENCES carers(id) ON DELETE SET NULL,
  scheduled_start         timestamptz   NOT NULL,
  scheduled_end           timestamptz   NOT NULL,
  actual_start            timestamptz,
  actual_end              timestamptz,
  status                  visit_status  NOT NULL DEFAULT 'scheduled',
  visit_type              visit_type    NOT NULL DEFAULT 'personal_care',
  check_in_lat            numeric(10,6),
  check_in_lng            numeric(10,6),
  check_out_lat           numeric(10,6),
  check_out_lng           numeric(10,6),
  distance_from_client    numeric(10,2),
  cancellation_reason     text,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visits_organisation_id ON visits(organisation_id);
CREATE INDEX idx_visits_service_user_id ON visits(service_user_id);
CREATE INDEX idx_visits_carer_id        ON visits(carer_id);
CREATE INDEX idx_visits_status          ON visits(status);
CREATE INDEX idx_visits_visit_type      ON visits(visit_type);
CREATE INDEX idx_visits_scheduled_start ON visits(scheduled_start);
CREATE INDEX idx_visits_created_at      ON visits(created_at DESC);
ALTER TABLE visits ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visits ON visits
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- Backfill the deferred FK from staff_mileage_expenses → visits.
ALTER TABLE staff_mileage_expenses
  ADD CONSTRAINT staff_mileage_expenses_visit_id_fkey
  FOREIGN KEY (visit_id) REFERENCES visits(id) ON DELETE SET NULL;

-- visit_recurrences
CREATE TABLE visit_recurrences (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  carer_id            uuid          REFERENCES carers(id) ON DELETE SET NULL,
  pattern             recurrence_pattern NOT NULL DEFAULT 'weekly',
  start_date          date          NOT NULL,
  end_date            date,
  duration_mins       integer       NOT NULL DEFAULT 30,
  visit_type          visit_type    NOT NULL DEFAULT 'personal_care',
  effective_from      date          NOT NULL DEFAULT current_date,
  effective_to        date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_recurrences_organisation_id ON visit_recurrences(organisation_id);
CREATE INDEX idx_visit_recurrences_service_user_id ON visit_recurrences(service_user_id);
CREATE INDEX idx_visit_recurrences_carer_id        ON visit_recurrences(carer_id);
CREATE INDEX idx_visit_recurrences_pattern         ON visit_recurrences(pattern);
CREATE INDEX idx_visit_recurrences_visit_type      ON visit_recurrences(visit_type);
CREATE INDEX idx_visit_recurrences_created_at      ON visit_recurrences(created_at DESC);
ALTER TABLE visit_recurrences ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visit_recurrences ON visit_recurrences
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- visit_notes — concerns/flags are jsonb (AI flagging output: falls, pain, etc.)
CREATE TABLE visit_notes (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  visit_id            uuid          NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  carer_id            uuid          REFERENCES carers(id) ON DELETE SET NULL,
  note_text           text          NOT NULL,
  ai_transcribed      boolean       NOT NULL DEFAULT false,
  concerns            jsonb         NOT NULL DEFAULT '[]'::jsonb,
  flags               jsonb         NOT NULL DEFAULT '[]'::jsonb,
  is_active           boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_notes_organisation_id ON visit_notes(organisation_id);
CREATE INDEX idx_visit_notes_visit_id        ON visit_notes(visit_id);
CREATE INDEX idx_visit_notes_carer_id        ON visit_notes(carer_id);
CREATE INDEX idx_visit_notes_is_active       ON visit_notes(is_active);
CREATE INDEX idx_visit_notes_created_at      ON visit_notes(created_at DESC);
ALTER TABLE visit_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visit_notes ON visit_notes
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- visit_task_completions — joins a visit to a care_plan_task it satisfied.
CREATE TABLE visit_task_completions (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  visit_id            uuid          NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  task_id             uuid          NOT NULL REFERENCES care_plan_tasks(id) ON DELETE CASCADE,
  completed           boolean       NOT NULL DEFAULT false,
  notes               text,
  completed_at        timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_task_completions_organisation_id ON visit_task_completions(organisation_id);
CREATE INDEX idx_visit_task_completions_visit_id        ON visit_task_completions(visit_id);
CREATE INDEX idx_visit_task_completions_task_id         ON visit_task_completions(task_id);
CREATE INDEX idx_visit_task_completions_completed       ON visit_task_completions(completed);
CREATE INDEX idx_visit_task_completions_created_at      ON visit_task_completions(created_at DESC);
ALTER TABLE visit_task_completions ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visit_task_completions ON visit_task_completions
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- visit_attachments
CREATE TABLE visit_attachments (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  visit_id            uuid          NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  carer_id            uuid          REFERENCES carers(id) ON DELETE SET NULL,
  file_url            text          NOT NULL,
  file_type           text,
  caption             text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_attachments_organisation_id ON visit_attachments(organisation_id);
CREATE INDEX idx_visit_attachments_visit_id        ON visit_attachments(visit_id);
CREATE INDEX idx_visit_attachments_carer_id        ON visit_attachments(carer_id);
CREATE INDEX idx_visit_attachments_created_at      ON visit_attachments(created_at DESC);
ALTER TABLE visit_attachments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visit_attachments ON visit_attachments
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- visit_travel_time
CREATE TABLE visit_travel_time (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  visit_id            uuid          NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  carer_id            uuid          REFERENCES carers(id) ON DELETE SET NULL,
  estimated_minutes   integer,
  actual_minutes      integer,
  distance_km         numeric(10,2),
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_visit_travel_time_organisation_id ON visit_travel_time(organisation_id);
CREATE INDEX idx_visit_travel_time_visit_id        ON visit_travel_time(visit_id);
CREATE INDEX idx_visit_travel_time_carer_id        ON visit_travel_time(carer_id);
CREATE INDEX idx_visit_travel_time_created_at      ON visit_travel_time(created_at DESC);
ALTER TABLE visit_travel_time ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_visit_travel_time ON visit_travel_time
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- rota_templates
CREATE TABLE rota_templates (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  name                text          NOT NULL,
  pattern             jsonb         NOT NULL DEFAULT '{}'::jsonb,
  created_by          uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_rota_templates_organisation_id ON rota_templates(organisation_id);
CREATE INDEX idx_rota_templates_service_user_id ON rota_templates(service_user_id);
CREATE INDEX idx_rota_templates_created_by      ON rota_templates(created_by);
CREATE INDEX idx_rota_templates_created_at      ON rota_templates(created_at DESC);
ALTER TABLE rota_templates ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_rota_templates ON rota_templates
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- shift_swaps
CREATE TABLE shift_swaps (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  visit_id            uuid          NOT NULL REFERENCES visits(id) ON DELETE CASCADE,
  requested_by        uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  requested_to        uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  status              shift_swap_status NOT NULL DEFAULT 'pending',
  approved_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_shift_swaps_organisation_id ON shift_swaps(organisation_id);
CREATE INDEX idx_shift_swaps_visit_id        ON shift_swaps(visit_id);
CREATE INDEX idx_shift_swaps_requested_by    ON shift_swaps(requested_by);
CREATE INDEX idx_shift_swaps_requested_to    ON shift_swaps(requested_to);
CREATE INDEX idx_shift_swaps_approved_by     ON shift_swaps(approved_by);
CREATE INDEX idx_shift_swaps_status          ON shift_swaps(status);
CREATE INDEX idx_shift_swaps_created_at      ON shift_swaps(created_at DESC);
ALTER TABLE shift_swaps ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_shift_swaps ON shift_swaps
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- MEDICATION (eMAR) — Business + Enterprise gated at app/feature-flag layer
-- =============================================================================

-- medications
CREATE TABLE medications (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id         uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  medication_name         text          NOT NULL,
  generic_name            text,
  prescribed_by           text,
  dose                    text,
  route                   text,
  form                    text,
  is_prn                  boolean       NOT NULL DEFAULT false,
  start_date              date,
  end_date                date,
  is_active               boolean       NOT NULL DEFAULT true,
  storage_instructions    text,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_medications_organisation_id ON medications(organisation_id);
CREATE INDEX idx_medications_service_user_id ON medications(service_user_id);
CREATE INDEX idx_medications_is_prn          ON medications(is_prn);
CREATE INDEX idx_medications_is_active       ON medications(is_active);
CREATE INDEX idx_medications_created_at      ON medications(created_at DESC);
ALTER TABLE medications ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_medications ON medications
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- medication_schedules
CREATE TABLE medication_schedules (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  medication_id           uuid          NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  time_of_day             time          NOT NULL,
  days_of_week            jsonb         NOT NULL DEFAULT '[]'::jsonb,
  with_food               boolean       NOT NULL DEFAULT false,
  special_instructions    text,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_medication_schedules_organisation_id ON medication_schedules(organisation_id);
CREATE INDEX idx_medication_schedules_medication_id   ON medication_schedules(medication_id);
CREATE INDEX idx_medication_schedules_time_of_day     ON medication_schedules(time_of_day);
CREATE INDEX idx_medication_schedules_created_at      ON medication_schedules(created_at DESC);
ALTER TABLE medication_schedules ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_medication_schedules ON medication_schedules
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- medication_administrations
CREATE TABLE medication_administrations (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  medication_id           uuid          NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  visit_id                uuid          REFERENCES visits(id) ON DELETE SET NULL,
  administered_at         timestamptz,
  scheduled_time          time,
  administered_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  outcome                 medication_outcome NOT NULL DEFAULT 'administered',
  refusal_reason          text,
  notes                   text,
  witnessed_by            uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_med_admins_organisation_id ON medication_administrations(organisation_id);
CREATE INDEX idx_med_admins_medication_id   ON medication_administrations(medication_id);
CREATE INDEX idx_med_admins_visit_id        ON medication_administrations(visit_id);
CREATE INDEX idx_med_admins_administered_by ON medication_administrations(administered_by);
CREATE INDEX idx_med_admins_witnessed_by    ON medication_administrations(witnessed_by);
CREATE INDEX idx_med_admins_outcome         ON medication_administrations(outcome);
CREATE INDEX idx_med_admins_administered_at ON medication_administrations(administered_at);
CREATE INDEX idx_med_admins_created_at      ON medication_administrations(created_at DESC);
ALTER TABLE medication_administrations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_med_admins ON medication_administrations
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- medication_refusals
CREATE TABLE medication_refusals (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  medication_admin_id     uuid          NOT NULL REFERENCES medication_administrations(id) ON DELETE CASCADE,
  reason                  text,
  carer_id                uuid          REFERENCES carers(id) ON DELETE SET NULL,
  reported_to             uuid          REFERENCES users(id) ON DELETE SET NULL,
  escalated               boolean       NOT NULL DEFAULT false,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_med_refusals_organisation_id     ON medication_refusals(organisation_id);
CREATE INDEX idx_med_refusals_medication_admin_id ON medication_refusals(medication_admin_id);
CREATE INDEX idx_med_refusals_carer_id            ON medication_refusals(carer_id);
CREATE INDEX idx_med_refusals_reported_to         ON medication_refusals(reported_to);
CREATE INDEX idx_med_refusals_escalated           ON medication_refusals(escalated);
CREATE INDEX idx_med_refusals_created_at          ON medication_refusals(created_at DESC);
ALTER TABLE medication_refusals ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_med_refusals ON medication_refusals
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- prn_requests
CREATE TABLE prn_requests (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  medication_id           uuid          NOT NULL REFERENCES medications(id) ON DELETE CASCADE,
  service_user_id         uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  requested_by            uuid          REFERENCES users(id) ON DELETE SET NULL,
  reason                  text,
  administered_at         timestamptz,
  outcome                 text,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_prn_requests_organisation_id ON prn_requests(organisation_id);
CREATE INDEX idx_prn_requests_medication_id   ON prn_requests(medication_id);
CREATE INDEX idx_prn_requests_service_user_id ON prn_requests(service_user_id);
CREATE INDEX idx_prn_requests_requested_by    ON prn_requests(requested_by);
CREATE INDEX idx_prn_requests_administered_at ON prn_requests(administered_at);
CREATE INDEX idx_prn_requests_created_at      ON prn_requests(created_at DESC);
ALTER TABLE prn_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_prn_requests ON prn_requests
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- pharmacy_contacts
CREATE TABLE pharmacy_contacts (
  id                      uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id         uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id         uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  pharmacy_name           text          NOT NULL,
  phone                   text,
  address                 text,
  dispensing_notes        text,
  created_at              timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_pharmacy_contacts_organisation_id ON pharmacy_contacts(organisation_id);
CREATE INDEX idx_pharmacy_contacts_service_user_id ON pharmacy_contacts(service_user_id);
CREATE INDEX idx_pharmacy_contacts_created_at      ON pharmacy_contacts(created_at DESC);
ALTER TABLE pharmacy_contacts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_pharmacy_contacts ON pharmacy_contacts
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());
