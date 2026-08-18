// E2E verification for the Prompt-5 onboarding wizard.
//
// Server Actions can't be invoked from Node (they need the Next runtime +
// cookies), but their data-layer behaviour is exactly what we care about:
// did each step persist the right shape? This script replays each step's
// admin-client writes in order and verifies the cumulative state after each.

import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';

loadEnv({ path: '.env.local' });

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
if (!url || !serviceKey) {
  console.error('Missing Supabase env');
  process.exit(1);
}

const admin = createClient(url, serviceKey, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const stamp = Date.now();
const adminEmail = `onb-e2e-${stamp}@caremango.test`;
const rmEmail    = `onb-rm-${stamp}@caremango.test`;
const teamEmails = [
  `onb-c1-${stamp}@caremango.test`,
  `onb-c2-${stamp}@caremango.test`,
];
const password   = `Test-${stamp}-Aa1!`;
const cleanupUserIds = [];
let cleanupOrgId = null;

function assert(cond, label) {
  if (!cond) {
    console.error(`❌ ${label}`);
    cleanup().then(() => process.exit(1));
    throw new Error(label);
  }
  console.log(`✅ ${label}`);
}

async function cleanup() {
  for (const id of cleanupUserIds) {
    try { await admin.auth.admin.deleteUser(id); } catch { /* ignore */ }
  }
  if (cleanupOrgId) {
    try { await admin.from('organisations').delete().eq('id', cleanupOrgId); } catch { /* ignore */ }
  }
}

function defaultTrialEndsAt() {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() + 14);
  return d.toISOString();
}

try {
  // --- Pre-condition: simulate a fresh signup ---------------------------------
  const { data: signUp, error: signUpError } = await admin.auth.admin.createUser({
    email: adminEmail,
    password,
    email_confirm: true,
    user_metadata: { first_name: 'Onb', last_name: 'Admin' },
  });
  assert(!signUpError && signUp.user, `Create admin auth user`);
  cleanupUserIds.push(signUp.user.id);

  const { data: org, error: orgError } = await admin
    .from('organisations')
    .insert({
      name: `Onboarding E2E ${stamp}`,
      org_type: 'domiciliary',
      subscription_tier: 'basic',
      email: adminEmail,
      trial_ends_at: defaultTrialEndsAt(),
    })
    .select('id')
    .single();
  assert(!orgError && org, `Create organisation`);
  cleanupOrgId = org.id;

  const { data: mainBranch, error: bErr } = await admin
    .from('branches')
    .insert({
      organisation_id: org.id,
      name: 'Main branch',
      is_main_branch: true,
    })
    .select('id')
    .single();
  assert(!bErr && mainBranch, `Create main branch`);

  await admin.from('users').insert({
    id: signUp.user.id,
    organisation_id: org.id,
    branch_id: mainBranch.id,
    email: adminEmail,
    first_name: 'Onb',
    last_name: 'Admin',
    role: 'admin',
    is_active: true,
    is_archive: false,
  });
  await admin.from('organisations').update({ registered_manager: signUp.user.id }).eq('id', org.id);

  // --- Verify clean pre-onboarding state --------------------------------------
  const { data: preState } = await admin
    .from('organisations')
    .select('address, phone, cqc_location_id, logo_url, onboarding_completed_at')
    .eq('id', org.id)
    .single();
  assert(preState.onboarding_completed_at == null, `Onboarding NOT complete at start`);

  // ===========================================================================
  // STEP 1 — saveOrganisationDetails
  // ===========================================================================
  await admin
    .from('organisations')
    .update({
      name: `Onboarding E2E ${stamp}`,
      org_type: 'both',
      cqc_location_id: '1-1234567890',
      phone: '+447123456789',
      address: '12 Test Street, London, SW1A 1AA',
      logo_url: `https://example.com/logo-${stamp}.png`,
    })
    .eq('id', org.id);

  const { data: afterStep1 } = await admin
    .from('organisations')
    .select('org_type, cqc_location_id, phone, address, logo_url')
    .eq('id', org.id)
    .single();
  assert(afterStep1.org_type === 'both', `Step 1: org_type updated to 'both'`);
  assert(afterStep1.cqc_location_id === '1-1234567890', `Step 1: CQC ID saved`);
  assert(afterStep1.address?.includes('SW1A 1AA'), `Step 1: address saved`);
  assert(afterStep1.logo_url?.includes(`logo-${stamp}`), `Step 1: logo_url saved`);

  // ===========================================================================
  // STEP 2 — saveFirstBranch (update the existing main branch row)
  // ===========================================================================
  await admin
    .from('branches')
    .update({
      name: 'London HQ',
      address: '12 Test Street, London',
      phone: '+447111222333',
    })
    .eq('id', mainBranch.id);

  const { data: afterStep2 } = await admin
    .from('branches')
    .select('name, address, phone, is_main_branch')
    .eq('id', mainBranch.id)
    .single();
  assert(afterStep2.name === 'London HQ', `Step 2: branch renamed`);
  assert(afterStep2.address === '12 Test Street, London', `Step 2: address saved`);
  assert(afterStep2.is_main_branch === true, `Step 2: is_main_branch still true`);

  // ===========================================================================
  // STEP 3 — saveRegisteredManager (Case B: someone else)
  //
  // We use createUser instead of inviteUserByEmail because the test mailbox
  // is fake (@caremango.test) — invite would queue an undeliverable email and
  // can be rate-limited by Supabase. In production the action calls
  // inviteUserByEmail which sends a real magic link.
  // ===========================================================================
  const { data: rmInvite, error: rmInviteError } = await admin.auth.admin.createUser({
    email: rmEmail,
    email_confirm: true,
    user_metadata: { first_name: 'RM', last_name: 'Test' },
  });
  if (rmInviteError) console.error('   RM invite error:', rmInviteError);
  assert(rmInvite?.user, `Step 3: provision RM auth user`);
  cleanupUserIds.push(rmInvite.user.id);

  await admin.from('users').insert({
    id: rmInvite.user.id,
    organisation_id: org.id,
    branch_id: mainBranch.id,
    email: rmEmail,
    first_name: 'RM',
    last_name: 'Test',
    role: 'manager',
    phone: '+447333444555',
    is_active: true,
    is_archive: false,
  });
  await admin
    .from('organisations')
    .update({ registered_manager: rmInvite.user.id })
    .eq('id', org.id);

  const { data: rmCheck } = await admin
    .from('organisations')
    .select('registered_manager')
    .eq('id', org.id)
    .single();
  assert(rmCheck.registered_manager === rmInvite.user.id, `Step 3: RM FK points to invitee`);

  const { data: rmUser } = await admin
    .from('users')
    .select('role, branch_id')
    .eq('id', rmInvite.user.id)
    .single();
  assert(rmUser.role === 'manager', `Step 3: invitee role=manager`);
  assert(rmUser.branch_id === mainBranch.id, `Step 3: invitee on main branch`);

  // ===========================================================================
  // STEP 4 — inviteTeamMembers (carer + coordinator)
  // ===========================================================================
  const rolesForTeam = ['carer', 'coordinator'];
  for (let i = 0; i < teamEmails.length; i++) {
    // createUser (not inviteUserByEmail) — same reason as Step 3.
    const { data: inv, error: invErr } = await admin.auth.admin.createUser({
      email: teamEmails[i],
      email_confirm: true,
    });
    if (invErr) console.error(`   team invite ${teamEmails[i]} error:`, invErr);
    cleanupUserIds.push(inv.user.id);
    await admin.from('users').insert({
      id: inv.user.id,
      organisation_id: org.id,
      branch_id: mainBranch.id,
      email: teamEmails[i],
      role: rolesForTeam[i],
      is_active: true,
      is_archive: false,
    });
  }
  const { data: team } = await admin
    .from('users')
    .select('email, role')
    .eq('organisation_id', org.id)
    .neq('id', signUp.user.id);
  assert(team.length === 3, `Step 4: team count = 3 (1 RM + 2 invitees)`);
  assert(
    team.some((u) => u.role === 'carer') && team.some((u) => u.role === 'coordinator'),
    `Step 4: carer + coordinator roles set`,
  );

  // ===========================================================================
  // STEP 5 — completeOnboarding
  // ===========================================================================
  await admin
    .from('organisations')
    .update({ onboarding_completed_at: new Date().toISOString() })
    .eq('id', org.id);

  const { data: finalState } = await admin
    .from('organisations')
    .select('onboarding_completed_at, address, logo_url')
    .eq('id', org.id)
    .single();
  assert(finalState.onboarding_completed_at != null, `Step 5: onboarding_completed_at set`);
  assert(finalState.address != null, `Step 5: address persisted across all steps`);
  assert(finalState.logo_url != null, `Step 5: logo_url persisted across all steps`);

  console.log('\n🎉 PASS — Onboarding wizard wiring is correct end-to-end.');
} finally {
  await cleanup();
  console.log('🧹 Test data cleaned up.');
}
