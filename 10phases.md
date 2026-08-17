# AmpleCare AI — 10-Phase Build Plan

---

## PHASE 1 — Foundation & Infrastructure
**Goal:** The invisible backbone everything else runs on. Nothing user-facing yet.

### What Gets Built
- Supabase project setup (PostgreSQL, Auth, Storage, Realtime, Edge Functions)
- Full database schema — all tables created, relationships defined, RLS policies set
- Multi-tenancy architecture — every query scoped to organisation_id
- Role-based access control (RBAC) — admin, manager, coordinator, carer, family
- Authentication — signup, login, password reset, session management
- Organisation onboarding flow — create org, set up branches, invite first user
- Subscription tier logic — Basic, Business, Enterprise gates wired up
- Feature flag system — tier checks before any feature loads
- File storage buckets — documents, audio, PDFs, photos, exports
- Audit log infrastructure — every action recorded from day one
- Environment setup — development, staging, production
- CI/CD pipeline

### Deliverable
A working multi-tenant auth system. Organisations can sign up, log in, and have their data completely isolated from other organisations. Nothing visible yet beyond login screen.

---

## PHASE 2 — Agency Hub Core Dashboard & Client Management
**Goal:** Managers can log in and see their agency. Clients exist in the system.

### What Gets Built
- Agency Hub shell — main navigation, sidebar, layout
- Dashboard — visits today, unresolved alerts counter, staff availability, compliance reminders, KPI cards, recent activity feed
- Client profiles — full service user records, medical history, diagnoses, GP details, emergency contacts, funding type, status
- Client onboarding workflow — step by step new client creation
- Service user contacts — NOK, emergency contacts, key contacts
- Document storage per client — upload, view, manage
- Tags & categorisation
- Search & filter across all clients
- Client status management — active, on hold, discharged
- Photo upload per client
- Audit trail on all profile changes
- Branch management — assign clients to branches

### Deliverable
Managers can log in, see their dashboard, and manage their full client list. The nerve centre exists.

---

## PHASE 3 — Staff & HR Management
**Goal:** Every staff member exists in the system with full HR records.

### What Gets Built
- Staff profiles — full carer records, employment type, hourly rate, address, DOB
- Staff roles & permissions — granular access per user
- DBS certificate tracking — upload, expiry dates, status
- Automated DBS renewal — monitors expiry, triggers renewal workflow, tracks status, auto-uploads on completion
- DBS Update Service integration — real-time status check
- Right to work tracking — document upload, expiry alerts
- Staff contracts — upload and storage
- Training records — mandatory and optional, provider, expiry
- NVQ & qualification tracking
- Supervision scheduling & records
- Supervision action tracking
- Staff onboarding checklists — digital, paperless
- Staff mobile onboarding — document uploads, contract signing, induction completion
- Disciplinary records — confidential flag
- Carer skill matrix
- Carer availability management
- Carer unavailability — sickness, holiday, separate from availability preferences
- Staff performance metrics
- DBS expiry predictor — 60 day, 30 day, 7 day, expired alerts

### Deliverable
Full HR system. Every carer has a complete profile. DBS and right to work never slip through the cracks again.

---

## PHASE 4 — Scheduling & Rostering + Visit Logging
**Goal:** The agency can plan and run visits end to end.

### What Gets Built

#### Scheduling & Rostering
- Drag-and-drop visual roster calendar — day, week, month views
- Automatic conflict & overlap detection
- Recurring visit templates
- Rota templates per service user
- Travel time tracking between visits (Maps API)
- Real-time schedule updates pushed to carers
- Carer availability filtering
- Skill-match filtering
- Preferred carer logic
- Visit type categorisation
- Last-minute cover workflow
- Shift swap requests (carer to carer)
- Bank staff pool management
- Print and export rota

#### Visit Logging
- GPS-verified check-in / check-out
- Offline-first architecture
- Late visit alerts
- Missed visit alerts
- Visit duration tracking
- Photo attachments per visit
- Document attachments per visit
- Timestamped audit trails
- Visit status management
- Real-time map view of active visits (Agency Hub)
- Distance from client address verification
- Visit history per client and per carer
- Visit travel time tracking

#### Carer Mobile App — Phase 4 Core
- Today's schedule view
- Visit details access
- GPS check-in / check-out
- Digital care notes submission
- Task checklist completion
- Incident reporting
- Photo & document attachments
- Secure messaging with agency
- Push notifications
- Availability management
- Offline queue — jobs process when signal returns

### Deliverable
The agency runs its full daily operations on AmpleCare AI. Visits are scheduled, logged, and tracked in real time. Carers use the mobile app on the ground.

---

## PHASE 5 — Care Plans, Risk Assessments & Incident Management
**Goal:** Clinical documentation is fully digital and CQC-ready.

### What Gets Built

#### Care Plans
- Digital person-centred care plans
- Care plan versioning & change history
- Manager review & approval workflow
- Carer read & acknowledge workflow
- Voice-to-text dictation for carers
- Task checklists per visit linked to care plan
- Care plan review scheduling
- Support level documentation
- Goals and outcomes tracking
- Primary and secondary diagnosis
- Preferred care gender flag
- Care plan sharing with family portal

#### Risk Assessments
- Falls risk assessment
- Environmental risk assessment
- Moving & handling risk assessment
- COSHH risk assessment
- Risk versioning & review scheduling
- Manager approval workflow

#### Incident & Safeguarding Management
- Incident reporting — carer and manager initiated
- Incident categories — fall, medication error, safeguarding, near miss, complaint
- Safeguarding concern logging
- Escalation workflows
- Immediate action recording
- Responsible person assignment
- Regulatory body notification tracking
- Deprivation of Liberty flags
- Complete incident audit trail
- Incident review & closure workflow
- Witness statement capture
- Follow-up scheduling

### Deliverable
Full clinical documentation suite. Care plans, risk assessments, and incidents are all digital, versioned, and auditable. CQC inspection ready.

---

## PHASE 6 — CQC Compliance Suite & Alerts Engine
**Goal:** The agency knows its compliance status at all times and never misses a critical alert.

### What Gets Built

#### CQC Compliance Suite
- 170+ CQC-aligned policies included
- Automatic policy updates & versioning
- Staff acknowledgement tracking per policy
- Inspection evidence pack generator
- Real-time compliance readiness score (0-100)
- Compliance score breakdown by category
- Action list to improve score
- Policy review scheduling
- CQC inspection evidence storage
- Compliance snapshots — daily score history
- DoLS management — authorisation tracking, renewal alerts, court order storage, MCA assessments
- Regulation references per alert

#### Alerts & Notifications Engine
- Configurable alert rules per organisation
- Alert types:
  - Late visit
  - Missed visit
  - Missed medication
  - Medication refusal
  - Safeguarding concern
  - DBS expiry
  - Training expiry
  - Right to work expiry
  - Care plan review due
  - Policy acknowledgement outstanding
  - Compliance score drop
  - Invoice overdue
  - Incident escalation
- Real-time push notifications (Agency Hub)
- Push notifications (Carer App)
- Email notifications
- Escalation chains per alert type
- Escalation logs
- Alert resolution tracking
- Configurable thresholds
- Do not disturb hours per user

### Deliverable
The agency has a live compliance score, 170+ policies, and a fully wired alert system. Nothing gets missed.

---

## PHASE 7 — eMAR, Billing & Payroll
**Goal:** Medication management is digital and finances run automatically.

### What Gets Built

#### eMAR — Medication Management (Business + Enterprise)
- Full electronic MAR chart
- Dose recording with timestamp
- Refusal logging with reason
- Missed medication alerts
- PRN medication tracking and requests
- Medication schedule management
- Pharmacy contacts per service user
- Controlled drug recording
- Medication review dates
- Side effects documentation
- Storage instructions
- Covert medication flagging
- Complete audit trail for CQC
- Medication administration history
- Alert escalation for missed or refused medications
- Carer confirmation workflow for high-risk medications

#### Billing & Payroll
- Auto-generated invoices from visit data
- Council billing support
- Private billing support
- NHS billing support
- Invoice line item breakdown
- Credit notes
- Payment recording
- Invoice status tracking — draft, sent, paid, overdue
- Payroll calculation with shift rates
- Regular, overtime & bank holiday rates
- Mileage & expense tracking and reimbursement
- Payroll export
- Billing rates management — per council, per care type
- Council billing rates
- Export to Xero
- Export to QuickBooks
- Xero sync logs
- Multi-branch billing (Enterprise)

#### Reporting & Analytics
- KPI dashboard
- CQC inspection readiness reports
- Staff performance reports
- Occupancy & utilisation tracking
- Visit completion rates
- Missed visit reports
- Medication compliance reports
- Incident trend reports
- Carer punctuality reports
- Revenue reports
- Outstanding invoice reports
- Payroll summary reports
- Export to PDF
- Export to CSV
- Scheduled report delivery via email

### Deliverable
Medication is managed digitally end to end. Invoices generate automatically from visit data. Payroll calculates itself. The agency runs its finances on AmpleCare AI.

---

## PHASE 8 — AI Layer
**Goal:** AmpleCare AI becomes the most intelligent care platform in the UK market.

### What Gets Built

#### AI Infrastructure
- ai_jobs queue — Supabase table + pg_cron + Edge Function worker
- Job types, status pipeline (pending → processing → complete/failed), token tracking
- Feature gate check — tier verified before job enters queue
- Cost guardrails — monthly token budget per tier, 80% warning, 100% queue hold
- Human review queue — draft → manager reviews → approved → written to table
- Failed job handling — dead letter queue, manager alerted immediately
- Immutable AI audit log — job_id, user_id, action, input_hash, output_hash, tokens_used, timestamp
- Webhook output layer (Enterprise)

#### AI Features

**AI 1 — AI Care Plan Generator (Business+)**
- PDF upload → text extraction → Claude → structured JSON care plan draft
- Manager notified → reviews, edits, approves → care plan activated
- Never auto-activates. All changes logged

**AI 2 — Voice-to-Care Note AI (Business+)**
- Audio → Whisper API transcription → Claude structures into compliant care note
- Concern flagging — falls, pain, confusion, refusals, skin changes, mood
- Offline queue — audio stored on device, uploaded when online

**AI 3 — AI Compliance Monitor (Business+)**
- Nightly cron → rules engine (quantitative) + Claude (qualitative analysis)
- Compliance score 0-100 with weighted categories
- Prioritised action list + CQC evidence pack on demand
- Predictive trajectory — flags path toward inspection threshold

**AI 4 — Smart Scheduling AI (Business+)**
- Roster gap triggers → matching algorithm scores available carers
- Weighted factors — continuity, skill match, proximity, availability, language, hours
- Deterministic scoring. Claude explains ranking in plain English only
- Last-minute cover mode — 3 best alternatives instantly, SMS sent, awaits acceptance
- Travel time via Maps API — prevents impossible back-to-back runs

**AI 5 — AI Anomaly Detection (Enterprise)**
- Nightly scan across visit notes, medications, incidents, task completions
- 30-day baseline per service user — deviations flagged as early warnings
- Output — plain English alerts to manager dashboard

**AI 6 — AI Reporting Assistant (All tiers)**
- Natural language query → structured query object → validated → executed → formatted result
- Basic: fixed templates only
- Business+: full natural language engine
- Never raw SQL. No data leakage between organisations

**AI 7 — AI Risk Assessment Generator (Business+)**
- Same pipeline as care plan generator
- Output — falls, environmental, moving & handling, COSHH assessments as drafts
- Manager approval mandatory before activation

**AI 8 — AI Family Update Generator (Business+)**
- Weekly cron → last 7 days of visit notes, medication, mood flags → Claude drafts family summary
- Manager reviews before sending. Never auto-sends

**AI 9 — AI Invoice Anomaly Detection (Business+)**
- Runs before invoices finalised
- Flags duplicates, unbilled visits, rate mismatches, unusual billing volumes

**AI 10 — AI Carer Wellbeing Monitor (Enterprise)**
- Nightly scheduling data analysis per carer
- Detects overtime patterns, back-to-back visits, late finishes, weekend overload
- Wellbeing alerts → manager dashboard → suggested actions

**AI 11 — AI Onboarding Assistant (All tiers)**
- New carer created → AI guides through onboarding checklist
- Answers policy questions, flags incomplete documents
- Manager sees real-time completion progress

**AI 12 — AI Document Expiry Predictor (All tiers)**
- Daily cron across all DBS, training, right to work, care plans, DoLS, tenancies
- Tiered alerts — 60 days, 30 days, 7 days, expired
- Escalation if no action taken

### Deliverable
The AI layer is live. AmpleCare AI now does things no competitor does. Care plans generate in seconds. Notes write themselves. Compliance monitors itself. Scheduling thinks for itself.

---

## PHASE 9 — Family Portal, Supported Living Module & Admin
**Goal:** Families are connected. Supported living agencies are fully served. The platform is configurable.

### What Gets Built

#### Family Portal
- Live visit updates
- Visit history
- Care plan access (view only — Basic)
- Medication alerts & notifications (Business+)
- Secure messaging with agency (Business+)
- AI-generated weekly family update — manager reviewed before sending (Business+)
- Notification preferences management
- Multiple family members per service user
- Family portal session tracking
- Mobile optimised
- Included free in every plan

#### Supported Living Module
- Outcome tracking — personalised goal setting, progress logging, evidence-based reviews
- Outcome progress logs — timestamped entries per outcome
- Tenancy management — rent tracking, tenancy agreements, landlord details
- Maintenance requests — property issues, status, resolution
- DoLS management — full authorisation tracking, renewal alerts, court order storage, MCA assessments
- Behaviour support plans — triggers, strategies, review dates, approval workflow
- Behaviour incident logging — antecedent, response, outcome, pattern tracking
- Daily living support logs — distinct from domiciliary care notes
- Supported living specific reporting
- Outcome-based CQC evidence generation

#### Admin & Settings
- Organisation profile management
- Branch management (Enterprise)
- User roles & permissions — granular
- Billing & subscription management
- Data export — GDPR compliant full data export
- Audit logs — every platform action retrievable
- API access (Enterprise)
- Webhooks (Enterprise)
- SSO — single sign-on (Enterprise)
- White-label configuration (Enterprise)
- Xero & QuickBooks connection management
- DBS Update Service connection
- Maps API configuration
- Notification preferences — organisation level
- Platform usage & AI token consumption dashboard

### Deliverable
Families are connected to their loved ones care in real time. Supported living agencies have everything they need. The platform is fully configurable for any size organisation.

---

## PHASE 10 — Homecareconnect.co.uk & Launch
**Goal:** The consumer directory is live. The flywheel starts turning. AmpleCare AI launches to market.

### What Gets Built

#### Homecareconnect.co.uk
- Consumer-facing directory — SEO optimised, Next.js
- Agency search by postcode, care type, budget, availability, specialism
- Agency profiles — public bio, specialisms, CQC rating, response rate, verified badge, reviews
- CQC rating display per agency
- Enquiry submission form
- Lead capture & distribution — leads delivered to agency dashboard in real time
- Lead status tracking — assigned, contacted, converted
- Source tracking — organic, paid, partner, social worker, hospital
- Referral partner portal — hospital discharge teams, social workers, GP surgeries
- connect_agency_profiles auto-populated from AmpleCare AI org data
- Placement logic by tier:
  - Basic — listed, standard placement, no inbound leads
  - Business — priority placement, 3 leads/month, full featured profile
  - Enterprise — top placement, unlimited leads, multi-branch profiles
- Lead analytics dashboard inside AmpleCare AI (Business+)
- Agency profile management from within AmpleCare AI
- Connect reviews system
- Connect referral partner management
- Connect lead assignment engine

#### Launch Readiness
- 14-day free trial flow — no credit card required
- Subscription management — upgrade, downgrade, cancel
- Stripe integration — recurring billing
- Onboarding flow — guided agency setup wizard
- Help documentation
- In-app onboarding tooltips
- Email sequences — trial, activation, upgrade prompts
- Landing page — ampelcareai.com
- Landing page — homecareconnect.co.uk
- Cookie & privacy policy (GDPR)
- Terms of service
- Data processing agreement (DPA) for agencies
- Security & penetration testing
- Load testing
- CQC compliance review of all clinical features

### Deliverable
AmpleCare AI is live. Homecareconnect.co.uk is live. Agencies can sign up, start their trial, and run their full care business on day one. The flywheel between the platform and the directory starts turning.

---

## BUILD SUMMARY

| Phase | Focus | Key Deliverable |
|---|---|---|
| 1 | Foundation & Infrastructure | Multi-tenant auth, full schema, feature gates |
| 2 | Dashboard & Client Management | Agency Hub live, client records |
| 3 | Staff & HR Management | Full HR system, automated DBS renewal |
| 4 | Scheduling, Rostering & Visit Logging | Operations running, Carer App live |
| 5 | Care Plans, Risk Assessments & Incidents | Clinical documentation digital |
| 6 | CQC Compliance & Alerts Engine | Live compliance score, 170+ policies, alerts |
| 7 | eMAR, Billing & Payroll | Medication digital, finances automated |
| 8 | AI Layer | 12 AI features live, market differentiation |
| 9 | Family Portal, Supported Living & Admin | Full platform complete |
| 10 | Homecareconnect.co.uk & Launch | Live to market, flywheel starts |