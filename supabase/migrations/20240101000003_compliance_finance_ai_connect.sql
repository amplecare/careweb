-- =============================================================================
-- AmpleCare AI — Migration 3
-- Compliance (incidents, policies, DoLS, CQC evidence), supported living
-- (outcomes, tenancies, behaviour), finance (invoices, payroll, Xero),
-- AI infrastructure (ai_jobs, audit_logs), alerts engine, generic stores
-- (documents, tags, webhooks), and Homecareconnect.co.uk tables.
--
-- Ends with:
--   * Trigger: auto-create connect_agency_profiles when a new organisation is inserted
--   * Trigger: auto-write audit_logs entries for visits, care_plans,
--              medication_administrations, incidents
--   * Function: get_organisation_compliance_score(uuid) — Phase 6 placeholder
--   * Function: get_user_organisation_id() — re-affirmed for completeness
-- =============================================================================

-- =============================================================================
-- COMPLIANCE
-- =============================================================================

-- incidents
CREATE TABLE incidents (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          REFERENCES service_users(id) ON DELETE SET NULL,
  reported_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  category            incident_category NOT NULL,
  description         text          NOT NULL,
  is_safeguarding     boolean       NOT NULL DEFAULT false,
  is_reportable       boolean       NOT NULL DEFAULT false,
  immediate_action    text,
  assigned_to         uuid          REFERENCES users(id) ON DELETE SET NULL,
  status              incident_status NOT NULL DEFAULT 'open',
  resolved_at         timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_incidents_organisation_id ON incidents(organisation_id);
CREATE INDEX idx_incidents_service_user_id ON incidents(service_user_id);
CREATE INDEX idx_incidents_reported_by     ON incidents(reported_by);
CREATE INDEX idx_incidents_assigned_to     ON incidents(assigned_to);
CREATE INDEX idx_incidents_category        ON incidents(category);
CREATE INDEX idx_incidents_status          ON incidents(status);
CREATE INDEX idx_incidents_is_safeguarding ON incidents(is_safeguarding);
CREATE INDEX idx_incidents_created_at      ON incidents(created_at DESC);
ALTER TABLE incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_incidents ON incidents
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- policies — 170+ CQC-aligned policies live here, scoped per org.
CREATE TABLE policies (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  title               text          NOT NULL,
  category            text,
  body                text          NOT NULL,
  version             integer       NOT NULL DEFAULT 1,
  reviewed_at         date,
  next_review_date    date,
  is_active           boolean       NOT NULL DEFAULT true,
  last_updated_at     timestamptz   NOT NULL DEFAULT now(),
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_policies_organisation_id   ON policies(organisation_id);
CREATE INDEX idx_policies_is_active         ON policies(is_active);
CREATE INDEX idx_policies_category          ON policies(category);
CREATE INDEX idx_policies_next_review_date  ON policies(next_review_date);
CREATE INDEX idx_policies_created_at        ON policies(created_at DESC);
ALTER TABLE policies ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policies ON policies
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- policy_acknowledgements
CREATE TABLE policy_acknowledgements (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  policy_id           uuid          NOT NULL REFERENCES policies(id) ON DELETE CASCADE,
  user_id             uuid          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  acknowledged_at     timestamptz,
  is_active           boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_policy_ack_organisation_id ON policy_acknowledgements(organisation_id);
CREATE INDEX idx_policy_ack_policy_id       ON policy_acknowledgements(policy_id);
CREATE INDEX idx_policy_ack_user_id         ON policy_acknowledgements(user_id);
CREATE INDEX idx_policy_ack_is_active       ON policy_acknowledgements(is_active);
CREATE INDEX idx_policy_ack_created_at      ON policy_acknowledgements(created_at DESC);
ALTER TABLE policy_acknowledgements ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_policy_ack ON policy_acknowledgements
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- cqc_inspection_evidence
CREATE TABLE cqc_inspection_evidence (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  evidence_type       text          NOT NULL,
  document_url        text,
  linked_policy_id    uuid          REFERENCES policies(id) ON DELETE SET NULL,
  added_by            uuid          REFERENCES users(id) ON DELETE SET NULL,
  inspection_ready    boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_cqc_evidence_organisation_id ON cqc_inspection_evidence(organisation_id);
CREATE INDEX idx_cqc_evidence_linked_policy   ON cqc_inspection_evidence(linked_policy_id);
CREATE INDEX idx_cqc_evidence_added_by        ON cqc_inspection_evidence(added_by);
CREATE INDEX idx_cqc_evidence_inspection_ready ON cqc_inspection_evidence(inspection_ready);
CREATE INDEX idx_cqc_evidence_created_at      ON cqc_inspection_evidence(created_at DESC);
ALTER TABLE cqc_inspection_evidence ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_cqc_evidence ON cqc_inspection_evidence
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- compliance_scores — daily snapshots feed the live compliance health meter.
CREATE TABLE compliance_scores (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  score               numeric(5,2)  NOT NULL,
  calculated_at       timestamptz   NOT NULL DEFAULT now(),
  breakdown           jsonb         NOT NULL DEFAULT '{}'::jsonb,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_compliance_scores_organisation_id ON compliance_scores(organisation_id);
CREATE INDEX idx_compliance_scores_calculated_at   ON compliance_scores(calculated_at DESC);
CREATE INDEX idx_compliance_scores_created_at      ON compliance_scores(created_at DESC);
ALTER TABLE compliance_scores ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_compliance_scores ON compliance_scores
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- dols_authorisations
CREATE TABLE dols_authorisations (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  granted_by          text,
  start_date          date,
  expiry_date         date,
  court_order_ref     text,
  mca_assessment_url  text,
  renewal_alert_date  date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_dols_organisation_id    ON dols_authorisations(organisation_id);
CREATE INDEX idx_dols_service_user_id    ON dols_authorisations(service_user_id);
CREATE INDEX idx_dols_expiry_date        ON dols_authorisations(expiry_date);
CREATE INDEX idx_dols_renewal_alert_date ON dols_authorisations(renewal_alert_date);
CREATE INDEX idx_dols_created_at         ON dols_authorisations(created_at DESC);
ALTER TABLE dols_authorisations ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_dols ON dols_authorisations
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- SUPPORTED LIVING
-- =============================================================================

-- outcomes
CREATE TABLE outcomes (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  goal                text          NOT NULL,
  target              text,
  review_date         date,
  status              outcome_status NOT NULL DEFAULT 'not_started',
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_outcomes_organisation_id ON outcomes(organisation_id);
CREATE INDEX idx_outcomes_service_user_id ON outcomes(service_user_id);
CREATE INDEX idx_outcomes_status          ON outcomes(status);
CREATE INDEX idx_outcomes_review_date     ON outcomes(review_date);
CREATE INDEX idx_outcomes_created_at      ON outcomes(created_at DESC);
ALTER TABLE outcomes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_outcomes ON outcomes
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- outcome_progress_logs
CREATE TABLE outcome_progress_logs (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  outcome_id          uuid          NOT NULL REFERENCES outcomes(id) ON DELETE CASCADE,
  noted_by            uuid          REFERENCES users(id) ON DELETE SET NULL,
  progress_note       text          NOT NULL,
  evidence_url        text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_outcome_progress_organisation_id ON outcome_progress_logs(organisation_id);
CREATE INDEX idx_outcome_progress_outcome_id      ON outcome_progress_logs(outcome_id);
CREATE INDEX idx_outcome_progress_noted_by        ON outcome_progress_logs(noted_by);
CREATE INDEX idx_outcome_progress_created_at      ON outcome_progress_logs(created_at DESC);
ALTER TABLE outcome_progress_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_outcome_progress ON outcome_progress_logs
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- tenancies
CREATE TABLE tenancies (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  property_address    text          NOT NULL,
  rent_amount         numeric(10,2),
  tenancy_start       date,
  tenancy_end         date,
  landlord_name       text,
  landlord_contact    text,
  agreement_url       text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_tenancies_organisation_id ON tenancies(organisation_id);
CREATE INDEX idx_tenancies_service_user_id ON tenancies(service_user_id);
CREATE INDEX idx_tenancies_tenancy_end     ON tenancies(tenancy_end);
CREATE INDEX idx_tenancies_created_at      ON tenancies(created_at DESC);
ALTER TABLE tenancies ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_tenancies ON tenancies
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- maintenance_requests
CREATE TABLE maintenance_requests (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  tenancy_id          uuid          NOT NULL REFERENCES tenancies(id) ON DELETE CASCADE,
  reported_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  description         text          NOT NULL,
  status              maintenance_status NOT NULL DEFAULT 'open',
  resolved_at         timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_maintenance_organisation_id ON maintenance_requests(organisation_id);
CREATE INDEX idx_maintenance_tenancy_id      ON maintenance_requests(tenancy_id);
CREATE INDEX idx_maintenance_reported_by     ON maintenance_requests(reported_by);
CREATE INDEX idx_maintenance_status          ON maintenance_requests(status);
CREATE INDEX idx_maintenance_created_at      ON maintenance_requests(created_at DESC);
ALTER TABLE maintenance_requests ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_maintenance ON maintenance_requests
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- behaviour_support_plans
CREATE TABLE behaviour_support_plans (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  created_by          uuid          REFERENCES users(id) ON DELETE SET NULL,
  triggers            text,
  strategies          text,
  review_date         date,
  approved_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_bsp_organisation_id ON behaviour_support_plans(organisation_id);
CREATE INDEX idx_bsp_service_user_id ON behaviour_support_plans(service_user_id);
CREATE INDEX idx_bsp_created_by      ON behaviour_support_plans(created_by);
CREATE INDEX idx_bsp_approved_by     ON behaviour_support_plans(approved_by);
CREATE INDEX idx_bsp_review_date     ON behaviour_support_plans(review_date);
CREATE INDEX idx_bsp_created_at      ON behaviour_support_plans(created_at DESC);
ALTER TABLE behaviour_support_plans ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_bsp ON behaviour_support_plans
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- behaviour_incidents
CREATE TABLE behaviour_incidents (
  id                          uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id             uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  behaviour_support_plan_id   uuid          NOT NULL REFERENCES behaviour_support_plans(id) ON DELETE CASCADE,
  carer_id                    uuid          REFERENCES carers(id) ON DELETE SET NULL,
  antecedent                  text,
  response                    text,
  outcome                     text,
  created_at                  timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_behaviour_incidents_organisation_id ON behaviour_incidents(organisation_id);
CREATE INDEX idx_behaviour_incidents_bsp_id          ON behaviour_incidents(behaviour_support_plan_id);
CREATE INDEX idx_behaviour_incidents_carer_id        ON behaviour_incidents(carer_id);
CREATE INDEX idx_behaviour_incidents_created_at      ON behaviour_incidents(created_at DESC);
ALTER TABLE behaviour_incidents ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_behaviour_incidents ON behaviour_incidents
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- FINANCE
-- =============================================================================

-- invoices
CREATE TABLE invoices (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  service_user_id     uuid          NOT NULL REFERENCES service_users(id) ON DELETE CASCADE,
  invoice_number      text          NOT NULL,
  period_start        date          NOT NULL,
  period_end          date          NOT NULL,
  total_amount        numeric(12,2) NOT NULL DEFAULT 0,
  status              invoice_status NOT NULL DEFAULT 'draft',
  due_date            date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_invoices_organisation_id ON invoices(organisation_id);
CREATE INDEX idx_invoices_service_user_id ON invoices(service_user_id);
CREATE INDEX idx_invoices_status          ON invoices(status);
CREATE INDEX idx_invoices_due_date        ON invoices(due_date);
CREATE INDEX idx_invoices_invoice_number  ON invoices(invoice_number);
CREATE INDEX idx_invoices_created_at      ON invoices(created_at DESC);
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_invoices ON invoices
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- invoice_line_items
CREATE TABLE invoice_line_items (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  invoice_id          uuid          NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  visit_id            uuid          REFERENCES visits(id) ON DELETE SET NULL,
  description         text          NOT NULL,
  unit_price          numeric(12,2) NOT NULL DEFAULT 0,
  quantity            numeric(10,2) NOT NULL DEFAULT 1,
  line_total          numeric(12,2) NOT NULL DEFAULT 0,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_invoice_lines_organisation_id ON invoice_line_items(organisation_id);
CREATE INDEX idx_invoice_lines_invoice_id      ON invoice_line_items(invoice_id);
CREATE INDEX idx_invoice_lines_visit_id        ON invoice_line_items(visit_id);
CREATE INDEX idx_invoice_lines_created_at      ON invoice_line_items(created_at DESC);
ALTER TABLE invoice_line_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_invoice_lines ON invoice_line_items
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- credit_notes
CREATE TABLE credit_notes (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  invoice_id          uuid          NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  reason              text,
  amount              numeric(12,2) NOT NULL DEFAULT 0,
  issued_by           uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_credit_notes_organisation_id ON credit_notes(organisation_id);
CREATE INDEX idx_credit_notes_invoice_id      ON credit_notes(invoice_id);
CREATE INDEX idx_credit_notes_issued_by       ON credit_notes(issued_by);
CREATE INDEX idx_credit_notes_created_at      ON credit_notes(created_at DESC);
ALTER TABLE credit_notes ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_credit_notes ON credit_notes
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- payment_records
CREATE TABLE payment_records (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  invoice_id          uuid          NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  amount_paid         numeric(12,2) NOT NULL DEFAULT 0,
  payment_method      payment_method NOT NULL DEFAULT 'bank_transfer',
  paid_at             timestamptz   NOT NULL DEFAULT now(),
  reference           text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_payment_records_organisation_id ON payment_records(organisation_id);
CREATE INDEX idx_payment_records_invoice_id      ON payment_records(invoice_id);
CREATE INDEX idx_payment_records_payment_method  ON payment_records(payment_method);
CREATE INDEX idx_payment_records_paid_at         ON payment_records(paid_at DESC);
CREATE INDEX idx_payment_records_created_at      ON payment_records(created_at DESC);
ALTER TABLE payment_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_payment_records ON payment_records
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- payroll_records
CREATE TABLE payroll_records (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  carer_id            uuid          NOT NULL REFERENCES carers(id) ON DELETE CASCADE,
  period_start        date          NOT NULL,
  period_end          date          NOT NULL,
  regular_hours       numeric(10,2) NOT NULL DEFAULT 0,
  overtime_hours      numeric(10,2) NOT NULL DEFAULT 0,
  total_hours         numeric(10,2) NOT NULL DEFAULT 0,
  mileage_pay         numeric(12,2) NOT NULL DEFAULT 0,
  total_pay           numeric(12,2) NOT NULL DEFAULT 0,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_payroll_organisation_id ON payroll_records(organisation_id);
CREATE INDEX idx_payroll_carer_id        ON payroll_records(carer_id);
CREATE INDEX idx_payroll_period          ON payroll_records(period_start, period_end);
CREATE INDEX idx_payroll_created_at      ON payroll_records(created_at DESC);
ALTER TABLE payroll_records ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_payroll ON payroll_records
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- billing_rates
CREATE TABLE billing_rates (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  rate_type           billing_rate_type NOT NULL DEFAULT 'standard',
  rate_per_hour       numeric(10,2) NOT NULL DEFAULT 0,
  effective_from      date          NOT NULL DEFAULT current_date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_billing_rates_organisation_id ON billing_rates(organisation_id);
CREATE INDEX idx_billing_rates_rate_type       ON billing_rates(rate_type);
CREATE INDEX idx_billing_rates_effective_from  ON billing_rates(effective_from);
CREATE INDEX idx_billing_rates_created_at      ON billing_rates(created_at DESC);
ALTER TABLE billing_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_billing_rates ON billing_rates
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- council_billing_rates
CREATE TABLE council_billing_rates (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  council_name        text          NOT NULL,
  care_type           text,
  rate_per_hour       numeric(10,2) NOT NULL DEFAULT 0,
  effective_from      date          NOT NULL DEFAULT current_date,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_council_rates_organisation_id ON council_billing_rates(organisation_id);
CREATE INDEX idx_council_rates_council_name    ON council_billing_rates(council_name);
CREATE INDEX idx_council_rates_effective_from  ON council_billing_rates(effective_from);
CREATE INDEX idx_council_rates_created_at      ON council_billing_rates(created_at DESC);
ALTER TABLE council_billing_rates ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_council_rates ON council_billing_rates
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- xero_sync_logs
CREATE TABLE xero_sync_logs (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  entity_type         text          NOT NULL,
  entity_id           uuid          NOT NULL,
  synced_at           timestamptz   NOT NULL DEFAULT now(),
  status              xero_sync_status NOT NULL DEFAULT 'pending',
  error_message       text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_xero_sync_organisation_id ON xero_sync_logs(organisation_id);
CREATE INDEX idx_xero_sync_entity          ON xero_sync_logs(entity_type, entity_id);
CREATE INDEX idx_xero_sync_status          ON xero_sync_logs(status);
CREATE INDEX idx_xero_sync_synced_at       ON xero_sync_logs(synced_at DESC);
CREATE INDEX idx_xero_sync_created_at      ON xero_sync_logs(created_at DESC);
ALTER TABLE xero_sync_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_xero_sync ON xero_sync_logs
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- AI INFRASTRUCTURE
-- =============================================================================

-- ai_jobs — queue worked by pg_cron + Supabase Edge Functions.
CREATE TABLE ai_jobs (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  job_type            ai_job_type   NOT NULL,
  input_data          jsonb         NOT NULL DEFAULT '{}'::jsonb,
  status              ai_job_status NOT NULL DEFAULT 'pending',
  tokens_used         integer       NOT NULL DEFAULT 0,
  triggered_by        uuid          REFERENCES users(id) ON DELETE SET NULL,
  output_data         jsonb         NOT NULL DEFAULT '{}'::jsonb,
  error_message       text,
  created_at          timestamptz   NOT NULL DEFAULT now(),
  completed_at        timestamptz
);
CREATE INDEX idx_ai_jobs_organisation_id ON ai_jobs(organisation_id);
CREATE INDEX idx_ai_jobs_job_type        ON ai_jobs(job_type);
CREATE INDEX idx_ai_jobs_status          ON ai_jobs(status);
CREATE INDEX idx_ai_jobs_triggered_by    ON ai_jobs(triggered_by);
CREATE INDEX idx_ai_jobs_created_at      ON ai_jobs(created_at DESC);
CREATE INDEX idx_ai_jobs_completed_at    ON ai_jobs(completed_at DESC);
ALTER TABLE ai_jobs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_ai_jobs ON ai_jobs
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- audit_logs — immutable record of every meaningful action, written by the
-- audit_log_changes() trigger further down + by AI worker code on every call.
CREATE TABLE audit_logs (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id             uuid          REFERENCES users(id) ON DELETE SET NULL,
  action              text          NOT NULL,
  entity_type         text          NOT NULL,
  entity_id           uuid,
  ip_address          text,
  quantity            integer,
  input_hash          text,
  output_hash         text,
  tokens_used         integer,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_audit_logs_organisation_id ON audit_logs(organisation_id);
CREATE INDEX idx_audit_logs_user_id         ON audit_logs(user_id);
CREATE INDEX idx_audit_logs_action          ON audit_logs(action);
CREATE INDEX idx_audit_logs_entity          ON audit_logs(entity_type, entity_id);
CREATE INDEX idx_audit_logs_created_at      ON audit_logs(created_at DESC);
ALTER TABLE audit_logs ENABLE ROW LEVEL SECURITY;
-- Reads are tenant-isolated. Inserts happen via SECURITY DEFINER triggers and
-- the AI worker (service role) — both bypass this policy, which is what we
-- want: end-users must never INSERT directly into audit_logs.
CREATE POLICY tenant_isolation_audit_logs_select ON audit_logs
  FOR SELECT TO authenticated
  USING (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- ALERTS ENGINE
-- =============================================================================

-- alerts
CREATE TABLE alerts (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  entity_type         text          NOT NULL,
  entity_id           uuid,
  alert_type          alert_type    NOT NULL,
  severity            alert_severity NOT NULL DEFAULT 'medium',
  message             text          NOT NULL,
  resolved            boolean       NOT NULL DEFAULT false,
  received_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_alerts_organisation_id ON alerts(organisation_id);
CREATE INDEX idx_alerts_entity          ON alerts(entity_type, entity_id);
CREATE INDEX idx_alerts_alert_type      ON alerts(alert_type);
CREATE INDEX idx_alerts_severity        ON alerts(severity);
CREATE INDEX idx_alerts_resolved        ON alerts(resolved);
CREATE INDEX idx_alerts_received_by     ON alerts(received_by);
CREATE INDEX idx_alerts_created_at      ON alerts(created_at DESC);
ALTER TABLE alerts ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_alerts ON alerts
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- alert_rules
CREATE TABLE alert_rules (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  alert_type          alert_type    NOT NULL,
  threshold           text,
  escalation_chain    jsonb         NOT NULL DEFAULT '[]'::jsonb,
  active              boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_alert_rules_organisation_id ON alert_rules(organisation_id);
CREATE INDEX idx_alert_rules_alert_type      ON alert_rules(alert_type);
CREATE INDEX idx_alert_rules_active          ON alert_rules(active);
CREATE INDEX idx_alert_rules_created_at      ON alert_rules(created_at DESC);
ALTER TABLE alert_rules ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_alert_rules ON alert_rules
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- escalation_logs
CREATE TABLE escalation_logs (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  alert_id            uuid          NOT NULL REFERENCES alerts(id) ON DELETE CASCADE,
  escalated_to        uuid          REFERENCES users(id) ON DELETE SET NULL,
  escalated_at        timestamptz   NOT NULL DEFAULT now(),
  resolved_at         timestamptz,
  notes               text,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_escalation_logs_organisation_id ON escalation_logs(organisation_id);
CREATE INDEX idx_escalation_logs_alert_id        ON escalation_logs(alert_id);
CREATE INDEX idx_escalation_logs_escalated_to    ON escalation_logs(escalated_to);
CREATE INDEX idx_escalation_logs_escalated_at    ON escalation_logs(escalated_at DESC);
CREATE INDEX idx_escalation_logs_created_at      ON escalation_logs(created_at DESC);
ALTER TABLE escalation_logs ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_escalation_logs ON escalation_logs
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- notifications — user-facing inbox items
CREATE TABLE notifications (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  user_id             uuid          NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title               text          NOT NULL,
  body                text,
  entity_type         text,
  entity_id           uuid,
  read_at             timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_notifications_organisation_id ON notifications(organisation_id);
CREATE INDEX idx_notifications_user_id         ON notifications(user_id);
CREATE INDEX idx_notifications_entity          ON notifications(entity_type, entity_id);
CREATE INDEX idx_notifications_read_at         ON notifications(read_at);
CREATE INDEX idx_notifications_created_at      ON notifications(created_at DESC);
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_notifications ON notifications
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- GENERIC POLYMORPHIC STORES
-- =============================================================================

-- documents — generic file store keyed by entity_type/entity_id polymorphism.
CREATE TABLE documents (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  entity_type         text          NOT NULL,
  entity_id           uuid          NOT NULL,
  document_type       text,
  url                 text          NOT NULL,
  uploaded_by         uuid          REFERENCES users(id) ON DELETE SET NULL,
  expires_at          timestamptz,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_documents_organisation_id ON documents(organisation_id);
CREATE INDEX idx_documents_entity          ON documents(entity_type, entity_id);
CREATE INDEX idx_documents_uploaded_by     ON documents(uploaded_by);
CREATE INDEX idx_documents_document_type   ON documents(document_type);
CREATE INDEX idx_documents_expires_at      ON documents(expires_at);
CREATE INDEX idx_documents_created_at      ON documents(created_at DESC);
ALTER TABLE documents ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_documents ON documents
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- tags
CREATE TABLE tags (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  entity_type         text          NOT NULL,
  entity_id           uuid          NOT NULL,
  tag                 text          NOT NULL,
  created_by          uuid          REFERENCES users(id) ON DELETE SET NULL,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_tags_organisation_id ON tags(organisation_id);
CREATE INDEX idx_tags_entity          ON tags(entity_type, entity_id);
CREATE INDEX idx_tags_tag             ON tags(tag);
CREATE INDEX idx_tags_created_by      ON tags(created_by);
CREATE INDEX idx_tags_created_at      ON tags(created_at DESC);
ALTER TABLE tags ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_tags ON tags
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- webhooks (Enterprise)
CREATE TABLE webhooks (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  url                 text          NOT NULL,
  events_subscribed   jsonb         NOT NULL DEFAULT '[]'::jsonb,
  secret              text          NOT NULL,
  active              boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_webhooks_organisation_id ON webhooks(organisation_id);
CREATE INDEX idx_webhooks_active          ON webhooks(active);
CREATE INDEX idx_webhooks_created_at      ON webhooks(created_at DESC);
ALTER TABLE webhooks ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_webhooks ON webhooks
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- HOMECARECONNECT.CO.UK (AmpleCare Connect)
-- =============================================================================

-- connect_agency_profiles — one row per organisation, auto-created by trigger.
CREATE TABLE connect_agency_profiles (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL UNIQUE REFERENCES organisations(id) ON DELETE CASCADE,
  public_bio          text,
  specialisms         jsonb         NOT NULL DEFAULT '[]'::jsonb,
  cqc_rating          text,
  response_rate       numeric(5,2)  NOT NULL DEFAULT 0,
  verified            boolean       NOT NULL DEFAULT false,
  listed              boolean       NOT NULL DEFAULT true,
  priority_placement  boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_connect_profiles_organisation_id ON connect_agency_profiles(organisation_id);
CREATE INDEX idx_connect_profiles_listed          ON connect_agency_profiles(listed);
CREATE INDEX idx_connect_profiles_priority        ON connect_agency_profiles(priority_placement);
CREATE INDEX idx_connect_profiles_verified        ON connect_agency_profiles(verified);
CREATE INDEX idx_connect_profiles_created_at      ON connect_agency_profiles(created_at DESC);
ALTER TABLE connect_agency_profiles ENABLE ROW LEVEL SECURITY;
-- Public read: every authenticated user can browse listed agencies (this is
-- also exposed to anon for the consumer directory at a service-role layer).
CREATE POLICY connect_profiles_public_read ON connect_agency_profiles
  FOR SELECT TO authenticated USING (listed = true);
-- Write: only the owning org.
CREATE POLICY connect_profiles_owner_write ON connect_agency_profiles
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- connect_enquiries — inbound leads from homecareconnect.co.uk. No
-- organisation_id column: matched_agency_id IS the owning org once routed.
CREATE TABLE connect_enquiries (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name           text          NOT NULL,
  phone               text,
  email               text,
  location            text,
  care_type           text,
  budget              text,
  matched_agency_id   uuid          REFERENCES organisations(id) ON DELETE SET NULL,
  status              connect_enquiry_status NOT NULL DEFAULT 'new',
  source              connect_source NOT NULL DEFAULT 'organic',
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_connect_enquiries_matched_agency ON connect_enquiries(matched_agency_id);
CREATE INDEX idx_connect_enquiries_status         ON connect_enquiries(status);
CREATE INDEX idx_connect_enquiries_source         ON connect_enquiries(source);
CREATE INDEX idx_connect_enquiries_created_at     ON connect_enquiries(created_at DESC);
ALTER TABLE connect_enquiries ENABLE ROW LEVEL SECURITY;
-- Matched agency can read + update their own enquiries.
CREATE POLICY connect_enquiries_matched_agency ON connect_enquiries
  FOR ALL TO authenticated
  USING      (matched_agency_id = public.get_user_organisation_id())
  WITH CHECK (matched_agency_id = public.get_user_organisation_id());

-- connect_reviews
CREATE TABLE connect_reviews (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  reviewer_name       text          NOT NULL,
  rating              integer       NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body                text,
  verified            boolean       NOT NULL DEFAULT false,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_connect_reviews_organisation_id ON connect_reviews(organisation_id);
CREATE INDEX idx_connect_reviews_rating          ON connect_reviews(rating);
CREATE INDEX idx_connect_reviews_verified        ON connect_reviews(verified);
CREATE INDEX idx_connect_reviews_created_at      ON connect_reviews(created_at DESC);
ALTER TABLE connect_reviews ENABLE ROW LEVEL SECURITY;
-- Public read (consumer directory needs review counts); only owning org writes.
CREATE POLICY connect_reviews_public_read ON connect_reviews
  FOR SELECT TO authenticated USING (true);
CREATE POLICY connect_reviews_owner_write ON connect_reviews
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- connect_referral_partners — global registry of hospitals, social workers,
-- GPs etc. that send leads to homecareconnect. Not org-scoped.
CREATE TABLE connect_referral_partners (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  partner_name        text          NOT NULL,
  type                referral_partner_type NOT NULL DEFAULT 'other',
  contact             text,
  region              text,
  active              boolean       NOT NULL DEFAULT true,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_referral_partners_type       ON connect_referral_partners(type);
CREATE INDEX idx_referral_partners_region     ON connect_referral_partners(region);
CREATE INDEX idx_referral_partners_active     ON connect_referral_partners(active);
CREATE INDEX idx_referral_partners_created_at ON connect_referral_partners(created_at DESC);
ALTER TABLE connect_referral_partners ENABLE ROW LEVEL SECURITY;
-- Read-only for every signed-in user. Writes happen via service role from
-- internal tooling.
CREATE POLICY referral_partners_read ON connect_referral_partners
  FOR SELECT TO authenticated USING (true);

-- connect_lead_assignments
CREATE TABLE connect_lead_assignments (
  id                  uuid          DEFAULT gen_random_uuid() PRIMARY KEY,
  organisation_id     uuid          NOT NULL REFERENCES organisations(id) ON DELETE CASCADE,
  enquiry_id          uuid          NOT NULL REFERENCES connect_enquiries(id) ON DELETE CASCADE,
  assigned_at         timestamptz   NOT NULL DEFAULT now(),
  contacted_at        timestamptz,
  converted           boolean       NOT NULL DEFAULT false,
  revenue_generated   numeric(12,2) NOT NULL DEFAULT 0,
  created_at          timestamptz   NOT NULL DEFAULT now()
);
CREATE INDEX idx_lead_assignments_organisation_id ON connect_lead_assignments(organisation_id);
CREATE INDEX idx_lead_assignments_enquiry_id      ON connect_lead_assignments(enquiry_id);
CREATE INDEX idx_lead_assignments_converted       ON connect_lead_assignments(converted);
CREATE INDEX idx_lead_assignments_assigned_at     ON connect_lead_assignments(assigned_at DESC);
CREATE INDEX idx_lead_assignments_created_at      ON connect_lead_assignments(created_at DESC);
ALTER TABLE connect_lead_assignments ENABLE ROW LEVEL SECURITY;
CREATE POLICY tenant_isolation_lead_assignments ON connect_lead_assignments
  FOR ALL TO authenticated
  USING      (organisation_id = public.get_user_organisation_id())
  WITH CHECK (organisation_id = public.get_user_organisation_id());

-- =============================================================================
-- FUNCTIONS
-- =============================================================================

-- Phase 6 will replace this with the full weighted compliance calculator.
-- For Phase 1 we just need the symbol to exist so feature gates and dashboard
-- placeholders compile.
CREATE OR REPLACE FUNCTION public.get_organisation_compliance_score(org_id uuid)
RETURNS numeric
LANGUAGE sql
STABLE
SET search_path = public
AS $$
  SELECT 100::numeric;
$$;

GRANT EXECUTE ON FUNCTION public.get_organisation_compliance_score(uuid) TO authenticated;

-- Re-affirm the helper from migration 1 so this file is self-documenting.
-- CREATE OR REPLACE keeps the existing definition (no-op if migration 1 ran).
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
-- TRIGGERS
-- =============================================================================

-- 1) Auto-create a connect_agency_profiles row for every new organisation so
-- they appear in the consumer directory the moment they sign up.
CREATE OR REPLACE FUNCTION public.create_default_connect_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.connect_agency_profiles (
    organisation_id, public_bio, specialisms, listed, priority_placement
  )
  VALUES (
    NEW.id, NULL, '[]'::jsonb, true, false
  );
  RETURN NEW;
END;
$$;

CREATE TRIGGER trg_auto_create_connect_profile
AFTER INSERT ON organisations
FOR EACH ROW EXECUTE FUNCTION public.create_default_connect_profile();

-- 2) Audit log writer — attached to visits, care_plans, medication_administrations,
-- incidents. Captures TG_OP + md5 hashes of the row before/after so we have an
-- immutable forensic record for CQC. SECURITY DEFINER so it can write to
-- audit_logs even when the calling user wouldn't be allowed to directly.
CREATE OR REPLACE FUNCTION public.audit_log_changes()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_org_id       uuid;
  v_entity_id    uuid;
  v_input_hash   text;
  v_output_hash  text;
BEGIN
  IF TG_OP = 'DELETE' THEN
    v_org_id      := OLD.organisation_id;
    v_entity_id   := OLD.id;
    v_input_hash  := md5(OLD::text);
    v_output_hash := NULL;
  ELSIF TG_OP = 'UPDATE' THEN
    v_org_id      := NEW.organisation_id;
    v_entity_id   := NEW.id;
    v_input_hash  := md5(OLD::text);
    v_output_hash := md5(NEW::text);
  ELSE -- INSERT
    v_org_id      := NEW.organisation_id;
    v_entity_id   := NEW.id;
    v_input_hash  := NULL;
    v_output_hash := md5(NEW::text);
  END IF;

  INSERT INTO public.audit_logs (
    organisation_id, user_id, action, entity_type, entity_id,
    input_hash, output_hash
  )
  VALUES (
    v_org_id, auth.uid(), TG_OP, TG_TABLE_NAME, v_entity_id,
    v_input_hash, v_output_hash
  );

  RETURN COALESCE(NEW, OLD);
END;
$$;

CREATE TRIGGER trg_audit_visits
AFTER INSERT OR UPDATE OR DELETE ON visits
FOR EACH ROW EXECUTE FUNCTION public.audit_log_changes();

CREATE TRIGGER trg_audit_care_plans
AFTER INSERT OR UPDATE OR DELETE ON care_plans
FOR EACH ROW EXECUTE FUNCTION public.audit_log_changes();

CREATE TRIGGER trg_audit_medication_administrations
AFTER INSERT OR UPDATE OR DELETE ON medication_administrations
FOR EACH ROW EXECUTE FUNCTION public.audit_log_changes();

CREATE TRIGGER trg_audit_incidents
AFTER INSERT OR UPDATE OR DELETE ON incidents
FOR EACH ROW EXECUTE FUNCTION public.audit_log_changes();
