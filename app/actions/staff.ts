'use server';

/**
 * Server Actions for the Phase 3 staff & HR module.
 *
 * Every mutation takes `FormData` and is named `*FromForm`, because the staff
 * forms serialise to FormData before calling. Each one:
 *
 *   1. Checks the role. Reads need coordinator; writes need manager. HR data
 *      is more sensitive than client data, so the bar is a notch higher than
 *      the client module's.
 *   2. Re-validates with the matching Zod schema — the forms validate too, but
 *      the server is the authority.
 *   3. Writes through the RLS-bound client so the organisation scope is
 *      enforced by Postgres, not by us remembering a `.eq()`.
 *   4. Writes an `audit_logs` row through the ADMIN client, because that table
 *      is append-only with no INSERT policy (see `logAudit` in clients.ts).
 *
 * Child tables all carry `organisation_id` as well as `carer_id`, which is the
 * denormalisation Phase 1 chose so every RLS policy stays a single equality
 * check. The actions fill it from the session, never from the form.
 */

import 'server-only';
import { revalidatePath } from 'next/cache';
import type { ZodError, ZodTypeAny, z } from 'zod';
import { requireRole, roleAtLeast } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import {
  availabilitySchema,
  carerSkillSchema,
  dbsCheckSchema,
  disciplinaryRecordSchema,
  rightToWorkSchema,
  staffContractSchema,
  staffMemberSchema,
  staffMemberUpdateSchema,
  staffMileageExpenseSchema,
  staffOnboardingChecklistItemSchema,
  supervisionActionSchema,
  supervisionSchema,
  trainingRecordSchema,
  unavailabilitySchema,
} from '@/lib/validations/staff';
import type { Database } from '@/types/database';
import type { AuthActionResult } from '@/types/auth';
import {
  staffStatusOf,
  type GetStaffFilters,
  type StaffListResult,
  type StaffListRow,
  type StaffProfile,
} from '@/types/staff';

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function fieldErrorsFromZod(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

/**
 * FormData -> plain object. Checkboxes that are absent stay absent so the
 * schema's checkbox rule can default them to false; everything else arrives
 * as a string, which each field rule normalises.
 */
function formToObject(formData: FormData): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [key, value] of formData.entries()) {
    out[key] = typeof value === 'string' ? value : value;
  }
  return out;
}

function parseForm<S extends ZodTypeAny>(
  schema: S,
  formData: FormData,
): { ok: true; data: z.output<S> } | { ok: false; result: AuthActionResult<never> } {
  const parsed = schema.safeParse(formToObject(formData));
  if (!parsed.success) {
    return {
      ok: false,
      result: {
        ok: false,
        error: 'Check the highlighted fields',
        fieldErrors: fieldErrorsFromZod(parsed.error),
      },
    };
  }
  return { ok: true, data: parsed.data };
}

async function logStaffAudit(args: {
  organisationId: string;
  userId: string;
  action: 'INSERT' | 'UPDATE' | 'DELETE' | 'ARCHIVE';
  entityId: string;
}): Promise<void> {
  const { error } = await createAdminClient().from('audit_logs').insert({
    organisation_id: args.organisationId,
    user_id: args.userId,
    action: args.action,
    entity_type: 'staff',
    entity_id: args.entityId,
  });
  if (error) console.error('[staff.logStaffAudit]', error);
}

function revalidateStaff(carerId?: string): void {
  revalidatePath('/dashboard/staff');
  if (carerId) revalidatePath(`/dashboard/staff/${carerId}`);
}

const fullNameOf = (first: string | null, last: string | null, email: string) =>
  [first, last].filter(Boolean).join(' ').trim() || email;

// ===========================================================================
// Reads
// ===========================================================================

export async function getStaffMembers(
  filters: GetStaffFilters = {},
): Promise<StaffListResult> {
  const ctx = await requireRole('coordinator');
  const supabase = createClient();

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(200, Math.max(1, filters.pageSize ?? 20));

  let query = supabase
    .from('users')
    .select(
      'id, first_name, last_name, email, phone, role, branch_id, is_active, is_archive, created_at',
      { count: 'exact' },
    )
    .eq('organisation_id', ctx.organisationId)
    // Family-portal logins are users too, but they are not staff.
    .neq('role', 'family');

  if (filters.status && filters.status !== 'any') {
    if (filters.status === 'archived') query = query.eq('is_archive', true);
    else if (filters.status === 'active') query = query.eq('is_archive', false).eq('is_active', true);
    else query = query.eq('is_archive', false).eq('is_active', false);
  }
  if (filters.roles?.length) query = query.in('role', filters.roles);
  if (filters.branchIds?.length) query = query.in('branch_id', filters.branchIds);
  if (filters.search?.trim()) {
    const term = filters.search.trim().replace(/[%_]/g, (m) => `\\${m}`);
    query = query.or(
      `first_name.ilike.%${term}%,last_name.ilike.%${term}%,email.ilike.%${term}%`,
    );
  }

  const from = (page - 1) * pageSize;
  const { data, count, error } = await query
    .order('last_name', { ascending: true })
    .order('first_name', { ascending: true })
    .range(from, from + pageSize - 1);

  if (error) {
    console.error('[staff.getStaffMembers]', error);
    return { rows: [], total: 0, page, pageSize };
  }

  const staff = data ?? [];
  const ids = staff.map((s) => s.id);

  // Branch names + compliance summaries in three bounded companion queries,
  // rather than embedded selects the generated types can't describe.
  // Employment data lives on `carers`, keyed by user_id. One companion query
  // rather than an embedded select the generated types cannot describe.
  const [branchesResp, carersResp, dbsResp, trainingResp] = await Promise.all([
    supabase.from('branches').select('id, name').eq('organisation_id', ctx.organisationId),
    ids.length
      ? supabase
          .from('carers')
          .select('id, user_id, employment_type, employee_number')
          .in('user_id', ids)
      : Promise.resolve({ data: [] as never[] }),
    ids.length
      ? supabase
          .from('dbs_checks')
          .select('carer_id, status, expiry_date, created_at')
          .eq('organisation_id', ctx.organisationId)
          .order('created_at', { ascending: false })
      : Promise.resolve({ data: [] as never[] }),
    ids.length
      ? supabase
          .from('training_records')
          .select('carer_id')
          .eq('organisation_id', ctx.organisationId)
      : Promise.resolve({ data: [] as never[] }),
  ]);

  const branchNames = new Map((branchesResp.data ?? []).map((b) => [b.id, b.name]));

  // user_id -> carer record. A user with no carers row is office-only staff.
  const carerByUser = new Map(
    ((carersResp.data ?? []) as Array<{
      id: string; user_id: string; employment_type: string | null; employee_number: string | null;
    }>).map((c) => [c.user_id, c]),
  );

  // Rows arrive newest-first, so the first hit per carer is the latest check.
  const latestDbs = new Map<string, { status: string; expiry_date: string | null }>();
  for (const row of (dbsResp.data ?? []) as Array<{
    carer_id: string;
    status: string;
    expiry_date: string | null;
  }>) {
    if (!latestDbs.has(row.carer_id)) {
      latestDbs.set(row.carer_id, { status: row.status, expiry_date: row.expiry_date });
    }
  }

  const trainingCounts = new Map<string, number>();
  for (const row of (trainingResp.data ?? []) as Array<{ carer_id: string }>) {
    trainingCounts.set(row.carer_id, (trainingCounts.get(row.carer_id) ?? 0) + 1);
  }

  const rows: StaffListRow[] = staff.map((s) => {
    const carer = carerByUser.get(s.id);
    // Compliance records hang off carers.id, so look them up by that.
    const dbs = carer ? latestDbs.get(carer.id) : undefined;
    return {
      id: s.id,
      fullName: fullNameOf(s.first_name, s.last_name, s.email),
      email: s.email,
      phone: s.phone,
      role: s.role,
      status: staffStatusOf(s),
      employmentType: (carer?.employment_type as StaffListRow['employmentType']) ?? 'part_time',
      branchName: s.branch_id ? (branchNames.get(s.branch_id) ?? null) : null,
      employeeNumber: carer?.employee_number ?? null,
      latestDbsStatus: (dbs?.status as StaffListRow['latestDbsStatus']) ?? null,
      latestDbsExpiryDate: dbs?.expiry_date ?? null,
      trainingCount: carer ? (trainingCounts.get(carer.id) ?? 0) : 0,
      createdAt: s.created_at,
    };
  });

  return { rows, total: count ?? rows.length, page, pageSize };
}

export async function getStaffMember(id: string): Promise<StaffProfile | null> {
  const ctx = await requireRole('coordinator');
  const supabase = createClient();

  const { data: row, error } = await supabase
    .from('users')
    .select('*')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();
  if (error || !row) return null;

  // Employment record. Everything carer-scoped hangs off carers.id, so this
  // has to resolve before the child queries mean anything.
  const { data: carer } = await supabase
    .from('carers')
    .select('*')
    .eq('user_id', id)
    .maybeSingle();
  const carerId = carer?.id ?? '00000000-0000-0000-0000-000000000000';

  const [
    skills, dbs, rtw, contracts, training,
    availability, unavailability, mileage, supervisions, onboarding, branch,
  ] = await Promise.all([
    supabase.from('carer_skills').select('*').eq('carer_id', carerId).order('skill_name'),
    supabase.from('dbs_checks').select('*').eq('carer_id', carerId).order('created_at', { ascending: false }),
    supabase.from('right_to_work').select('*').eq('carer_id', carerId).order('created_at', { ascending: false }),
    supabase.from('staff_contracts').select('*').eq('carer_id', carerId).order('start_date', { ascending: false }),
    supabase.from('training_records').select('*').eq('carer_id', carerId).order('expiry_date', { ascending: true }),
    supabase.from('carer_availability').select('*').eq('carer_id', carerId).order('day_of_week'),
    supabase.from('carer_unavailability').select('*').eq('carer_id', carerId).order('start_datetime', { ascending: false }),
    supabase.from('staff_mileage_expenses').select('*').eq('carer_id', carerId).order('created_at', { ascending: false }),
    supabase.from('supervisions').select('*').eq('carer_id', carerId).order('conducted_at', { ascending: false }),
    supabase.from('staff_onboarding_checklists').select('*').eq('carer_id', carerId).order('created_at'),
    row.branch_id
      ? supabase.from('branches').select('name').eq('id', row.branch_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  // Actions belong to this carer's supervisions only. Filtering client-side
  // keeps it to one query instead of one per supervision.
  const supervisionIds = new Set((supervisions.data ?? []).map((s) => s.id));
  const { data: allActions } = supervisionIds.size
    ? await supabase
        .from('staff_supervision_actions')
        .select('*')
        .eq('organisation_id', ctx.organisationId)
        .order('due_date', { ascending: true })
    : { data: [] as never[] };

  /**
   * Disciplinary records are admin-only, and non-admins get an empty array
   * rather than a filtered list — a visible count would itself leak that a
   * carer has a record.
   */
  let disciplinary: StaffProfile['disciplinary'] = [];
  if (roleAtLeast('admin', ctx.role)) {
    const { data } = await supabase
      .from('disciplinary_records')
      .select('*')
      .eq('carer_id', carerId)
      .order('date', { ascending: false });
    disciplinary = data ?? [];
  }

  return {
    id: row.id,
    fullName: fullNameOf(row.first_name, row.last_name, row.email),
    firstName: row.first_name,
    lastName: row.last_name,
    email: row.email,
    phone: row.phone,
    role: row.role,
    status: staffStatusOf(row),
    isActive: row.is_active,
    isArchive: row.is_archive,
    employmentType: (carer?.employment_type as StaffProfile['employmentType']) ?? 'part_time',
    employeeNumber: carer?.employee_number ?? null,
    hourlyRate: (carer?.hourly_rate as number | null) ?? null,
    address: carer?.address ?? null,
    dob: carer?.dob ?? null,
    employmentStartDate: carer?.employment_start_date ?? null,
    nationalInsuranceNo: carer?.national_insurance_no ?? null,
    emergencyContactName: carer?.emergency_contact_name ?? null,
    emergencyContactPhone: carer?.emergency_contact_phone ?? null,
    ownVehicle: carer?.own_vehicle ?? false,
    ownCar: carer?.own_car ?? false,
    notes: carer?.notes ?? null,
    branchId: row.branch_id,
    branchName: (branch.data as { name: string } | null)?.name ?? null,

    skills: skills.data ?? [],
    dbsChecks: dbs.data ?? [],
    rightToWork: rtw.data ?? [],
    contracts: contracts.data ?? [],
    trainingRecords: training.data ?? [],
    availability: availability.data ?? [],
    unavailability: unavailability.data ?? [],
    mileageExpenses: mileage.data ?? [],
    supervisions: supervisions.data ?? [],
    supervisionActions: (allActions ?? []).filter((a) => supervisionIds.has(a.supervision_id)),
    onboarding: onboarding.data ?? [],
    disciplinary,
  };
}

// ===========================================================================
// Staff member create / update
// ===========================================================================

/**
 * Creates a staff member.
 *
 * `public.users.id` is a foreign key to `auth.users.id`, so a staff row cannot
 * exist without an auth identity. We create the auth user first (email
 * pre-confirmed, no password) and roll it back if the mirror row fails, so a
 * retry can't collide on "email already registered". The carer sets their own
 * password through the normal reset-password flow.
 */
export async function createCarerFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(staffMemberSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const admin = createAdminClient();

  const { data: existing } = await createClient()
    .from('users')
    .select('id')
    .eq('email', v.email)
    .maybeSingle();
  if (existing) {
    return {
      ok: false,
      error: 'Someone with that email is already on your team.',
      fieldErrors: { email: ['This email is already in use'] },
    };
  }

  const { data: created, error: authError } = await admin.auth.admin.createUser({
    email: v.email,
    email_confirm: true,
    user_metadata: { first_name: v.firstName, last_name: v.lastName },
  });
  if (authError || !created?.user) {
    console.error('[staff.createCarerFromForm] auth', authError);
    return { ok: false, error: authError?.message ?? 'Could not create the login. Please try again.' };
  }

  // Identity goes on `users`; employment goes on `carers`. Two rows, because
  // every carer_id in the schema references carers(id), not users(id).
  const { error: rowError } = await admin.from('users').insert({
    id: created.user.id,
    organisation_id: ctx.organisationId,
    branch_id: v.branchId ?? null,
    email: v.email,
    first_name: v.firstName,
    last_name: v.lastName,
    role: 'carer',
    phone: v.phone ?? null,
    is_active: v.isActive,
    is_archive: v.isArchive,
  });

  if (rowError) {
    console.error('[staff.createCarerFromForm] user row', rowError);
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: 'Could not save the staff record. Please try again.' };
  }

  const { error: carerError } = await admin.from('carers').insert({
    user_id: created.user.id,
    organisation_id: ctx.organisationId,
    employee_number: v.employeeNumber,
    employment_type: v.employmentType,
    hourly_rate: v.hourlyRate,
    address: v.address,
    dob: v.dob,
    own_vehicle: v.ownVehicle,
    own_car: v.ownCar,
  });

  if (carerError) {
    // Roll the whole thing back. A user with no carers row cannot be assigned
    // a visit, so a half-created staff member is worse than none.
    console.error('[staff.createCarerFromForm] carer row', carerError);
    await admin.from('users').delete().eq('id', created.user.id);
    await admin.auth.admin.deleteUser(created.user.id);
    return { ok: false, error: 'Could not save the employment record. Please try again.' };
  }

  await logStaffAudit({
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'INSERT',
    entityId: created.user.id,
  });
  revalidateStaff(created.user.id);
  return { ok: true, data: { id: created.user.id } };
}

export async function updateCarerFromForm(
  id: string,
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(staffMemberUpdateSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  // Archiving yourself would lock you out of your own agency mid-session.
  if (id === ctx.userId && v.isArchive === true) {
    return { ok: false, error: 'You cannot archive your own account.' };
  }

  // Split: identity fields to `users`, employment fields to `carers`.
  const update: Database['public']['Tables']['users']['Update'] = {};
  const carerUpdate: Database['public']['Tables']['carers']['Update'] = {};
  if (v.firstName !== undefined) update.first_name = v.firstName;
  if (v.lastName !== undefined) update.last_name = v.lastName;
  if (v.email !== undefined) update.email = v.email;
  if (v.phone !== undefined) update.phone = v.phone;
  if (v.branchId !== undefined) update.branch_id = v.branchId ?? null;
  if (v.employeeNumber !== undefined) carerUpdate.employee_number = v.employeeNumber;
  if (v.employmentType !== undefined) carerUpdate.employment_type = v.employmentType;
  if (v.hourlyRate !== undefined) carerUpdate.hourly_rate = v.hourlyRate;
  if (v.address !== undefined) carerUpdate.address = v.address;
  if (v.dob !== undefined) carerUpdate.dob = v.dob;
  if (v.ownVehicle !== undefined) carerUpdate.own_vehicle = v.ownVehicle;
  if (v.ownCar !== undefined) carerUpdate.own_car = v.ownCar;
  if (v.isActive !== undefined) update.is_active = v.isActive;
  if (v.isArchive !== undefined) update.is_archive = v.isArchive;

  if (Object.keys(update).length === 0 && Object.keys(carerUpdate).length === 0) {
    return { ok: true, data: { id } };
  }

  const supabase = createClient();

  if (Object.keys(update).length > 0) {
    const { error } = await supabase
      .from('users')
      .update(update)
      .eq('id', id)
      .eq('organisation_id', ctx.organisationId);
    if (error) {
      console.error('[staff.updateCarerFromForm] user', error);
      return { ok: false, error: 'Could not save changes. Please try again.' };
    }
  }

  if (Object.keys(carerUpdate).length > 0) {
    // Upsert on user_id: staff created before the carers split, or invited
    // rather than added, may not have an employment record yet.
    const { error } = await supabase
      .from('carers')
      .upsert(
        { user_id: id, organisation_id: ctx.organisationId, ...carerUpdate },
        { onConflict: 'user_id' },
      );
    if (error) {
      console.error('[staff.updateCarerFromForm] carer', error);
      return { ok: false, error: 'Could not save the employment details. Please try again.' };
    }
  }

  await logStaffAudit({
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'UPDATE',
    entityId: id,
  });
  revalidateStaff(id);
  return { ok: true, data: { id } };
}

// ===========================================================================
// Operational records
//
// One shape for all of them: validate, insert with the session's org id,
// audit against the carer, revalidate. Each keeps its own function rather
// than one generic writer so the column mapping stays explicit and greppable.
// ===========================================================================

export async function saveDbsCheckFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(dbsCheckSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('dbs_checks')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      certificate_number: v.certificateNumber,
      check_type: v.checkType,
      issued_date: v.issuedDate,
      expiry_date: v.expiryDate,
      status: v.status,
      document_url: v.documentUrl,
      update_service_enrolled: v.updateServiceEnrolled,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveDbsCheckFromForm]', error);
    return { ok: false, error: 'Could not save the DBS check. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveRightToWorkFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(rightToWorkSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('right_to_work')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      document_type: v.documentType,
      expiry_date: v.expiryDate,
      document_url: v.documentUrl,
      // Whoever recorded it is the verifier unless one was named explicitly.
      verified_by: v.verifiedBy ?? ctx.userId,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveRightToWorkFromForm]', error);
    return { ok: false, error: 'Could not save the document. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveTrainingRecordFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(trainingRecordSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('training_records')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      training_name: v.trainingName,
      provider: v.provider,
      completed_at: v.completedAt,
      expiry_date: v.expiryDate,
      mandatory: v.mandatory,
      document_url: v.documentUrl,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveTrainingRecordFromForm]', error);
    return { ok: false, error: 'Could not save the training record. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveStaffContractFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(staffContractSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('staff_contracts')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      contract_type: v.contractType,
      hours_per_week: v.hoursPerWeek,
      start_date: v.startDate,
      end_date: v.endDate,
      document_url: v.documentUrl,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveStaffContractFromForm]', error);
    return { ok: false, error: 'Could not save the contract. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveCarerSkillFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(carerSkillSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('carer_skills')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      skill_name: v.skillName,
      skill_level: v.skillLevel,
      verified: v.verified,
      // Only record a verifier when the skill is actually marked verified.
      verified_by: v.verified ? (v.verifiedBy ?? ctx.userId) : null,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveCarerSkillFromForm]', error);
    return { ok: false, error: 'Could not save the skill. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveAvailabilityFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(availabilitySchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('carer_availability')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      day_of_week: v.dayOfWeek,
      start_time: v.startTime,
      end_time: v.endTime,
      // Defaults to today: an availability window with no start date would
      // never be picked up by rota matching in Phase 4.
      effective_from: v.effectiveFrom ?? new Date().toISOString().slice(0, 10),
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveAvailabilityFromForm]', error);
    return { ok: false, error: 'Could not save availability. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveUnavailabilityFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(unavailabilitySchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('carer_unavailability')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      reason: v.reason,
      start_datetime: v.startDatetime,
      end_datetime: v.endDatetime,
      approved_by: v.approvedBy ?? null,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveUnavailabilityFromForm]', error);
    return { ok: false, error: 'Could not save the absence. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveSupervisionFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(supervisionSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('supervisions')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      supervisor_id: v.supervisorId ?? ctx.userId,
      conducted_at: v.conductedAt,
      notes: v.notes,
      next_due_at: v.nextDueAt,
      signed_at: v.signedAt,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveSupervisionFromForm]', error);
    return { ok: false, error: 'Could not save the supervision. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveSupervisionActionFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(supervisionActionSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const supabase = createClient();

  // Resolve the carer from the parent supervision so the audit row and the
  // revalidation land on the right profile — and so an action can't be
  // attached to another organisation's supervision.
  const { data: parent } = await supabase
    .from('supervisions')
    .select('carer_id')
    .eq('id', v.supervisionId)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();
  if (!parent) return { ok: false, error: 'That supervision no longer exists.' };

  const { data, error } = await supabase
    .from('staff_supervision_actions')
    .insert({
      organisation_id: ctx.organisationId,
      supervision_id: v.supervisionId,
      action_agreed: v.actionAgreed,
      due_date: v.dueDate,
      completed_at: v.completedAt,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveSupervisionActionFromForm]', error);
    return { ok: false, error: 'Could not save the action. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: parent.carer_id });
  revalidateStaff(parent.carer_id);
  return { ok: true, data: { id: data.id } };
}

/** Admin only — disciplinary records are the most sensitive HR data we hold. */
export async function saveDisciplinaryRecordFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('admin');
  const parsed = parseForm(disciplinaryRecordSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('disciplinary_records')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      type: v.type,
      // `date` is NOT NULL — a record with no date is meaningless, so an
      // omitted one means "logged today".
      date: v.date ?? new Date().toISOString().slice(0, 10),
      outcome: v.outcome,
      reviewed_by: v.reviewedBy ?? ctx.userId,
      confidential: v.confidential,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveDisciplinaryRecordFromForm]', error);
    return { ok: false, error: 'Could not save the record. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveStaffOnboardingChecklistItemFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(staffOnboardingChecklistItemSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('staff_onboarding_checklists')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      item: v.item,
      completed_at: v.completedAt,
      // Only attribute completion when the item is actually complete.
      completed_by: v.completedAt ? (v.completedBy ?? ctx.userId) : null,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveStaffOnboardingChecklistItemFromForm]', error);
    return { ok: false, error: 'Could not save the checklist item. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}

export async function saveMileageExpenseFromForm(
  formData: FormData,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireRole('manager');
  const parsed = parseForm(staffMileageExpenseSchema, formData);
  if (!parsed.ok) return parsed.result;
  const v = parsed.data;

  const { data, error } = await createClient()
    .from('staff_mileage_expenses')
    .insert({
      organisation_id: ctx.organisationId,
      carer_id: v.carerId,
      visit_id: v.visitId ?? null,
      miles: v.miles,
      amount: v.amount,
      approved_by: v.approvedBy ?? null,
      paid_at: v.paidAt,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[staff.saveMileageExpenseFromForm]', error);
    return { ok: false, error: 'Could not save the mileage claim. Please try again.' };
  }
  await logStaffAudit({ organisationId: ctx.organisationId, userId: ctx.userId, action: 'INSERT', entityId: v.carerId });
  revalidateStaff(v.carerId);
  return { ok: true, data: { id: data.id } };
}
