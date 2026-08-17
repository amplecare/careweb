# AmpleCare AI — Build Status

Last verified: 12 August 2026 — type-check clean, lint clean, **145 tests
passing**, production build green, and every internal link in the app resolves
to a real route (checked programmatically, not by eye).

> ✅ **Running live.** Supabase project `pzcabswfnxydpvsveizs` is up, the schema
> is applied, and RLS is enforcing correctly. Sign in at `/login` with
> `demo@amplecare.co.uk` — password in `.env.local` as `DEMO_PASSWORD`. An
> enterprise-tier demo agency
> with 5 clients, 2 branches, today's visits and open alerts, created by
> `scripts/seed-demo-agency.mjs` (safe to re-run).
>
> An earlier version of this file claimed the project had been deleted. That
> was wrong — DNS was failing transiently and I misread it. Proof of life is
> an HTTP response from `/rest/v1/`, never a DNS lookup.

---

## Phase 1 — Foundation & Infrastructure ✅ COMPLETE

- [x] Next.js 14.2 App Router, TypeScript strict, Tailwind (class-based dark mode)
- [x] `lib/env.ts` — Zod-validated env with a readable failure message
- [x] `lib/supabase/{client,server,middleware,admin}.ts`
- [x] `middleware.ts` — session refresh + route protection
- [x] **9 migrations** (todo previously said 4):
      1. 40 ENUMs + organisations + branches + users
      2. 35 tables — staff/HR, clients, family, care plans, visits, eMAR
      3. 34 tables — compliance, finance, AI, alerts, Homecareconnect
      4. 5 storage buckets + tenant-scoped RLS
      5. storage v2
      6. onboarding columns
      7. service-user extras
      8. document extras
      9. realtime publication (visits, alerts, notifications)
- [x] Auth Server Actions — signIn, signUpAgency, signOut, password reset/update
- [x] RBAC — `getCurrentUser`, `requireUser`, `requireRole`, `requireOrgContext`, `roleAtLeast`
- [x] Tier gates + feature-flag catalog (`lib/features/flags.ts`)
- [x] Auth pages — login, signup, forgot/reset password, `/auth/callback`
- [x] Audit-log triggers on visits, care plans, medication, incidents
- [x] CI/CD — `.github/workflows/{ci,deploy-staging,deploy-production}.yml`

## Phase 2 — Agency Hub & Client Management ✅ COMPLETE (code)

Every item in the `10phases.md` Phase 2 scope is built and running against the
live database. Two dashboard sub-items were deliberately deferred to the phases
that own their data — see "Phase 2 gaps" below.

### Shell & navigation ✅
- [x] `DashboardShell` — sidebar, header, mobile drawer, body-scroll lock
- [x] `Sidebar` with tier-locked nav items (padlock + Biz/Ent badge)
- [x] `Header`, `UserMenu`, `BranchSelector`, `NotificationPanel`, `TrialBanner`

### Dashboard widgets ✅ (built this session)
- [x] `KpiCards` — visits today, staff on duty, open alerts, CQC readiness
- [x] `ComplianceMeter` — SVG score ring with four bands, honest "not scored yet" state
- [x] `VisitTimeline` — today's visits, server-painted then live over realtime
- [x] `AlertsWidget` — unresolved alerts, severity rails, optimistic resolve
- [x] `ActivityFeed` — audit rows rendered as plain-English sentences
- [x] `lib/data/dashboard.ts` wired into the page (12 parallel queries, 60s cache)
- [x] Client + staff name maps added so realtime rows can render names with no extra fetch
- [x] Degraded mode — a failed data fetch renders zeros, not a 500
- [x] 29 rendering tests, no live DB required

### Client management ✅
- [x] List — search (350ms debounce), multi-select filters, sort, pagination, empty state
- [x] Profile — 5 tabs (overview, contacts, family portal, documents, audit trail)
- [x] 3-step new-client wizard with localStorage draft resume
- [x] Quick actions dropdown, archive-to-discharged flow
- [x] Documents — drag-drop upload, type filter, expiry badges, viewer, delete

### Also built (ahead of plan)
- [x] Marketing landing page (`app/page.tsx` + 9 `components/landing/*`)
- [x] 5-step organisation onboarding wizard (`app/onboarding/`)
- [x] Alert rules engine + `alert-evaluator` Edge Function
- [x] Realtime layer — 3 subscription helpers, 4 hooks

### Tags & categorisation ✅ (built this session)
- [x] Reused the existing polymorphic `tags` table — no migration needed
- [x] `app/actions/tags.ts` — add / remove / list, org-wide tag rollup
- [x] Case-insensitive dedupe, 20-per-client cap, audit row per change
- [x] `TagManager` on the client profile — optimistic add/remove with rollback,
      autocomplete from tags the agency already uses
- [x] Tag pills on client cards (first 3 + overflow count)
- [x] Multi-select tag filter in the filter sheet, deep-linkable as `?tag=`
- [x] 20 tests

### Branch management ✅ (built this session)
- [x] `app/actions/branches.ts` — CRUD, manager-and-above only
- [x] Enforces one main branch; promoting demotes the incumbent
- [x] Refuses to delete the main branch while others exist, or the last branch
- [x] Second branch gated on `multi_branch_management` (Enterprise); the first
      is always free
- [x] `/dashboard/settings/branches` — cards with client/staff counts, inline
      add/edit, delete confirm that names exactly who becomes unassigned
- [x] `/dashboard/settings` index — the sidebar linked here and it 404'd
- [x] 20 tests

### Client editing ✅ (built this session — was the last real gap)
- [x] `/dashboard/clients/[id]/edit` — the route `OverviewTab` had pointed at
      since the profile was built, but which never existed. `updateClient` was
      written and tested yet unreachable from the UI: clients were write-once.
- [x] **Status can now be set to "on hold"** — previously only Archive
      (→ discharged) existed, so 2 of the 3 statuses in the Phase 2 scope were
      unreachable
- [x] Branch reassignment, photo change/removal, secondary conditions editing
- [x] Coordinator-and-above only; carers keep read access
- [x] Edit button in the profile header
- [x] 12 tests

### Audit trail completed ✅
- [x] `addContact` / `updateContact` / `deleteContact` now write audit rows —
      previously only the client itself was audited, so a changed next-of-kin
      phone number left no trace. All 6 mutations audited; the 2 read actions
      correctly are not.
- [x] **Audit writes actually reach the database now.** `logAudit` used the
      RLS-bound client, but `audit_logs` has a SELECT policy and deliberately
      no INSERT policy (append-only, so nobody can forge their own trail).
      Every audit write was being rejected, and the error was discarded, so it
      failed silently — the Audit tab was empty for every user action ever
      taken. Now routed through the admin client, with errors logged. Found by
      running the real write path against the live DB, not by unit tests:
      they mock Supabase and can only prove `insert` was *called*. See L11.

### Live verification ✅ `npm run verify:phase2`
14/14 against the real database, signed in as the demo user so every read and
write goes through RLS. Creates a client, tags it, edits it to **on hold**,
reassigns its branch, adds a contact, checks the audit trail, exercises the
case-insensitive tag filter and the search, and removes everything it made.
Also asserts two things that must FAIL: a user forging an `audit_logs` row,
and reading or writing another organisation's client.

Plus a schema-drift check: all 63 distinct `(table, select-list)` combinations
the app issues were verified column-by-column against the live schema. No
drift.

### Broken links swept ✅
Every internal `href` was checked against the real route table. Six were dead:
- [x] `/dashboard/settings/billing` — linked from the trial banner's "Upgrade
      now", every tier-locked sidebar item, `UpgradePrompt`, and the branch
      Enterprise gate. Four upgrade paths, all landing on a 404. Now a real
      page showing plan, trial days left, and tier comparison.
- [x] `/settings/billing` in `UpgradePrompt` — missing the `/dashboard` prefix
- [x] `/contact` — never existed; Enterprise enquiries now go to a mailto
- [x] `/pricing` — repointed to the landing page's `#pricing` section
- [x] `/dashboard/settings/profile` — repointed to `/dashboard/settings`
- [x] `/privacy` and `/terms` — linked from both footers. Now real pages,
      clearly marked as drafts pending; deliberately NOT fabricated legal text
- [x] `/dashboard/*` routes for Phases 3–10 now render a roadmap page inside
      the dashboard shell instead of a bare 404 (catch-all + route-group
      `not-found.tsx`)

### Phase 2 gaps ❌
- [ ] Edge Function not deployed; pg_cron job for the alert evaluator not
      registered (needs `supabase functions deploy` — CLI not installed here)
- [ ] Dashboard "staff availability" and "compliance reminders" — the Phase 2
      spec lists both. Built instead: *staff on duty* (carers mid-visit) and a
      *compliance score ring*. True availability needs the Phase 3 carer
      availability tables; a reminders list needs the Phase 6 rules engine.
      Deliberately deferred, not forgotten.

---

## Known repo-level issues

| Issue | Impact | Status |
| --- | --- | --- |
| `npm run format:check` fails on 149 files | CI red on the format gate | Repo was never Prettier-formatted. One `npm run format` fixes it, but it touches every file — do it as its own isolated change |
| `<img>` instead of `next/image` (3 client components) | Lint warnings only | Low priority |
| No `dark:` variants anywhere | CLAUDE.md asks for dark mode throughout | Needs one deliberate pass across all components, not piecemeal |
| `types/database.ts` hand-maintained | Drifts from the real schema | Regenerate with `supabase gen types` once a project exists |

---

## Phase 3 entry checklist

1. Regenerate `types/database.ts` from the live project.
3. Walk `PHASE_2_QA_CHECKLIST.md` against real data — none of Phase 2 has been
   exercised end-to-end against a database yet.
4. Decide the dark-mode pass — do it before the component count doubles.
5. Confirm the git rule: memory says no git until Phase 4, CLAUDE.md says push
   every iteration. Still nothing under version control.

## Phase 6 — CQC Compliance Suite & Alerts Engine ✅ VERIFIED

### Goal
- Build the compliance and alerting foundation for the next lifecycle phase after
  care plans and incidents.

### Checklist
- [x] Add failing Phase 6 foundation tests for compliance and alerts
- [x] Create the `/dashboard/compliance` route and core CQC modules
- [x] Create the `/dashboard/alerts` route and alert engine overview
- [x] Validate Phase 5 + Phase 6 proof set and build
- [x] Commit the verified Phase 6 milestone

## Phase 7 — eMAR, Billing & Payroll

### Goal
- Build the medication, finance, and reporting foundation for the next business
  operations layer.

### Checklist
- [ ] Add failing Phase 7 foundation tests for eMAR, billing, payroll, and reporting
- [ ] Create the `/dashboard/emar` route and medication workflow overview
- [ ] Create the `/dashboard/billing` and `/dashboard/payroll` routes
- [ ] Create the `/dashboard/reports` route and analytics overview
- [ ] Validate Phase 6 + Phase 7 proof set and build
- [ ] Commit the verified Phase 7 milestone

## Phase 3 — Staff & HR records ✅ VERIFIED

- [x] Staff list + create + detail + edit routes exist and are wired through the
      action layer
- [x] Staff HR records cover DBS, training, availability, unavailability,
      mileage, supervision, and disciplinary surfaces
- [x] Numeric form values are converted before validation (`miles`, `amount`,
      `hoursPerWeek`, etc. are numbers, not strings)
- [x] The form helper accepts `step` so decimal inputs render and validate
      correctly in the UI
- [x] `npm run type-check` passed
- [x] `npm test -- --runInBand --testPathPatterns="phase3/staff"` passed
- [x] `npm run build` passed
- [x] Local git repo initialized and the verified state was committed
- [ ] Remote push requires a configured Git remote; this workspace has no
      `origin` URL configured yet

## Phase 9 — Family Portal, Supported Living & Admin

### Goal
- Build the family-access, supported living, and admin foundation for the final
  product layer before launch.

### Checklist
- [ ] Add failing Phase 9 foundation tests for family portal, supported living, and admin
- [ ] Create the `/dashboard/family-portal` route and family access overview
- [ ] Create the `/dashboard/supported-living` route and supported-living overview
- [ ] Create the `/dashboard/admin` route and system configuration overview
- [ ] Validate Phase 8 + Phase 9 proof set and build
- [ ] Commit the verified Phase 9 milestone
