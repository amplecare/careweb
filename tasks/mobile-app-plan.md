# AmpleCare Carer App — Design & Build Plan

Repo: `github.com/amplecare/caremobileapp` · React Native (Expo) · iOS + Android
Status: **Plan only.** No code written yet. Builds in Phase 4.

---

## 1. Who actually uses this

Every design decision below is downstream of this. A care worker's phone is not
a lifestyle device, it is a tool used in the worst possible conditions:

| Reality | What it forces |
| --- | --- |
| 6:45am, dark hallway, one hand full of a shopping bag | Enormous tap targets, thumb-zone actions, no two-handed gestures |
| Standing in a doorway, 40 seconds between visits | Every core task ≤ 3 taps. No hunting through menus |
| Basement flats, rural Wales, lifts, thick walls | **Offline is the default state, not an error condition** |
| £120 Android phone, 3 years old, low storage | Small bundle, modest memory, no heavy animation |
| Gloves in winter; wet hands after personal care | 56pt minimum targets, no small close buttons |
| Median UK care worker is 45+; many have presbyopia | 17pt body minimum, 4.5:1 contrast floor, respects OS text size |
| Often not the user's first language | Plain words, icons *and* labels, never icon-only |
| Legally significant: this is a clinical record | Never silently lose data. Never guess on the user's behalf |

**The one thing that must be unforgettable:** a carer never once wonders
*"did that save?"* Sync state is always visible, always honest.

---

## 2. Design principles

1. **Offline is not an error.** No red banners for being underground. The app
   works; the queue drains later. The only honest message is a count of what's
   waiting.
2. **One screen, one job.** Each screen has exactly one primary action, at the
   bottom, thumb-reachable, full-width.
3. **Never lose a word.** Care notes autosave locally on every keystroke. A
   crash, a dead battery, or a slammed car door loses nothing.
4. **Show, then confirm — never guess.** GPS 200m out? Show the distance and
   let them check in with a reason. Never block a carer from doing their job
   because a sensor disagreed.
5. **The clock is the interface.** Carers think in times, not lists. Times get
   the largest, clearest treatment on every screen.
6. **Nothing decorative.** Every pixel earns its place or is removed. This is
   an instrument, not an experience.

---

## 3. Aesthetic direction — "field instrument"

Not a consumer app. The reference points are professional equipment: a Braun
thermometer, a Leica dial, aircraft cockpit labelling. Calm, high-contrast,
unmistakably legible, quietly premium. Confidence through restraint.

**Typography**
- **Lexend** (`@expo-google-fonts/lexend`) for everything textual. Chosen on
  evidence, not taste: it was designed to reduce visual stress and increase
  reading speed, and it measurably helps tired readers and readers with
  dyslexia. Exactly the audience.
- **IBM Plex Mono** for times, durations, distances and GPS accuracy. Tabular
  figures mean `09:15` and `11:00` align in a column and never jitter as a
  countdown ticks. It also gives the app its instrument character.
- Scale: 34 / 28 / 22 / 17 / 15 / 13. **Nothing below 13pt, ever.** Body is 17.

**Colour** — light-first, because most visits are daytime and sunlight
legibility beats mood. A true dark theme ships at the same time for night sits
and early winter mornings.

| Token | Light | Role |
| --- | --- | --- |
| `ink` | `#0F1417` | Text. Near-black, slightly warm |
| `paper` | `#FBFAF8` | Background. Warm off-white, not clinical white |
| `surface` | `#FFFFFF` | Cards |
| `now` | `#0E6E63` | Brand teal — carries over from the web app |
| `live` | `#C2410C` | Burnt orange: the visit happening RIGHT NOW |
| `done` | `#15803D` | Completed |
| `alert` | `#B91C1C` | Missed, overdue, safeguarding |

One accent dominates per screen. `live` appears at most once on screen, ever —
that is what makes it findable at a glance.

**Motion** — `react-native-reanimated`, and sparing. Springs on state change,
a 200ms cross-fade between screens, a satisfying press-state on the big
buttons. `expo-haptics` on exactly four events: check-in, check-out, task
complete, medication recorded. Haptics are how you know it worked when you
can't look at the screen.

**Depth** — light use of `expo-blur` on the sticky bottom action bar only, so
the schedule scrolls under it and the primary action always floats clear. No
glass elsewhere; translucency costs legibility in sunlight.

---

## 4. Screen map

```
Launch
  └─ Not signed in ──────► Sign in (email + password, biometric after first)
  └─ Signed in ──────────► TODAY  ← the app always opens here, never a menu

Tab bar (4 tabs, labelled, 56pt targets)
  ├─ TODAY      Schedule + the live visit
  ├─ CLIENTS    People this carer visits; care plans, risks, key safe
  ├─ INBOX      Messages from the agency + alerts
  └─ ME         Availability, shift swaps, documents, payslip stubs, settings

TODAY
  └─ Visit card ─► VISIT DETAIL
                     ├─ Check in (GPS)      ─► IN PROGRESS
                     ├─ Tasks checklist
                     ├─ Medication (eMAR)   ─► Record / refuse / PRN
                     ├─ Care note           ─► Type, or hold-to-talk
                     ├─ Add photo
                     ├─ Report incident     ─► INCIDENT FORM
                     └─ Check out (GPS)     ─► VISIT SUMMARY
```

Four tabs is the ceiling. Everything else lives one level down.

---

## 5. The screens

### 5.1 TODAY — the screen that matters

Opens instantly from cold, from cache, before any network call.

```
┌──────────────────────────────────┐
│ Tuesday 18 Aug        ⟳ All sent │  ← sync status, always visible
│                                  │
│ ┌──────────────────────────────┐ │
│ │ NOW · 09:15–10:00            │ │  ← `live`, one per screen
│ │ Doris Fenwick                │ │
│ │ 22 Bury New Road             │ │
│ │ ▸ Personal care · 45 min     │ │
│ │                              │ │
│ │ ██ CHECK IN ██████████████   │ │  ← 64pt, full width
│ └──────────────────────────────┘ │
│                                  │
│ NEXT                             │
│ 11:00  Ronald Pike      ✓ 45min │
│ 13:00  Maureen Ellis      1 hr  │
│                                  │
│ DONE                             │
│ 08:00  Albert Nkemdi         ✓  │
└──────────────────────────────────┘
```

- The current or next visit is a **hero card**; everything else is a compact
  row. A carer glancing while walking sees exactly one thing.
- Times in Plex Mono, 22pt, left-aligned so the column scans vertically.
- Pull-to-refresh, but the app also refreshes silently on focus.
- Empty state: *"No visits today."* — not an illustration, not a joke.

### 5.2 VISIT DETAIL

Everything needed to do the visit, and nothing else. Before check-in the
primary action is CHECK IN. After check-in the same slot becomes the task
list, then CHECK OUT. **The bottom button always tells you the next thing.**

Above it, collapsed by default and one tap to open:
- **Care plan** — what this person needs, in their own words
- **Risks & alerts** — falls risk, DoLS, allergies. Red, always expanded
- **Key safe / access** — masked, tap to reveal, logged when revealed
- **Emergency contact** — one tap to call

### 5.3 CHECK-IN — the hardest screen to get right

GPS in a stone building is unreliable. The rule: **capture the truth, never
block the carer.**

- Requests location with a 10-second timeout, then proceeds regardless.
- Shows the honest number: *"You're 35m from the address"* — with accuracy.
- Within ~150m: check in, no friction.
- Outside it, or no fix: check in anyway, but ask *why* from a one-tap list
  (Wrong address on file / Client not home / Visiting elsewhere / Poor signal).
  The agency sees the reason. Nobody is accused of anything.
- Offline: recorded locally with the GPS fix and device timestamp, queued.

### 5.4 CARE NOTES

- Big text area, 17pt, autosaves to SQLite on every keystroke.
- **Hold-to-talk** records audio (Business+ tier → Whisper → Claude structures
  it, per Phase 8). Audio is stored on device and uploads when there's signal,
  exactly as the spec requires.
- Task checklist above the notes: 56pt rows, tap anywhere to tick, haptic
  confirm, strike-through and `done` colour.

### 5.5 MEDICATION (eMAR, Business+)

The highest-stakes screen. Deliberately the slowest.

- One medication per card. Name, dose, route, time due — nothing else.
- Three explicit outcomes: **Given** · **Refused** · **Not required**.
- Refused demands a reason before it can be saved.
- Controlled drugs and high-risk medications require a second confirm.
- No swipe gestures anywhere on this screen. Swipes are for email, not
  medication.

### 5.6 ME

Availability grid, unavailability requests (sickness / holiday), shift swap
requests, DBS and right-to-work uploads, onboarding checklist. All of this maps
straight onto the Phase 3 tables already in the database.

---

## 6. Offline architecture — the make-or-break

This is where field apps die. Design it first, not last.

**Local database:** `expo-sqlite` with Drizzle. SQLite is the source of truth
for the UI; the server is where it eventually agrees.

**Outbox pattern.** Every mutation writes two rows in one transaction: the
optimistic local change, and a job in `outbox`. A background task drains the
outbox whenever connectivity returns.

```
action → local write (instant UI) → outbox row
                                       ↓
                       NetInfo says online / app foregrounds
                                       ↓
                    drain FIFO, exponential backoff, max 5 tries
                                       ↓
                     success → delete job    failure → flag for review
```

**Rules learned from other people's failures:**
- **FIFO per client.** A check-out must never arrive before its check-in.
- **Idempotency key** (client-generated UUID) on every job, so a retry after a
  timeout can't create a duplicate visit record.
- **The clock is not trusted.** Store both the device timestamp and the server
  receipt time. A phone with a wrong clock must not corrupt a legal record.
- **Conflicts:** last-write-wins is wrong for care records. If the server row
  changed since the carer's copy, the job is flagged and surfaced to the
  agency, never silently discarded.
- **Never expire the queue.** A job sits there for a week if it must.
- **Audio and photos** queue as file references, uploaded separately with
  resumable uploads, so a 3MB photo can't block a 200-byte care note.

**Visible sync state**, top-right of every screen, in one of three states:

| State | Shown as |
| --- | --- |
| Everything sent | `⟳ All sent` (quiet grey) |
| Waiting | `⟳ 3 waiting` (amber, tappable → list) |
| Failed after retries | `⚠ 1 needs attention` (red, tappable → fix) |

---

## 7. Technical stack

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | **Expo (managed)** + expo-router | OTA updates matter enormously: a bug fix reaches carers same-day without waiting on App Store review |
| Language | TypeScript strict | Same discipline as the web app |
| Local DB | expo-sqlite + Drizzle | Real SQL offline; typed queries |
| Server state | TanStack Query, SQLite-backed | Cache-first reads, mutation queue |
| Auth | `@supabase/supabase-js` + expo-secure-store | Tokens in the Keychain / Keystore, never AsyncStorage |
| Location | expo-location | Foreground only at first — background tracking is a privacy and battery decision to take deliberately, with carers told plainly |
| Notifications | expo-notifications | Rota changes, urgent messages |
| Audio | expo-av | Voice notes, queued offline |
| Biometrics | expo-local-authentication | Face/fingerprint after first sign-in — nobody types a password on a doorstep |
| Styling | NativeWind | Tailwind vocabulary shared with the web app |
| Errors | Sentry | Field crashes are invisible otherwise |

**Backend:** the *same* Supabase project. Same RLS, same tables. A carer's
token is scoped by the same `organisation_id` policy the web app uses — which
means the multi-tenant isolation already verified for Phase 2 protects the
mobile app for free.

**One new thing needed server-side:** carers must only see *their own*
visits. Today's RLS scopes to the organisation. Phase 4 adds a policy so
`role = 'carer'` sees only rows where `carer_id = auth.uid()`.

---

## 8. Accessibility — non-negotiable

- Every target ≥ 44pt, primary actions 56–64pt.
- Contrast ≥ 4.5:1 for all text; ≥ 3:1 for icons and borders.
- Honours OS dynamic type up to 200% without breaking layout.
- Every control has an `accessibilityLabel`; VoiceOver and TalkBack tested on
  the core loop before release.
- Never colour alone: status is always colour **plus** text or icon.
- `prefers-reduced-motion` respected — all animation becomes a cross-fade.

---

## 9. Build order

Ship the core loop first. A carer who can see today's visits, check in, write a
note and check out has a working product; everything else is enhancement.

| Stage | Scope | Done when |
| --- | --- | --- |
| **0** | Expo scaffold, design tokens, fonts, Supabase auth, biometrics | A carer can sign in and stay signed in |
| **1** | SQLite + outbox + sync indicator, with no features on top | Queue survives airplane mode and app kill |
| **2** | TODAY + visit detail (read-only, from cache) | Schedule readable with the phone in flight mode |
| **3** | **Check in / check out with GPS** | Full visit loop works offline end-to-end |
| **4** | Tasks + care notes + photos | A visit produces a complete record |
| **5** | Incidents + messaging + push | Two-way with the agency |
| **6** | eMAR (Business+) | Medication recorded to CQC standard |
| **7** | Availability, shift swaps, document upload | Phase 3 HR tables reachable from the field |
| **8** | Voice-to-note (Business+, Phase 8 AI) | Hold-to-talk produces a structured note |

Stages 0–3 are the minimum worth putting in a carer's hands for a pilot.

---

## 10. Risks

| Risk | Mitigation |
| --- | --- |
| Battery drain kills adoption faster than any bug | Foreground-only GPS at first; measure a full shift before considering background tracking |
| GPS inaccuracy in dense housing wrongly flags carers | Generous radius, reason codes, never block. Report accuracy alongside distance |
| A carer loses a long note | Autosave every keystroke to SQLite; drafts survive force-quit |
| Duplicate records from retries | Client-generated idempotency keys |
| Store review delays a critical fix | Expo OTA for JS fixes; native changes batched |
| Older Android fragmentation | Test on a real £120 device, not just a simulator |

---

## 11. Open questions for CCMendel

1. **Background location** — track carers between visits (better travel-time
   data, Phase 4 rota accuracy) or foreground-only (better battery, far easier
   privacy conversation with staff)? My recommendation: **foreground-only for
   the pilot.**
2. **Device ownership** — agency-issued phones or carers' own (BYOD)? BYOD
   means we cannot assume storage, OS version, or that they'll accept
   notification permissions.
3. **Pilot agency** — is there a real agency to test with? Two weeks of one
   real carer's feedback is worth more than a month of my assumptions.
