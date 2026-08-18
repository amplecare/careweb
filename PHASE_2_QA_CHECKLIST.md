# Phase 2 — QA Checklist

> Manual + scripted verification for the Agency Hub core dashboard, client
> management module, document management, and the real-time data layer.
> Every item is a behaviour to confirm against the live Supabase project
> (`pzcabswfnxydpvsveizs`, `eu-west-1`).
>
> Scripted shortcuts live at the bottom of each section.

---

## 1. Dashboard

- [ ] `/dashboard` loads in under 3 seconds (cold cache, normal broadband)
- [ ] All 4 KPI cards show live data (visits today, staff on duty, alerts, CQC)
- [ ] Compliance health meter renders the correct score from
      `get_organisation_compliance_score()`
- [ ] Visit timeline shows today's visits ordered by `scheduled_start`
- [ ] A visit status flipped server-side appears in the timeline within ~5s
      (no page refresh)
- [ ] AlertsWidget shows unresolved alerts, severity badges correct
- [ ] A new alert INSERT appears in the widget without refresh
- [ ] Notification bell shows the right unread count
- [ ] A new notification INSERT bumps the bell badge without refresh
- [ ] Clicking the bell opens the notification panel
- [ ] Mark-as-read clears the unread dot on that row
- [ ] Mark-all-as-read clears the bell badge
- [ ] Trial banner shows the correct `daysLeft` from `organisations.trial_ends_at`
- [ ] Banner colour: **emerald** ≥ 7 days, **amber** 3–6, **red** ≤ 2
- [ ] "Upgrade now" link in the trial banner points to `/dashboard/settings/billing`
- [ ] Sidebar nav highlights the active route (exact match for `/dashboard`,
      prefix match for `/dashboard/clients`, etc.)
- [ ] Locked nav items show padlock + `Biz`/`Ent` tier badge
- [ ] Locked nav items route to `/dashboard/settings/billing?feature=…`
- [ ] Branch selector shows in the header when the org has ≥ 2 branches
- [ ] Mobile sidebar opens/closes via the header hamburger button
- [ ] Body scroll is locked while the mobile sidebar is open

**Scripted shortcut**

```bash
npm test -- --testPathPatterns="phase2/dashboard"
```

Asserts trial banner colour thresholds, dismiss-state, and that
`getDashboardData` issues all 9 queries via a single `Promise.all`.

---

## 2. Client Management

### List view (`/dashboard/clients`)

- [ ] All active clients render in the grid
- [ ] Search (debounced 350ms) filters by first/last name + address
- [ ] Typing a YYYY-MM-DD DOB matches exactly
- [ ] Filter sheet opens, applies, resets to page 1
- [ ] Multi-select status / funding / branch filters stack (logical AND)
- [ ] Active-filter count badge on the Filters button is accurate
- [ ] "Clear all" empties every dimension
- [ ] Pagination shows 20 per page, prev/next disabled at boundaries
- [ ] Empty state appears when no clients match
- [ ] Sort: Name A→Z / Z→A / Newest / Oldest / By status all work
- [ ] Click a card → opens `/dashboard/clients/[id]`
- [ ] Hover on a card reveals the QuickActions ⋯ dropdown
- [ ] QuickActions: View / Add Visit / View Care Plan / Add Incident / Call NOK / Archive

### Profile (`/dashboard/clients/[id]`)

- [ ] Header shows photo (or initials), name, age, DOB, status, funding
- [ ] **Overview** tab — 3 stat tiles + Identity, Home, Medical, Cultural cards
- [ ] Key safe code masked by default; click reveals; eye toggles to closed
- [ ] Address map link opens Google Maps in a new tab
- [ ] **Contacts** tab — NOK row first, badges visible, inline add/edit/delete
- [ ] **Family portal** tab — lists family with portal-access pill + per-row prefs
- [ ] **Documents** tab — uploader + list + viewer (see §3)
- [ ] **Audit trail** tab — chronological list with action icons
- [ ] Archive button confirms, flips status to `discharged`, refreshes

### New client wizard (`/dashboard/clients/new`)

- [ ] Step 1 — Personal details: validates name, DOB in the past, address, UK phone
- [ ] Step 1 — Photo upload writes to the `avatars` bucket
- [ ] Step 2 — Medical: defaults Funding=Private, Status=Active
- [ ] Step 2 — Add ≤ 20 secondary conditions via Enter / + button
- [ ] Step 3 — Exactly one NOK enforced before submit
- [ ] localStorage `caremango:new-client-draft` is wiped after successful submit
- [ ] Refresh mid-wizard resumes at the same step
- [ ] On submit → service_user + contacts + family_members rows created
- [ ] Audit row written with `action=INSERT entity_type=service_user`
- [ ] New client appears in `/dashboard/clients` without manual refresh

**Scripted shortcut**

```bash
npm test -- --testPathPatterns="phase2/clients"
# 13 unit tests pass; 4 DB integration tests skip without RUN_DB_TESTS=1.

DB_PASSWORD='…' RUN_DB_TESTS=1 npm test -- --testPathPatterns="phase2/clients"
```

---

## 3. Documents

- [ ] Drag-and-drop upload works (drop zone highlights on dragover)
- [ ] Click-to-browse upload works
- [ ] Document type dropdown lists all 6 types
- [ ] Optional expiry date saved when provided
- [ ] Progress bar animates during upload
- [ ] Wrong MIME type (e.g. `.exe`) blocked with a clear error before network
- [ ] File over the bucket cap (50 MB for client-documents) blocked with a clear error
- [ ] Successful upload appears in the list immediately (optimistic)
- [ ] List filter by type works; sort by Newest/Expiring-soonest works
- [ ] **Expired** rows show a **red** "Expired Xd ago" badge
- [ ] **Within 30 days** rows show an **amber** "Expires in Xd" badge
- [ ] Far-future rows show a neutral "Expires <date>" badge
- [ ] Click a row → DocumentViewer opens
- [ ] PDFs render in the viewer via `<iframe>`
- [ ] Images render in the viewer via `<img>`
- [ ] Non-previewable types show the fallback card with Download
- [ ] Viewer metadata sidebar shows type, uploader, upload date, expiry, size, MIME
- [ ] Download triggers a native file download via signed URL
- [ ] Delete confirms, removes the storage object **and** the `documents` row

**Scripted shortcut**

```bash
npm test -- --testPathPatterns="phase2/documents"
# 6 unit tests pass; 3 storage integration tests skip without RUN_DB_TESTS=1.

DB_PASSWORD='…' RUN_DB_TESTS=1 npm test -- --testPathPatterns="phase2/documents"
```

---

## 4. Real-time data layer

- [ ] Visits table is in the `supabase_realtime` publication (`select tablename from pg_publication_tables where pubname='supabase_realtime'`)
- [ ] Alerts table is in the publication
- [ ] Notifications table is in the publication
- [ ] `subscribeToVisits` registers INSERT + UPDATE handlers and fires on each
- [ ] `subscribeToAlerts` fires on new alert rows
- [ ] `subscribeToNotifications` is scoped by `user_id` (not `organisation_id`)
- [ ] Unsubscribe closures call `supabase.removeChannel(channel)`
- [ ] `useRealtimeAlerts` drops rows from local state on optimistic resolve
      and rolls back on RLS-blocked writes
- [ ] WebAudio chime plays on `critical` severity inserts **only** when
      `localStorage['caremango:alert-sounds'] === '1'`

**Scripted shortcut**

```bash
npm test -- --testPathPatterns="phase2/realtime"
```

10/10 mock-based tests; full wire-protocol verification is covered manually
against the live Supabase project.

---

## 5. Alert engine & Edge Function

- [ ] `lib/alerts/create.ts` `createAlert` inserts a row with the default
      severity when none is supplied
- [ ] `createAlertWithNotification` fans out one notification per
      admin/manager user in the org
- [ ] `notifyOrganisationManagers(supabase, orgId, payload, [userIds])`
      respects the explicit user list when provided
- [ ] `lib/alerts/rules.ts` `evaluateAlertRules` skips an alert when an
      unresolved one with the same `(alert_type, entity_id)` already exists
- [ ] `late_visit` evaluator picks up visits where `scheduled_start <
      now() - threshold` and `status = 'scheduled'`
- [ ] `missed_visit` evaluator picks up visits where `scheduled_end <
      now() - threshold` and `status = 'scheduled'`
- [ ] `care_plan_review_due` evaluator picks up plans where `created_at <
      now() - threshold days` and `status = 'active'`
- [ ] Edge Function `supabase/functions/alert-evaluator/index.ts` deploys
      cleanly via `supabase functions deploy alert-evaluator`
- [ ] pg_cron job is registered to invoke the function every 15 minutes
- [ ] Each run inserts an `audit_logs` row with action `CRON_ALERT_EVALUATOR`

---

## 6. Performance & accessibility

- [ ] No console errors on `/dashboard`, `/dashboard/clients`,
      `/dashboard/clients/[id]`, `/dashboard/clients/new`
- [ ] Layouts pass a quick eye-check at 375 px (iPhone SE width)
- [ ] Sidebar / header / notification panel are keyboard-navigable
- [ ] Escape closes: filters sheet, notification panel, document viewer,
      user menu, quick actions dropdown
- [ ] Loading skeletons appear in the notification panel while the initial
      list loads
- [ ] Empty states show on every list (clients, documents, audit, family)

---

## Sign-off

| Role | Name | Date | ✓ |
| --- | --- | --- | --- |
| Engineering | | | |
| Product | | | |
| Compliance | | | |
