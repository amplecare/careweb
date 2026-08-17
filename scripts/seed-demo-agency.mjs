// Creates a ready-to-use demo agency: a confirmed login, an organisation,
// two branches, and enough realistic data that the dashboard demonstrates
// itself instead of rendering empty states.
//
// Mirrors the provisioning order in `app/actions/auth.ts` → signUp():
//   auth user → organisation → main branch → public.users row
// then layers sample clients / visits / alerts / tags on top.
//
// Safe to re-run: if the login already exists it stops and prints the
// credentials rather than creating a duplicate agency.
//
//   node scripts/seed-demo-agency.mjs

import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadEnv({ path: '.env.local' });

// Credentials come from the environment so a working login never lives in
// source control. Both are set in .env.local (gitignored); .env.example
// documents them.
const EMAIL = process.env.DEMO_EMAIL ?? 'demo@amplecare.co.uk';
const PASSWORD = process.env.DEMO_PASSWORD;

if (!PASSWORD) {
  console.error(
    'Set DEMO_PASSWORD in .env.local (any strong password) before seeding.',
  );
  process.exit(1);
}

const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  { auth: { persistSession: false } },
);

const die = (label, error) => {
  console.error(`\n❌ ${label}: ${error?.message ?? error}`);
  process.exit(1);
};

// Each step below is find-or-create, so a partial run (a bad enum value, a
// dropped connection) can simply be re-run rather than unpicked by hand.

// --- 1) Auth user (pre-confirmed so there's no email round-trip) -----------
const { data: existing } = await admin.auth.admin.listUsers();
const priorUser = existing?.users?.find((u) => u.email === EMAIL);

let userId;
if (priorUser) {
  userId = priorUser.id;
  console.log(`· Auth user already exists (${EMAIL})`);
} else {
  const { data: authUser, error: authError } = await admin.auth.admin.createUser({
    email: EMAIL,
    password: PASSWORD,
    email_confirm: true,
    user_metadata: { first_name: 'CCMendel', last_name: 'Demo' },
  });
  if (authError || !authUser?.user) die('create auth user', authError);
  userId = authUser.user.id;
  console.log(`✓ Auth user created (${EMAIL})`);
}

// --- 2) Organisation --------------------------------------------------------
// Enterprise tier so every feature gate is open — the point of a demo is to
// see the whole product. Trial ends in 9 days so the trial banner renders in
// its "relaxed" emerald state.
const trialEnds = new Date();
trialEnds.setDate(trialEnds.getDate() + 9);

const { data: priorOrg } = await admin
  .from('organisations')
  .select('id')
  .eq('email', EMAIL)
  .maybeSingle();

const { data: org, error: orgError } = priorOrg
  ? { data: priorOrg, error: null }
  : await admin
  .from('organisations')
  .insert({
    name: 'Northside Care Services',
    org_type: 'domiciliary',
    subscription_tier: 'enterprise',
    email: EMAIL,
    phone: '+441612000000',
    address: '14 Oldham Road, Manchester, M4 5EE',
    trial_ends_at: trialEnds.toISOString(),
    onboarding_completed_at: new Date().toISOString(),
  })
  .select('id')
  .single();
if (orgError || !org) die('create organisation', orgError);
console.log(priorOrg ? '· Organisation already exists' : '✓ Organisation created (Northside Care Services, enterprise tier)');

// --- 3) Branches ------------------------------------------------------------
// Two, so the header branch selector and the branch-management screen both
// have something real to show.
const { data: priorBranches } = await admin
  .from('branches')
  .select('id, is_main_branch')
  .eq('organisation_id', org.id);

const { data: branches, error: branchError } = priorBranches && priorBranches.length
  ? { data: priorBranches, error: null }
  : await admin
  .from('branches')
  .insert([
    {
      organisation_id: org.id,
      name: 'Manchester North',
      address: '14 Oldham Road, Manchester, M4 5EE',
      phone: '+441612000000',
      cqc_location_id: '1-123456789',
      is_main_branch: true,
    },
    {
      organisation_id: org.id,
      name: 'Salford',
      address: '3 Chapel Street, Salford, M3 5JT',
      phone: '+441612000001',
      cqc_location_id: '1-987654321',
      is_main_branch: false,
    },
  ])
  .select('id, is_main_branch');
if (branchError || !branches) die('create branches', branchError);
const mainBranch = branches.find((b) => b.is_main_branch) ?? branches[0];
console.log(priorBranches && priorBranches.length ? '· Branches already exist' : '✓ Two branches created');

// --- 4) public.users --------------------------------------------------------
const { error: userError } = await admin.from('users').upsert({
  id: userId,
  organisation_id: org.id,
  branch_id: mainBranch.id,
  email: EMAIL,
  first_name: 'CCMendel',
  last_name: 'Demo',
  role: 'admin',
  phone: '+441612000000',
  is_active: true,
});
if (userError) die('create public.users row', userError);
console.log('✓ Admin profile linked');

// --- 5) Clients -------------------------------------------------------------
const clientSeed = [
  { first_name: 'Doris',  last_name: 'Fenwick', dob: '1938-04-12', address: '22 Bury New Road, Manchester, M8 8EL',  primary_diagnosis: 'Vascular dementia',  funding_type: 'council', status: 'active' },
  { first_name: 'Ronald', last_name: 'Pike',    dob: '1945-11-02', address: '7 Kersal Way, Salford, M7 3SD',          primary_diagnosis: 'Parkinson’s disease', funding_type: 'nhs',     status: 'active' },
  { first_name: 'Maureen',last_name: 'Ellis',   dob: '1941-07-25', address: '104 Cheetham Hill Road, Manchester, M8 8PZ', primary_diagnosis: 'COPD',           funding_type: 'private', status: 'active' },
  { first_name: 'Albert', last_name: 'Nkemdi',  dob: '1950-01-19', address: '55 Broughton Lane, Salford, M7 1TL',     primary_diagnosis: 'Type 2 diabetes',   funding_type: 'council', status: 'active' },
  { first_name: 'Joyce',  last_name: 'Hartley', dob: '1936-09-30', address: '9 Heaton Park Road, Manchester, M9 0QD', primary_diagnosis: 'Post-stroke care',  funding_type: 'mixed',   status: 'on_hold' },
];

const { data: priorClients } = await admin
  .from('service_users')
  .select('id, first_name')
  .eq('organisation_id', org.id);

const { data: clients, error: clientError } = priorClients && priorClients.length
  ? { data: priorClients, error: null }
  : await admin
  .from('service_users')
  .insert(
    clientSeed.map((c, i) => ({
      ...c,
      organisation_id: org.id,
      branch_id: branches[i % branches.length].id,
      preferred_carer_gender: i % 3 === 0 ? 'female' : 'no_preference',
      secondary_conditions: [],
    })),
  )
  .select('id, first_name');
if (clientError || !clients) die('create clients', clientError);
console.log(priorClients && priorClients.length ? `· ${clients.length} clients already exist` : `✓ ${clients.length} clients created`);

// --- 6) Tags ----------------------------------------------------------------
const tagSeed = [
  ['Falls risk', 0], ['Dementia', 0], ['Lives alone', 0],
  ['Falls risk', 1], ['Mobility support', 1],
  ['Oxygen therapy', 2], ['Lives alone', 2],
  ['Diabetes', 3],
  ['DoLS', 4], ['Falls risk', 4],
];
const { count: tagCount } = await admin.from('tags').select('id', { count: 'exact', head: true }).eq('organisation_id', org.id);
const { error: tagError } = tagCount ? { error: null } : await admin.from('tags').insert(
  tagSeed.map(([tag, idx]) => ({
    organisation_id: org.id,
    entity_type: 'service_user',
    entity_id: clients[idx].id,
    tag,
    created_by: userId,
  })),
);
if (tagError) die('create tags', tagError);
console.log(tagCount ? '· Tags already applied' : `✓ ${tagSeed.length} tags applied`);

// --- 7) Today's visits ------------------------------------------------------
// Spread across the day with mixed statuses so the timeline shows completed,
// in-progress and upcoming states at once.
const at = (hour, minute = 0) => {
  const d = new Date();
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
};
const now = new Date().getHours();

const visitSeed = [
  { idx: 0, start: at(8),  end: at(8, 45),  type: 'personal_care' },
  { idx: 1, start: at(9, 30), end: at(10, 15), type: 'medication' },
  { idx: 2, start: at(11), end: at(11, 45), type: 'personal_care' },
  { idx: 3, start: at(13), end: at(14),    type: 'domestic' },
  { idx: 0, start: at(16), end: at(16, 45), type: 'personal_care' },
  { idx: 4, start: at(19), end: at(20),    type: 'medication' },
];

const { count: visitCount } = await admin.from('visits').select('id', { count: 'exact', head: true }).eq('organisation_id', org.id);
const { error: visitError } = visitCount ? { error: null } : await admin.from('visits').insert(
  visitSeed.map((v) => {
    const startHour = new Date(v.start).getHours();
    // Past visits read as completed, the current hour as in progress, the
    // rest as still scheduled — whatever time of day this is run.
    const status =
      startHour < now ? 'completed' : startHour === now ? 'in_progress' : 'scheduled';
    return {
      organisation_id: org.id,
      service_user_id: clients[v.idx].id,
      scheduled_start: v.start,
      scheduled_end: v.end,
      status,
      visit_type: v.type,
    };
  }),
);
if (visitError) die('create visits', visitError);
console.log(visitCount ? '· Visits already scheduled' : `✓ ${visitSeed.length} visits scheduled for today`);

// --- 8) Alerts --------------------------------------------------------------
const minutesAgo = (m) => new Date(Date.now() - m * 60_000).toISOString();
const { count: alertCount } = await admin.from('alerts').select('id', { count: 'exact', head: true }).eq('organisation_id', org.id);
const { error: alertError } = alertCount ? { error: null } : await admin.from('alerts').insert([
  {
    organisation_id: org.id, entity_type: 'visit', entity_id: null,
    alert_type: 'missed_medication', severity: 'critical',
    message: 'Morning dose not recorded for Doris Fenwick',
    resolved: false, created_at: minutesAgo(12),
  },
  {
    organisation_id: org.id, entity_type: 'visit', entity_id: null,
    alert_type: 'late_visit', severity: 'high',
    message: 'Visit to Ronald Pike started 25 minutes late',
    resolved: false, created_at: minutesAgo(48),
  },
  {
    organisation_id: org.id, entity_type: 'user', entity_id: null,
    alert_type: 'dbs_expiry', severity: 'medium',
    message: 'DBS certificate for Aisha Bello expires in 21 days',
    resolved: false, created_at: minutesAgo(190),
  },
  {
    organisation_id: org.id, entity_type: 'care_plan', entity_id: null,
    alert_type: 'care_plan_review_due', severity: 'low',
    message: 'Care plan review due for Maureen Ellis',
    resolved: false, created_at: minutesAgo(400),
  },
]);
if (alertError) die('create alerts', alertError);
console.log(alertCount ? '· Alerts already exist' : '✓ 4 unresolved alerts created');

// --- 9) Activity feed -------------------------------------------------------
const { count: auditCount } = await admin.from('audit_logs').select('id', { count: 'exact', head: true }).eq('organisation_id', org.id);
const { error: auditError } = auditCount ? { error: null } : await admin.from('audit_logs').insert(
  clients.slice(0, 4).map((c, i) => ({
    organisation_id: org.id,
    user_id: userId,
    action: i % 2 === 0 ? 'INSERT' : 'UPDATE',
    entity_type: 'service_user',
    entity_id: c.id,
    created_at: minutesAgo(20 * (i + 1)),
  })),
);
if (auditError) die('create audit rows', auditError);
console.log(auditCount ? '· Activity feed already seeded' : '✓ Activity feed seeded');

console.log('\n────────────────────────────────────────');
console.log('  LOG IN AT  /login');
console.log(`  Email:     ${EMAIL}`);
console.log(`  Password:  ${PASSWORD}`);
console.log('────────────────────────────────────────\n');
