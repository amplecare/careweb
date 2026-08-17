# Lessons learned — AmpleCare AI

Running log of patterns that cost time so we don't pay the same tax twice. Each entry: **Pattern**, **Why it bit us**, **Rule**.

---

## L1 — Pin `@supabase/ssr` and `@supabase/supabase-js` together

**Pattern:** `@supabase/ssr@0.5.x` declared a peer dep of `supabase-js@^2.43.4`, but npm hoisted `supabase-js@2.105.4` (latest). Between those minors, `SupabaseClient<Database>` gained a fourth generic — so `createServerClient<Database>()` returned the **old** 3-generic shape while `SupabaseClient<Database>` from `@supabase/supabase-js` expected the new 4-generic shape. Every typed `.from(...)` query through the SSR client resolved to `never`, even though the same Database type worked through the admin client.

**Why it bit us:** Took two debugging rounds — first thought it was a `Relationships` shape issue, then a join-parser issue, finally caught the version drift.

**Rule:** Whenever upgrading either Supabase package, upgrade BOTH to their latest matching versions. Never let `npm install --no-save @supabase/ssr@latest` run alone. The reliable command:

```bash
npm install @supabase/ssr@latest @supabase/supabase-js@latest
```

If `.from()` results suddenly type as `never`, check `node_modules/@supabase/ssr/package.json` peer dep range vs the installed `supabase-js` version FIRST.

---

## L2 — Hand-maintained `Database` type must use Supabase-generator shape exactly

**Pattern:** Wrote `types/database.ts` using `interface` declarations with named sub-interfaces. supabase-js's `GenericSchema` constraint silently failed to match — every typed query resolved to `never`.

**Why it bit us:** TS gave no error at the type declaration site; the failure only showed up at every call site, far from the cause.

**Rule:** Until we run `npx supabase gen types typescript --project-id <ref>` against a live project, hand-maintained `Database` types MUST use:

- `export type Database = { ... }` — type alias, **not** interface
- Inline `Row`/`Insert`/`Update` object types — **not** named interfaces referenced from inside
- `Relationships: []` on every table (use real FK entries when joins are typed)
- `Views: { [_ in never]: never }` instead of `Record<string, never>`
- Same for `CompositeTypes`

Copy the shape of any file from a real `supabase gen types` output as the canonical template.

---

## L3 — Avoid Supabase select-with-join syntax until types are auto-generated

**Pattern:** `.from('users').select('id, organisations:organisations!users_org_fkey ( name )')` parses fine at runtime but supabase-js's type-parser couldn't match the join against our hand-written `Relationships` array → result typed as `never`.

**Rule:** Until types are auto-generated, prefer two simple queries over a typed join. A second round-trip to Postgres is cheaper than half a day debugging a parser. Once `supabase gen types` is wired in Phase 4, joins can come back.

---

## L4 — Add `organisation_id` to every child table for RLS simplicity

**Pattern:** productspec.md didn't list `organisation_id` on child tables like `visit_notes`, `medication_administrations`, `policy_acknowledgements`. The naïve interpretation would be: RLS checks the parent table's org_id via a join.

**Why it bit us:** Multi-join RLS policies are slow AND fragile — one missing index and reads grind to a halt under tenant scale.

**Rule:** Every new table added in any phase MUST get `organisation_id uuid NOT NULL REFERENCES organisations(id) ON DELETE CASCADE` even if productspec doesn't list it. Single-column tenant isolation is the standard Supabase pattern; the disk-space cost is trivial vs query plan stability.

---

## L5 — TypeScript `never[]` errors point at a missing or wrong `Database` generic

**Pattern:** `error TS2353: Object literal may only specify known properties, and 'name' does not exist in type 'never[]'.`

**Rule:** Read it as "the typed client doesn't know about this table". Either the `Database` type doesn't declare it, the generic isn't reaching the call site (version drift), or the table name is misspelled in `.from(...)`.

---

## L6 — Supabase JWT keys have the project ref baked in — decode before saving

**Pattern:** User pasted what they thought were the right Supabase keys, but one was from a previous project. The keys "worked" against Supabase Auth (which validates JWTs by signature against ALL projects), but the smoke test against `auth.users` showed a count of 1 — leftover from the old project. They could have committed garbage to the wrong DB if migrations had run.

**Rule:** Every Supabase JWT (`eyJ...`) has the project ref in its middle chunk. Base64-decode and check `"ref"` matches the project URL BEFORE saving any key to `.env.local`. Quick check in node:

```js
const payload = JSON.parse(Buffer.from(jwt.split('.')[1], 'base64').toString());
console.log(payload.ref, payload.role);
```

---

## L7 — Supabase direct `db.<ref>.supabase.co` is IPv6-only; use the pooler

**Pattern:** `getaddrinfo ENOTFOUND db.pzcabswfnxydpvsveizs.supabase.co` from Windows/most home networks.

**Rule:** Always connect via the session pooler at `aws-<shard>-<region>.pooler.supabase.com:5432` for migrations. Username is `postgres.<project-ref>`. If you don't know the region+shard, probe — it's a finite list (~50 combos). Once you find the right one, CACHE it in the script (as a hardcoded first candidate).

Cluster shards observed in the wild: `aws-0`, `aws-1`. (Not `aws-2` — those don't exist yet.)

Don't use the transaction pooler on port 6543 for DDL — it doesn't hold a session across statements.

---

## L8 — Pooler `XX000` error code is overloaded — message text tells you the real issue

**Pattern:**
- `XX000 Tenant or user not found` → wrong region/shard, project lives elsewhere
- `28P01 password authentication failed` → right project, wrong password
- `XX000 (ENOTFOUND)` → DNS doesn't resolve at all (wrong hostname)

**Rule:** Always log the full `err.message`, not just `err.code`. The Postgres SQLSTATE alone hides which of three very different failures actually happened.

---

## L9 — Never declare a Supabase project dead on a DNS failure

**Pattern:** `pzcabswfnxydpvsveizs.supabase.co` returned `ENOTFOUND` on every
lookup for an extended stretch, while `supabase.co` and `google.com` resolved
normally in the same command. I reasoned "Supabase's DNS works, this project's
doesn't, therefore the project was deleted" — wrote that into the todo, the
memory files and a status report, and told CCMendel to create a new project.

Minutes later the same hostname resolved and the API answered normally. The
project had never gone anywhere. It was a transient resolver failure that
happened to be very consistent while it lasted.

**Rule:** DNS is the weakest possible evidence about a remote service. Before
concluding a project is gone, make an HTTP request:

```bash
curl -s "https://<ref>.supabase.co/rest/v1/" -H "apikey: <anon-key>"
```

A live project answers with JSON — e.g. `{"message":"Invalid API key","hint":
"Only the service_role API key can be used for this endpoint."}`. **That error
response is proof of life**; a deleted project cannot generate it. Only if the
HTTP call also fails, repeatedly, over minutes, is "gone" a supportable claim.

**The wider rule:** when a diagnosis would put work on the user's plate
("you need to recreate X"), the bar for evidence goes UP, not down. Escalating
to the user is the expensive path — spend an extra 30 seconds confirming
through a second, stronger signal before taking it. State findings
proportionally too: "I can't reach it and I'm not sure why" was true and useful;
"it has been deleted" was neither.

---

## L10 — An empty screen usually means no data, not broken code

**Pattern:** "How do I get to the dashboard?" The dashboard redirected to
`/login`, and login failed. The real cause was mundane: `auth.users` was empty
and `public.users` had zero rows. Four organisations existed with no accounts
attached — leftovers from Phase 1 verification scripts that create orgs and
tear the users back down.

**Rule:** When a signed-in surface can't be reached, count the rows before
suspecting the code. `select count(*)` on `auth.users` and `public.users`
answers "can anyone log in at all?" in one query. And when the answer is no,
the fix is a seed script, not a question to the user — `scripts/seed-demo-agency.mjs`
now provisions a full demo agency (login, org, branches, clients, tags, visits,
alerts) and is idempotent, so it doubles as a reset button.

**Corollary:** when writing a throwaway diagnostic script, print `error`, never
just `data`. My first inspection script silently swallowed
`column organisations.tier does not exist` (my own typo — the column is
`subscription_tier`) and printed empty output, which briefly looked like a
schema drift bug in the app.

---

## L11 — A write whose error you never check is not a feature, it's a rumour

**Pattern:** Every Phase 2 mutation called `logAudit()`, which did:

```ts
await supabase.from('audit_logs').insert({ ... });   // no error check
```

`audit_logs` has a SELECT policy and deliberately **no INSERT policy** — the
table is append-only so a user can't forge or backdate their own paper trail.
So every one of those inserts was rejected by RLS, the returned `error` was
discarded, and the client Audit tab silently stayed empty. Unit tests passed
throughout: they mocked the Supabase client, so they asserted that `insert`
was *called*, never that it *succeeded*.

It surfaced only when I ran the real write path against the live database as a
real signed-in user.

**Rules:**
1. **Never discard a Supabase `error`.** At minimum
   `if (error) console.error(...)`. A swallowed error is a feature that
   silently doesn't exist.
2. **Mock-based tests cannot prove a write works.** They prove the call shape.
   Anything touching RLS needs one integration test against the real database.
   `scripts/verify-phase2.mjs` now does this for the whole Phase 2 surface —
   `npm run verify:phase2`.
3. **Match the client to the policy.** RLS-bound client for anything the user
   owns; admin client *only* where a policy deliberately forbids user writes
   (audit logs) — and say why in a comment, because the next reader will
   assume it's a mistake.
4. **When a test fails, first ask whether the test is wrong.** Two of the
   failures here were my verification script asserting the wrong thing: it
   tried to insert audit rows as the user (correctly rejected) and uploaded a
   `.txt` to an image-only bucket. Rejection was the correct behaviour in both
   cases. The fix was to assert rejection, not to loosen the policy.

---

## L12 — Verify the scope list item by item, not by vibe

**Pattern:** I reported "Phase 2 complete" twice. Both times it wasn't. Only
when I walked the twelve scope bullets in `10phases.md` one at a time, checking
each against real code, did the gaps appear: no client edit screen at all
(`updateClient` written, tested, and unreachable from the UI), so "on hold" —
one of the three statuses the spec names — could never be set; contacts writing
no audit rows; six internal links pointing at routes that didn't exist.

**Rule:** "Complete" is a claim that needs a per-item receipt. For each bullet
in the spec: name the file that implements it, or call it a gap. Cheap checks
that pay for themselves:

- `grep` for every server action and confirm something in the UI calls it —
  an action nothing calls is a feature nobody can reach.
- Extract every `href` and match it against the real route table.
- Extract every `.from(table).select(cols)` and check the columns exist
  against the live schema.

All three found real bugs here. None of them took more than a few minutes.

---

## L13 — Convert form values to the schema type before validation

**Pattern:** The staff mileage form stored `miles` and `amount` as strings even
though the schema expected numbers. The UI also passed a `step` attribute to a
`Field` helper that didn't accept it.

**Why it bit us:** The raw `FormData` values arrive as strings. When you hand
those straight to `zod` / `supabase` payloads, the validation layer rejects them
as type mismatches, and the component fails TypeScript because the helper prop is
missing the `step` field.

**Rule:** Before calling a validation schema or DB insert, coerce the field to the
real shape:

```ts
const miles = formData.get('miles');
const numericMiles = miles === null || String(miles).trim() === '' ? null : Number(String(miles));
```

Also keep custom input props explicit in the shared field helper, e.g. `step?:
string`, and pass it through to the underlying `Input` element.

**Lesson:** The bug was not in the data model — it was in the boundary between
browser form input and typed app state. Convert at the boundary, then the rest of
app code stays clean.
