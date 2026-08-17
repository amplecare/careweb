# AmpleCare Carer App — Complete Plan

**Repo:** `github.com/amplecare/caremobileapp`
**Platform:** React Native (Expo) — iOS + Android
**Backend:** the same Supabase project as the web app
**Status:** plan only, no code yet. Core builds in Phase 4.

This document lists **every** carer-facing feature in the product spec,
including ones we will not build for months. Nothing is omitted. Each feature
carries its tier, the phase it lands in, and how it behaves with no signal.

---

## Contents

1. [Who actually uses this](#1-who-actually-uses-this)
2. [Design principles](#2-design-principles)
3. [Aesthetic direction](#3-aesthetic-direction--field-instrument)
4. [Screen map](#4-screen-map)
5. [Complete feature inventory](#5-complete-feature-inventory) ← every feature
6. [Screen designs](#6-screen-designs)
7. [Offline architecture](#7-offline-architecture)
8. [Technical stack](#8-technical-stack)
9. [Backend work required](#9-backend-work-required)
10. [Accessibility](#10-accessibility)
11. [Build order](#11-build-order)
12. [Risks](#12-risks)
13. [Open questions](#13-open-questions)

---

## 1. Who actually uses this

Every decision below is downstream of this table.

| Reality | What it forces |
| --- | --- |
| 6:45am, dark hallway, one hand full | Enormous tap targets, thumb-zone actions, no two-handed gestures |
| 40 seconds between visits | Every core task ≤ 3 taps |
| Basement flats, thick walls, rural areas | **Offline is the default state, not an error** |
| £120 Android, 3 years old, low storage | Small bundle, modest memory, restrained animation |
| Gloves in winter, wet hands after personal care | 56pt minimum targets |
| Median UK care worker is 45+ | 17pt body minimum, 4.5:1 contrast floor, OS text size respected |
| Often not the user's first language | Plain words, icons **and** labels, never icon-only |
| This is a legal clinical record | Never silently lose data. Never guess for the user |

**The thing that must be unforgettable:** a carer never once wonders *"did that
save?"*

---

## 2. Design principles

1. **Offline is not an error.** No red banners for being underground. The only
   honest message is a count of what is waiting to send.
2. **One screen, one job.** Exactly one primary action, bottom, full-width.
3. **Never lose a word.** Notes autosave locally on every keystroke.
4. **Show, then confirm — never guess.** GPS 200m out? Show the distance, let
   them proceed with a reason. Never block a carer because a sensor disagreed.
5. **The clock is the interface.** Carers think in times. Times get the
   largest, clearest treatment on every screen.
6. **Nothing decorative.** Every pixel earns its place.

---

## 3. Aesthetic direction — "field instrument"

Reference points are professional equipment — a Braun thermometer, cockpit
labelling — not consumer apps. Calm, high-contrast, unmistakably legible.

**Typography**
- **Lexend** for all text. Chosen on evidence: designed to reduce visual stress
  and increase reading speed, with measurable benefit for tired readers and
  readers with dyslexia. Exactly this audience.
- **IBM Plex Mono** for times, durations, distances, GPS accuracy. Tabular
  figures keep `09:15` and `11:00` aligned and stop countdowns jittering.
- Scale: 34 / 28 / 22 / 17 / 15 / 13. Nothing below 13pt. Body is 17.

**Colour** — light-first for sunlight legibility; a true dark theme ships at
the same time for night sits and winter mornings.

| Token | Light | Role |
| --- | --- | --- |
| `ink` | `#0F1417` | Text — near-black, slightly warm |
| `paper` | `#FBFAF8` | Background — warm off-white |
| `surface` | `#FFFFFF` | Cards |
| `now` | `#0E6E63` | Brand teal, carried over from the web app |
| `live` | `#C2410C` | Burnt orange — the visit happening RIGHT NOW |
| `done` | `#15803D` | Completed |
| `alert` | `#B91C1C` | Missed, overdue, safeguarding |

`live` appears at most **once** on screen. That is what makes it findable at a
glance while walking.

**Motion** — `react-native-reanimated`, sparingly. Springs on state change,
200ms cross-fades, firm press states. `expo-haptics` on exactly four events:
check-in, check-out, task complete, medication recorded. Haptics are how you
know it worked without looking.

**Depth** — `expo-blur` on the sticky bottom action bar only, so content
scrolls under it. No glass elsewhere; translucency costs legibility outdoors.

---

## 4. Screen map

```
Launch
  ├─ Not signed in ─► Sign in ─► Biometric enrol
  └─ Signed in ─────► TODAY        ← always opens here, never a menu

Tabs (4, labelled, 56pt)
  ├─ TODAY     Schedule + the live visit
  ├─ CLIENTS   People this carer visits — care plans, risks, access
  ├─ INBOX     Messages, alerts, cover offers
  └─ ME        Availability, swaps, documents, training, expenses

TODAY ─► VISIT DETAIL
            ├─ Check in (GPS)      ─► IN PROGRESS
            ├─ Task checklist
            ├─ Medication (eMAR)   ─► Given / Refused / Not required / PRN
            ├─ Care note           ─► Type, or hold-to-talk
            ├─ Photos & documents
            ├─ Report incident     ─► INCIDENT FORM
            └─ Check out (GPS)     ─► VISIT SUMMARY
```

---

## 5. Complete feature inventory

Every carer-facing feature in the spec. **Tier**: which subscription unlocks
it. **Phase**: when it is built. **Offline**: behaviour with no signal —
_Full_ (works and queues), _Cached_ (read-only from last sync), _Online_
(requires connectivity, degrades honestly).

### A · Access & identity

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| A1 | Email + password sign in | All | 4 | Online |
| A2 | Biometric unlock (Face ID / fingerprint) after first sign-in | All | 4 | Full |
| A3 | Password reset | All | 4 | Online |
| A4 | Session persistence + silent token refresh | All | 4 | Full |
| A5 | Sign out, and remote revoke when a carer leaves | All | 4 | Online |
| A6 | Branch context for multi-branch agencies | Enterprise | 9 | Cached |
| A7 | Tokens stored in Keychain / Keystore, never AsyncStorage | All | 4 | Full |

### B · Schedule & rota

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| B1 | Today's schedule view | All | 4 | Cached |
| B2 | Upcoming days / week view | All | 4 | Cached |
| B3 | Visit details access | All | 4 | Cached |
| B4 | Real-time schedule updates pushed to carers | All | 4 | Online |
| B5 | Travel time between consecutive visits (Maps API) | All | 4 | Cached |
| B6 | Visit type shown (personal care, medication, domestic, social, night sit, waking night) | All | 4 | Cached |
| B7 | Last-minute cover offers — accept or decline in-app | All | 4 | Online |
| B8 | Shift swap requests, carer to carer | All | 4 | Online |
| B9 | Preferred-carer and skill-match context on the visit | Business+ | 4 | Cached |
| B10 | Visit history — what this carer has done | All | 4 | Cached |

### C · Visit execution

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| C1 | GPS-verified check-in | All | 4 | **Full** |
| C2 | GPS-verified check-out | All | 4 | **Full** |
| C3 | Distance-from-client verification with accuracy shown | All | 4 | Full |
| C4 | Reason codes when out of range or no GPS fix | All | 4 | Full |
| C5 | Visit duration tracking | All | 4 | Full |
| C6 | Late-visit warning shown to the carer before the agency escalates | All | 6 | Cached |
| C7 | Missed-visit handling | All | 6 | Full |
| C8 | Visit status management (scheduled / in progress / completed / missed / cancelled) | All | 4 | Full |
| C9 | Cancellation reason capture | All | 4 | Full |
| C10 | Timestamped audit trail on every action | All | 4 | Full |

### D · Care delivery

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| D1 | Task checklist per visit, linked to the care plan | All | 4 | **Full** |
| D2 | Digital care notes | All | 4 | **Full** |
| D3 | **Voice-to-care note AI** — record, Whisper transcribes, Claude structures | Business+ | 8 | Full (audio queues) |
| D4 | Concern flagging from voice notes — falls, pain, confusion, refusals, skin changes, mood | Business+ | 8 | Online |
| D5 | Care plan access, read-only | All | 5 | Cached |
| D6 | Care plan read & acknowledge workflow | All | 5 | Full |
| D7 | Risk assessments — falls, environmental, moving & handling, COSHH | All | 5 | Cached |
| D8 | Client profile — diagnoses, GP, emergency contacts, funding | All | 4 | Cached |
| D9 | Key safe / access code, masked, reveal logged | All | 4 | Cached |
| D10 | Cultural & religious needs | All | 4 | Cached |
| D11 | Preferred carer gender flag | All | 4 | Cached |
| D12 | Photo attachments per visit | All | 4 | Full (queues) |
| D13 | Document attachments per visit | All | 4 | Full (queues) |
| D14 | Daily living support logs — supported living, distinct from care notes | All | 9 | Full |
| D15 | Behaviour support plan access — triggers, strategies | All | 9 | Cached |
| D16 | Behaviour incident logging — antecedent, response, outcome | All | 9 | Full |
| D17 | Outcome progress logs against personalised goals | All | 9 | Full |
| D18 | DoLS flags surfaced prominently on the client | All | 6 | Cached |

### E · Medication — eMAR

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| E1 | MAR chart for this visit | Business+ | 7 | Cached |
| E2 | Dose recording with timestamp | Business+ | 7 | **Full** |
| E3 | Refusal logging, reason mandatory | Business+ | 7 | Full |
| E4 | "Not required" outcome | Business+ | 7 | Full |
| E5 | PRN medication tracking and requests | Business+ | 7 | Full |
| E6 | Controlled drug recording, second confirmation | Business+ | 7 | Full |
| E7 | Carer confirmation workflow for high-risk medications | Business+ | 7 | Full |
| E8 | Covert medication flagging, shown with its authorisation | Business+ | 7 | Cached |
| E9 | Side effects documentation | Business+ | 7 | Full |
| E10 | Storage instructions visible at the point of administration | Business+ | 7 | Cached |
| E11 | Medication schedule and review dates | Business+ | 7 | Cached |
| E12 | Pharmacy contact for this client, one tap to call | Business+ | 7 | Cached |
| E13 | Missed-medication alert triggered to the agency | Business+ | 7 | Full (on sync) |

### F · Incidents & safeguarding

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| F1 | Incident reporting, carer-initiated | All | 5 | **Full** |
| F2 | Categories — fall, medication error, safeguarding, near miss, complaint | All | 5 | Full |
| F3 | Safeguarding concern logging | All | 5 | Full |
| F4 | Immediate action recording | All | 5 | Full |
| F5 | Witness statement capture | All | 5 | Full |
| F6 | Photo evidence attached to an incident | All | 5 | Full (queues) |
| F7 | Automatic escalation to the on-call manager | All | 5/6 | Full (on sync) |
| F8 | Incident status visible to the reporting carer | All | 5 | Cached |

### G · Communication

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| G1 | Secure messaging with the agency | All | 4 | Full (queues) |
| G2 | Push notifications | All | 4/6 | Online |
| G3 | Alert delivery — late visit, missed visit, missed medication, safeguarding, rota change | All | 6 | Online |
| G4 | Do-not-disturb hours per user | All | 6 | Full |
| G5 | Broadcast messages from the agency | All | 6 | Cached |
| G6 | Read receipts | All | 6 | Full |
| G7 | Expiry nudges — DBS, training, right to work | All | 6/8 | Cached |

### H · My work — HR self-service

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| H1 | Availability management — weekly pattern | All | 3/4 | Full |
| H2 | Unavailability requests — sickness, holiday, training, personal, bereavement | All | 3/4 | Full |
| H3 | Shift swap requests | All | 4 | Online |
| H4 | Document uploads — DBS certificate, right to work | All | 3 | Full (queues) |
| H5 | Contract viewing and signing | All | 3 | Online |
| H6 | Onboarding checklist completion | All | 3 | Full |
| H7 | Induction completion | All | 3 | Full |
| H8 | Training records with expiry warnings | All | 3 | Cached |
| H9 | DBS status and expiry countdown | All | 3 | Cached |
| H10 | Supervision records and agreed actions | All | 3 | Cached |
| H11 | Skills matrix — what this carer is signed off for | All | 3 | Cached |
| H12 | Mileage and expense submission | All | 7 | Full (queues) |
| H13 | Payroll summary / payslip stubs | All | 7 | Online |
| H14 | AI onboarding assistant — guides a new carer through their checklist | All | 8 | Online |
| H15 | Personal profile — phone, address, emergency contact | All | 3 | Full |

### I · Offline & sync

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| I1 | Offline-first architecture, SQLite as the source of truth | All | 4 | — |
| I2 | Outbox queue, FIFO per client, drains on reconnect | All | 4 | — |
| I3 | Audio recorded and queued when offline | Business+ | 8 | — |
| I4 | Photo and document queue, resumable uploads | All | 4 | — |
| I5 | Always-visible sync status | All | 4 | — |
| I6 | Conflict detection, flagged to the agency, never silently dropped | All | 4 | — |
| I7 | Idempotency keys so a retry cannot duplicate a record | All | 4 | — |
| I8 | Device clock recorded alongside server receipt time | All | 4 | — |

### J · Platform

| # | Feature | Tier | Phase | Offline |
| --- | --- | --- | --- | --- |
| J1 | Permission flows — location, notifications, camera, microphone, each explained before asking | All | 4 | — |
| J2 | Dark mode | All | 4 | Full |
| J3 | Full accessibility — VoiceOver, TalkBack, dynamic type, reduced motion | All | 4 | Full |
| J4 | OTA updates for same-day JS fixes | All | 4 | — |
| J5 | Crash and error reporting (Sentry) | All | 4 | — |
| J6 | App Store and Play Store presence, screenshots, privacy labels | All | 10 | — |
| J7 | Localisation readiness — no hardcoded strings | All | 4 | — |
| J8 | Battery profiling across a full shift | All | 4 | — |
| J9 | Force-upgrade gate for breaking API changes | All | 10 | — |

**Totals: 89 features.** 42 in Phase 4, the rest arriving with the phase that
owns their data.

---

## 6. Screen designs

### 6.1 TODAY

Opens instantly from cache, before any network call.

```
┌──────────────────────────────────┐
│ Tuesday 18 Aug        ⟳ All sent │  ← sync status, every screen
│                                  │
│ ┌──────────────────────────────┐ │
│ │ NOW · 09:15–10:00            │ │  ← `live`, once per screen
│ │ Doris Fenwick                │ │
│ │ 22 Bury New Road             │ │
│ │ ▸ Personal care · 45 min     │ │
│ │                              │ │
│ │ ██ CHECK IN ██████████████   │ │  ← 64pt, full width
│ └──────────────────────────────┘ │
│                                  │
│ NEXT                             │
│ 11:00  Ronald Pike       45min   │
│ 13:00  Maureen Ellis      1 hr   │
│                                  │
│ DONE                             │
│ 08:00  Albert Nkemdi         ✓   │
└──────────────────────────────────┘
```

The current or next visit is a hero card; everything else is a compact row. A
carer glancing while walking sees exactly one thing. Times in Plex Mono at
22pt, left-aligned so the column scans vertically.

### 6.2 VISIT DETAIL

The bottom button always states the next thing: CHECK IN → tasks → CHECK OUT.
Above it, collapsed by default, one tap each: **Care plan**, **Risks** (red,
always expanded), **Key safe**, **Emergency contact** (one tap to call).

### 6.3 CHECK-IN

GPS in a stone building is unreliable. Capture the truth, never block the
carer.

- 10-second location timeout, then proceed regardless.
- Shows the honest number: *"You're 35m from the address"*, with accuracy.
- Within ~150m: no friction.
- Outside it, or no fix: check in anyway with a one-tap reason (Wrong address
  on file / Client not home / Visiting elsewhere / Poor signal).
- Offline: recorded locally with the fix and device timestamp, queued.

### 6.4 CARE NOTES

Big 17pt text area, autosaving to SQLite on every keystroke. **Hold-to-talk**
records audio for the Business+ voice pipeline. Task checklist above: 56pt
rows, tap anywhere to tick, haptic confirm.

### 6.5 MEDICATION

The highest-stakes screen, deliberately the slowest. One medication per card.
Three explicit outcomes — **Given · Refused · Not required**. Refusal demands a
reason. Controlled and high-risk drugs need a second confirm. **No swipe
gestures anywhere on this screen.**

### 6.6 INCIDENT

Category first, then a plain-language form. Photos optional. Submits offline
and queues; the carer sees "Sent to your manager" the moment it drains.

### 6.7 ME

Availability grid, unavailability requests, swaps, document upload, training
and DBS countdowns, expenses. All of it maps onto Phase 3 tables that already
exist in the database.

---

## 7. Offline architecture

This is where field apps die. Built first, at stage 1, before any features.

**Local database:** `expo-sqlite` + Drizzle. SQLite is the source of truth for
the UI; the server is where it eventually agrees.

**Outbox pattern.** Every mutation writes two rows in one transaction: the
optimistic local change, and a job in `outbox`.

```
action → local write (instant UI) → outbox row
                                       ↓
                     NetInfo online / app foregrounds
                                       ↓
                  drain FIFO, exponential backoff, max 5 tries
                                       ↓
                   success → delete job   failure → flag for review
```

Rules learned from other people's failures:

- **FIFO per client** — a check-out must never arrive before its check-in.
- **Idempotency key** (client-generated UUID) on every job, so a retry after a
  timeout cannot duplicate a visit record.
- **The device clock is not trusted.** Store the device timestamp *and* the
  server receipt time. A wrong phone clock must not corrupt a legal record.
- **Conflicts:** last-write-wins is wrong for care records. If the server row
  changed, flag it to the agency — never silently discard.
- **Never expire the queue.** A job waits a week if it must.
- **Media queues separately** so a 3MB photo cannot block a 200-byte note.

**Sync status**, top-right of every screen:

| State | Shown as |
| --- | --- |
| Everything sent | `⟳ All sent` (quiet grey) |
| Waiting | `⟳ 3 waiting` (amber, tap for list) |
| Failed after retries | `⚠ 1 needs attention` (red, tap to fix) |

---

## 8. Technical stack

| Concern | Choice | Why |
| --- | --- | --- |
| Framework | **Expo (managed)** + expo-router | OTA updates put a bug fix in carers' hands same-day without store review |
| Language | TypeScript strict | Same discipline as the web app |
| Local DB | expo-sqlite + Drizzle | Real SQL offline, typed queries |
| Server state | TanStack Query, SQLite-backed | Cache-first reads, mutation queue |
| Auth | `@supabase/supabase-js` + expo-secure-store | Tokens in Keychain / Keystore |
| Location | expo-location | Foreground-only initially — see open questions |
| Notifications | expo-notifications | Rota changes, urgent messages |
| Audio | expo-av | Voice notes, queued offline |
| Biometrics | expo-local-authentication | Nobody types a password on a doorstep |
| Styling | NativeWind | Tailwind vocabulary shared with the web app |
| Animation | react-native-reanimated | 60fps, runs off the JS thread |
| Errors | Sentry | Field crashes are invisible otherwise |
| Testing | Jest + React Native Testing Library; Maestro for the visit loop | The check-in→check-out path must never regress |

---

## 9. Backend work required

The mobile app shares the Supabase project, so multi-tenant isolation already
verified for Phase 2 protects it for free. Three things are still needed:

1. **Carer-scoped RLS.** Today's policies scope to the organisation, so a carer
   would see *every* client's visits. Phase 4 adds policies restricting
   `role = 'carer'` to rows where `carer_id = auth.uid()`, plus the clients
   they are actually scheduled to visit.
2. **Push token registry.** A `device_tokens` table (user, token, platform,
   last seen) so the alerts engine can reach a specific carer's handset.
3. **Realtime channel for rota changes**, scoped per carer, mirroring the
   pattern already used by the dashboard's visit timeline.

---

## 10. Accessibility

Non-negotiable, and cheaper to build in than retrofit.

- Every target ≥ 44pt; primary actions 56–64pt.
- Contrast ≥ 4.5:1 for text, ≥ 3:1 for icons and borders.
- OS dynamic type honoured to 200% without breaking layout.
- `accessibilityLabel` on every control; VoiceOver and TalkBack tested on the
  core loop before any release.
- Never colour alone — status is always colour **plus** text or icon.
- `prefers-reduced-motion` respected; all animation becomes a cross-fade.

---

## 11. Build order

Ship the core loop first. A carer who can see today's visits, check in, write a
note and check out has a working product. Everything else is enhancement.

| Stage | Scope | Done when |
| --- | --- | --- |
| **0** | Expo scaffold, tokens, fonts, auth, biometrics | A carer signs in and stays signed in |
| **1** | SQLite + outbox + sync indicator, no features on top | Queue survives airplane mode and app kill |
| **2** | TODAY + visit detail, read-only from cache | Schedule readable in flight mode |
| **3** | **GPS check-in / check-out** | Full visit loop works offline end-to-end |
| **4** | Tasks, care notes, photos | A visit produces a complete record |
| **5** | Incidents, messaging, push | Two-way with the agency |
| **6** | eMAR | Medication recorded to CQC standard |
| **7** | Availability, swaps, documents, expenses | Phase 3 HR reachable from the field |
| **8** | Voice-to-note, AI onboarding assistant | Hold-to-talk produces a structured note |
| **9** | Supported living logs, behaviour records | Module 15 complete on mobile |
| **10** | Store submission, privacy labels, force-upgrade gate | Live on both stores |

**Stages 0–3 are the pilot.** That is the minimum worth putting in a real
carer's hands.

---

## 12. Risks

| Risk | Mitigation |
| --- | --- |
| Battery drain kills adoption faster than any bug | Foreground-only GPS at first; measure a full shift before considering background |
| GPS inaccuracy in dense housing wrongly flags carers | Generous radius, reason codes, never block; report accuracy alongside distance |
| A carer loses a long note | Autosave every keystroke; drafts survive force-quit |
| Duplicate records from retries | Client-generated idempotency keys |
| Store review delays a critical fix | Expo OTA for JS; native changes batched |
| Older Android fragmentation | Test on a real £120 device, not a simulator |
| Carers refuse notification or location permissions | App degrades honestly and stays usable; explain each permission before asking |
| eMAR errors carry clinical risk | Slowest screen in the app, no swipes, mandatory reasons, second confirm on high-risk |

---

## 13. Open questions

1. **Background location** — track between visits for better travel-time data,
   or foreground-only for battery and a simpler privacy conversation with
   staff? **Recommendation: foreground-only for the pilot.**
2. **Device ownership** — agency-issued phones or BYOD? BYOD means we cannot
   assume storage, OS version, or permission grants.
3. **Pilot agency** — is there a real agency to test with? Two weeks of one
   real carer's feedback beats a month of assumptions.
4. **Lone-worker safety** — panic button / duress alert is not in the spec, but
   many agencies expect it. Worth adding to Phase 4?
