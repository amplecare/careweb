# Phase 1 — QA Checklist

> Run through this checklist before declaring Phase 1 done. Every item is a
> manual or scripted check that proves a specific behaviour works against
> the live Supabase project (`pzcabswfnxydpvsveizs`, `eu-west-1`).
>
> Scripted shortcuts are linked at the bottom of each section.

---

## 1. Authentication

- [ ] Can sign up as a new organisation (`/signup` form completes without errors)
- [ ] `organisations` row is created with `subscription_tier = 'basic'` and `trial_ends_at ≈ now() + 14 days`
- [ ] `branches` row is created with `is_main_branch = true`
- [ ] `users` row is created with `role = 'admin'`, linked to the org and main branch
- [ ] `connect_agency_profiles` row is auto-created by the
      `trg_auto_create_connect_profile` trigger with `listed = true`
- [ ] Verification email is received at the signup address
- [ ] Clicking the verification link signs the user in
- [ ] First post-signup login redirects to `/onboarding` (because
      `onboarding_completed_at` is `null`)
- [ ] All 5 onboarding steps complete without losing data
- [ ] Refresh during onboarding resumes at the same step (localStorage)
- [ ] Skip-to-dashboard button is visible from step 3 onward and works
- [ ] After "Go to Dashboard" the user lands on `/dashboard`;
      `organisations.onboarding_completed_at` is no longer null
- [ ] Subsequent logins go straight to `/dashboard`
- [ ] Logout (`/api/...` button or `/login` page) clears the session cookie
- [ ] Unauthenticated `GET /dashboard` redirects to `/login?redirect=/dashboard`
- [ ] `/forgot-password` sends a real reset email
- [ ] Reset-password link lands on `/reset-password` and updates the password

**Scripted shortcut**

```bash
npm run verify:phase1
```

Runs all four `scripts/verify-*.mjs` scripts which assert the same DB state.

---

## 2. Multi-tenancy & Security

- [ ] Organisation A's signed-in user cannot read any of Organisation B's
      rows via the anon Supabase client (RLS enforced)
- [ ] Every list query returns only the caller's organisation's rows
- [ ] Avatars bucket: anon user can `SELECT` (read public logos) but cannot
      `INSERT` or `DELETE` under another org's prefix
- [ ] All 6 private buckets (`client-documents`, `staff-documents`,
      `visit-attachments`, `audio-recordings`, `exports`, `policy-documents`)
      reject reads / writes from outside the caller's org
- [ ] `SELECT count(*) FROM pg_tables t WHERE schemaname='public' AND NOT
      EXISTS (SELECT 1 FROM pg_class c JOIN pg_namespace n ON
      c.relnamespace=n.oid WHERE n.nspname='public' AND c.relname=t.tablename
      AND c.relrowsecurity=true)` returns `0`

**Scripted shortcut**

```bash
DB_PASSWORD='…' RUN_DB_TESTS=1 npm run test:db -- auth schema
```

---

## 3. Feature gates

- [ ] Basic-tier org sees `<UpgradePrompt>` on any Business feature
- [ ] Business-tier org sees Business features rendered normally
- [ ] Enterprise-tier org sees every feature rendered normally
- [ ] `<UpgradePrompt feature="emar" />` displays "Business" and "£279.99"
- [ ] `<UpgradePrompt feature="multi_branch_management" />` displays
      "Enterprise" and "Contact us" with the CTA pointing to `/contact`
- [ ] Trial active badge shows `X days left` while `trial_ends_at > now()`
- [ ] When `trial_ends_at < now()`, the trial-expired path blocks gated
      access (currently relies on `requireFeature` throwing — see
      `lib/features/server.ts`)
- [ ] `useTrialStatus()` returns `{ isActive, isExpired, daysLeft }`
      consistent with `trial_ends_at`

**Scripted shortcut**

```bash
npm test
```

Covers every helper + component-level gate / prompt in
`__tests__/phase1/features.test.tsx`.

---

## 4. Database & storage

- [ ] At least 50 tables exist in the `public` schema
- [ ] All Phase 1 enums exist with the documented values:
      `subscription_tier`, `org_type`, `user_role`, etc.
- [ ] All 7 storage buckets exist with the right size limits and MIME types
      (per `supabase/migrations/20240101000005_storage_v2.sql`)
- [ ] `public.get_storage_path('client-documents', org_id, entity_id, 'x.pdf')`
      returns `<org_id>/<entity_id>/x.pdf`
- [ ] `INSERT INTO visits ...` causes a new row to land in `audit_logs`
      (trigger `trg_audit_visits`)
- [ ] `get_organisation_compliance_score(org_id)` returns `100` for a fresh org

**Scripted shortcut**

```bash
DB_PASSWORD='…' RUN_DB_TESTS=1 npm run test:db -- schema
```

---

## 5. CI / CD

- [ ] `.github/workflows/ci.yml` runs on every PR to `main` or `develop`
- [ ] CI workflow runs type check → lint → format check → tests → Next build
- [ ] `npm run type-check` returns zero errors locally
- [ ] `npm run lint` returns zero errors locally
- [ ] `npm run format:check` returns zero errors locally
- [ ] `npm test` is green
- [ ] `npm run build` completes without errors
- [ ] Status comment from `actions/github-script` appears on every PR
- [ ] Push to `develop` triggers `deploy-staging.yml` (Supabase migrations
      then Vercel preview)
- [ ] Push to `main` triggers `deploy-production.yml` (Supabase migrations
      then Vercel prod then `softprops/action-gh-release` tag)

**Required secrets (set in GitHub → Settings → Secrets and variables → Actions):**

| Secret | Used by |
| --- | --- |
| `VERCEL_TOKEN` | both deploy workflows |
| `VERCEL_ORG_ID` | both deploy workflows |
| `VERCEL_PROJECT_ID` | both deploy workflows |
| `SUPABASE_ACCESS_TOKEN` | both deploy workflows |
| `SUPABASE_PROJECT_REF_STAGING` | `deploy-staging.yml` |
| `SUPABASE_DB_PASSWORD_STAGING` | `deploy-staging.yml` |
| `SUPABASE_PROJECT_REF_PRODUCTION` | `deploy-production.yml` |
| `SUPABASE_DB_PASSWORD_PRODUCTION` | `deploy-production.yml` |

---

## 6. Performance & polish

- [ ] Login completes in under 2 seconds (cold cache, normal broadband)
- [ ] `/dashboard` initial render is under 3 seconds
- [ ] No console errors on `/`, `/login`, `/signup`, `/onboarding`, `/dashboard`
- [ ] All pages render correctly at 375 px (iPhone SE / 11 Pro mobile width)
- [ ] Tab order and focus rings are present on every interactive control

---

## Sign-off

| Role | Name | Date | ✓ |
| --- | --- | --- | --- |
| Engineering | | | |
| Product | | | |
| Compliance | | | |
