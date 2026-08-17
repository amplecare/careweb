'use server';

/**
 * Server Actions for the Phase 2 client (service-user) module.
 *
 * Every action:
 *   1. Requires a signed-in user via `requireUser()` so we have an org context
 *      and the call gets attributed in audit_logs.
 *   2. Re-validates the input with Zod — the wizard validates client-side
 *      too but the server is the source of truth.
 *   3. Uses the cookie-bound server client so RLS scopes every read/write
 *      to the caller's organisation. Client data is never touched with the
 *      admin client — there's nothing privileged about CRUDing your own
 *      clients.
 *
 * Audit:
 *   - `service_users` and its child tables have no postgres audit trigger
 *     (those exist for visits / care_plans / medication / incidents). Until
 *     they do, every successful mutation writes its own `audit_logs` row so
 *     the CQC paper trail stays complete.
 *   - That one write is the sole exception to rule 3: `audit_logs` is
 *     append-only by design (SELECT policy, no INSERT policy), so it goes
 *     through the admin client. See `logAudit` below.
 */

import 'server-only';
import { revalidatePath } from 'next/cache';
import type { ZodError } from 'zod';
import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import { createAdminClient } from '@/lib/supabase/admin';
import type { Database } from '@/types/database';

type ServiceUserUpdate = Database['public']['Tables']['service_users']['Update'];
import {
  contactSchema,
  createClientSchema,
  type ContactInput,
  type CreateClientInput,
  updateClientSchema,
  type UpdateClientInput,
} from '@/lib/validations/clients';
import { tagKey } from '@/lib/validations/tags';
import type { AuthActionResult } from '@/types/auth';
import type {
  ClientListItem,
  ClientListResult,
  ClientWithRelations,
  GetClientsFilters,
} from '@/types/clients';

function fieldErrorsFromZod(error: ZodError): Record<string, string[]> {
  const fieldErrors: Record<string, string[]> = {};
  for (const issue of error.issues) {
    const key = issue.path.join('.') || '_';
    (fieldErrors[key] ??= []).push(issue.message);
  }
  return fieldErrors;
}

/**
 * Writes one `audit_logs` row.
 *
 * Uses the ADMIN client on purpose. `audit_logs` has a SELECT policy and
 * deliberately no INSERT policy, so the table is append-only from the outside:
 * a signed-in user cannot forge, backdate or delete audit entries through the
 * REST API. Every insert therefore has to come from trusted server code.
 *
 * This was previously called with the RLS-bound client, so every audit write
 * in Phase 2 was silently rejected — the error was never checked, so nothing
 * surfaced and the client Audit tab stayed empty. Errors are logged now.
 *
 * Safe against tampering: the caller passes `organisationId`/`userId` from
 * `requireUser()`, never from request input.
 */
async function logAudit(
  _supabase: ReturnType<typeof createClient>,
  args: {
    organisationId: string;
    userId: string;
    action: 'INSERT' | 'UPDATE' | 'DELETE' | 'ARCHIVE';
    entityType: string;
    entityId: string;
  },
): Promise<void> {
  const { error } = await createAdminClient().from('audit_logs').insert({
    organisation_id: args.organisationId,
    user_id: args.userId,
    action: args.action,
    entity_type: args.entityType,
    entity_id: args.entityId,
  });
  // Never fail the user's action because the audit write failed — but do make
  // the failure visible instead of swallowing it.
  if (error) console.error('[clients.logAudit]', error);
}

// ===========================================================================
// getClients — paginated, filtered, sorted list
// ===========================================================================

export async function getClients(
  filters: GetClientsFilters = {},
): Promise<ClientListResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const page = Math.max(1, filters.page ?? 1);
  const pageSize = Math.min(100, Math.max(1, filters.pageSize ?? 20));
  const from = (page - 1) * pageSize;
  const to = from + pageSize - 1;

  let query = supabase
    .from('service_users')
    .select(
      'id, first_name, last_name, dob, address, status, funding_type, primary_diagnosis, photo_url, branch_id, created_at',
      { count: 'exact' },
    )
    .eq('organisation_id', ctx.organisationId);

  if (filters.statuses && filters.statuses.length > 0) {
    query = query.in('status', filters.statuses);
  }
  if (filters.fundingTypes && filters.fundingTypes.length > 0) {
    query = query.in('funding_type', filters.fundingTypes);
  }
  if (filters.branchIds && filters.branchIds.length > 0) {
    query = query.in('branch_id', filters.branchIds);
  }
  if (filters.preferredCarerGender && filters.preferredCarerGender !== 'any') {
    query = query.eq('preferred_carer_gender', filters.preferredCarerGender);
  }
  if (filters.addedFrom) {
    query = query.gte('created_at', filters.addedFrom);
  }
  if (filters.addedTo) {
    // End-of-day so a single-day "added on 2026-05-13" filter is inclusive.
    query = query.lte('created_at', `${filters.addedTo}T23:59:59.999Z`);
  }
  if (filters.hasActiveCarePlan && filters.hasActiveCarePlan !== 'any') {
    // Fetch the service_user ids that have an active care plan, then either
    // include or exclude them. This stays in one round-trip after the
    // existing data fetch by attaching the `.in` / `.not.in` on the main
    // query. supabase-js doesn't expose true subqueries, but a small
    // companion query is fine for the org's client list (<= a few thousand
    // rows in practice).
    const { data: planRows } = await supabase
      .from('care_plans')
      .select('service_user_id')
      .eq('organisation_id', ctx.organisationId)
      .eq('status', 'active');
    const idsWithPlan = Array.from(
      new Set((planRows ?? []).map((r) => r.service_user_id)),
    );
    if (filters.hasActiveCarePlan === 'yes') {
      if (idsWithPlan.length === 0) {
        return { rows: [], total: 0, page, pageSize };
      }
      query = query.in('id', idsWithPlan);
    } else {
      if (idsWithPlan.length > 0) {
        query = query.not('id', 'in', `(${idsWithPlan.join(',')})`);
      }
    }
  }
  if (filters.tags && filters.tags.length > 0) {
    // Same companion-query shape as the care-plan filter above: resolve the
    // matching service_user ids first, then constrain the main query. Tag
    // comparison is case-insensitive, so it happens here rather than in a
    // PostgREST `.in()` which would be exact-match.
    const { data: tagRows } = await supabase
      .from('tags')
      .select('entity_id, tag')
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user');

    const wanted = new Set(filters.tags.map(tagKey));
    const matchingIds = Array.from(
      new Set(
        (tagRows ?? [])
          .filter((r) => wanted.has(tagKey(r.tag)))
          .map((r) => r.entity_id),
      ),
    );

    if (matchingIds.length === 0) {
      return { rows: [], total: 0, page, pageSize };
    }
    query = query.in('id', matchingIds);
  }
  if (filters.search && filters.search.trim()) {
    // ilike across name + address. DOB is matched by exact YYYY-MM-DD if the
    // caller typed a date.
    const term = filters.search.trim();
    const escaped = term.replace(/[%_]/g, (m) => `\\${m}`);
    const isDate = /^\d{4}-\d{2}-\d{2}$/.test(term);
    if (isDate) {
      query = query.or(
        `first_name.ilike.%${escaped}%,last_name.ilike.%${escaped}%,address.ilike.%${escaped}%,dob.eq.${term}`,
      );
    } else {
      query = query.or(
        `first_name.ilike.%${escaped}%,last_name.ilike.%${escaped}%,address.ilike.%${escaped}%`,
      );
    }
  }

  // Sorting
  const sortBy = filters.sortBy ?? 'name';
  const sortDir = filters.sortDir ?? (sortBy === 'created' ? 'desc' : 'asc');
  if (sortBy === 'name') {
    query = query.order('last_name', { ascending: sortDir === 'asc' }).order('first_name', { ascending: sortDir === 'asc' });
  } else if (sortBy === 'created') {
    query = query.order('created_at', { ascending: sortDir === 'asc' });
  } else {
    query = query.order('status', { ascending: sortDir === 'asc' }).order('last_name', { ascending: true });
  }

  const { data, count, error } = await query.range(from, to);
  if (error) {
    console.error('[clients.getClients]', error);
    return { rows: [], total: 0, page, pageSize };
  }

  const rows = (data ?? []) as ClientListItem[];

  // Attach tags for this page only — one extra query bounded by pageSize,
  // rather than a join the hand-maintained Database type can't express.
  if (rows.length > 0) {
    const { data: tagRows, error: tagError } = await supabase
      .from('tags')
      .select('entity_id, tag')
      .eq('organisation_id', ctx.organisationId)
      .eq('entity_type', 'service_user')
      .in(
        'entity_id',
        rows.map((r) => r.id),
      );

    if (tagError) {
      // Non-fatal: the list is still useful without tag pills.
      console.error('[clients.getClients] tags', tagError);
    }

    const byClient = new Map<string, string[]>();
    for (const row of tagRows ?? []) {
      const list = byClient.get(row.entity_id);
      if (list) list.push(row.tag);
      else byClient.set(row.entity_id, [row.tag]);
    }
    for (const row of rows) {
      row.tags = byClient.get(row.id) ?? [];
    }
  }

  return {
    rows,
    total: count ?? 0,
    page,
    pageSize,
  };
}

// ===========================================================================
// getClient — full profile + relations + counts
// ===========================================================================

export async function getClient(
  id: string,
): Promise<ClientWithRelations | null> {
  const ctx = await requireUser();
  const supabase = createClient();

  const { data: row, error } = await supabase
    .from('service_users')
    .select('*')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();

  if (error || !row) return null;

  const [contacts, family, plans, visits, lastVisit] = await Promise.all([
    supabase
      .from('service_user_contacts')
      .select('id, full_name, relationship, phone, email, is_nok, has_portal_access')
      .eq('service_user_id', id)
      .order('is_nok', { ascending: false })
      .order('created_at', { ascending: true }),
    supabase
      .from('family_members')
      .select('id, full_name, relationship, email, phone, portal_access, notification_preferences')
      .eq('service_user_id', id)
      .order('created_at', { ascending: true }),
    supabase
      .from('care_plans')
      .select('id', { count: 'exact', head: true })
      .eq('service_user_id', id)
      .eq('organisation_id', ctx.organisationId),
    supabase
      .from('visits')
      .select('id', { count: 'exact', head: true })
      .eq('service_user_id', id)
      .eq('organisation_id', ctx.organisationId),
    supabase
      .from('visits')
      .select('scheduled_start')
      .eq('service_user_id', id)
      .eq('organisation_id', ctx.organisationId)
      .order('scheduled_start', { ascending: false })
      .limit(1)
      .maybeSingle(),
  ]);

  return {
    ...row,
    secondary_conditions: Array.isArray(row.secondary_conditions)
      ? (row.secondary_conditions as string[])
      : [],
    contacts: (contacts.data ?? []) as ClientWithRelations['contacts'],
    family_members: (family.data ?? []).map((f) => ({
      ...f,
      notification_preferences: (f.notification_preferences ?? {}) as Record<string, boolean>,
    })),
    carePlanCount: plans.count ?? 0,
    visitCount: visits.count ?? 0,
    lastVisitAt: lastVisit.data?.scheduled_start ?? null,
  };
}

// ===========================================================================
// createClient
// ===========================================================================

export async function createClient_(
  payload: CreateClientInput,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireUser();
  const supabase = createClient();

  const parsed = createClientSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  // 1) Insert the service_user.
  const { data: row, error: insertError } = await supabase
    .from('service_users')
    .insert({
      organisation_id: ctx.organisationId,
      branch_id: input.branchId ?? null,
      first_name: input.firstName,
      last_name: input.lastName,
      dob: input.dob,
      address: input.address,
      phone: input.phone ?? null,
      email: input.email ?? null,
      gp_name: input.gpName ?? null,
      gp_phone: input.gpPhone ?? null,
      primary_diagnosis: input.primaryDiagnosis ?? null,
      secondary_conditions: input.secondaryConditions,
      cultural_religious_notes: input.culturalReligiousNotes ?? null,
      status: input.status,
      preferred_carer_gender: input.preferredCarerGender,
      funding_type: input.fundingType,
      key_safe_code: input.keySafeCode ?? null,
      photo_url: input.photoUrl ?? null,
    })
    .select('id')
    .single();

  if (insertError || !row) {
    console.error('[clients.createClient]', insertError);
    return { ok: false, error: 'Could not create client. Please try again.' };
  }

  // 2) Insert contacts (and mirror NOK with portal access into family_members
  //    so the family portal step works out of the box).
  if (input.contacts.length) {
    const { error: contactsError } = await supabase
      .from('service_user_contacts')
      .insert(
        input.contacts.map((c) => ({
          organisation_id: ctx.organisationId,
          service_user_id: row.id,
          full_name: c.fullName,
          relationship: c.relationship ?? null,
          phone: c.phone ?? null,
          email: c.email ?? null,
          is_nok: c.isNok,
          has_portal_access: c.hasPortalAccess,
        })),
      );
    if (contactsError) {
      console.error('[clients.createClient] contacts', contactsError);
      // Best-effort cleanup so a retry doesn't leave half a record around.
      await supabase.from('service_users').delete().eq('id', row.id);
      return { ok: false, error: 'Could not save contacts. Please try again.' };
    }

    const familyRows = input.contacts
      .filter((c) => c.hasPortalAccess && c.email)
      .map((c) => ({
        organisation_id: ctx.organisationId,
        service_user_id: row.id,
        full_name: c.fullName,
        relationship: c.relationship ?? null,
        email: c.email,
        phone: c.phone ?? null,
        portal_access: true,
        notification_preferences: { visits: true, incidents: true, medication: false },
      }));
    if (familyRows.length) {
      await supabase.from('family_members').insert(familyRows);
    }
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'INSERT',
    entityType: 'service_user',
    entityId: row.id,
  });

  revalidatePath('/dashboard/clients');
  return { ok: true, data: { id: row.id } };
}

// Re-exported under the prompt's name to keep the public API matching the
// spec exactly while avoiding the naming collision with `@/lib/supabase/server`'s
// `createClient` import above.
export { createClient_ as createClient };

// ===========================================================================
// updateClient
// ===========================================================================

export async function updateClient(
  id: string,
  payload: UpdateClientInput,
): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const parsed = updateClientSchema.safeParse(payload);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  // Pull the existing row first so we can detect "no change" + tighten the
  // tenant scope (RLS already does this; belt-and-braces).
  const { data: existing } = await supabase
    .from('service_users')
    .select('id')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();
  if (!existing) {
    return { ok: false, error: 'Client not found.' };
  }

  // Map camelCase → snake_case for the columns we accept.
  const update: ServiceUserUpdate = {};
  if (input.firstName !== undefined) update.first_name = input.firstName;
  if (input.lastName !== undefined) update.last_name = input.lastName;
  if (input.dob !== undefined) update.dob = input.dob;
  if (input.address !== undefined) update.address = input.address;
  if (input.phone !== undefined) update.phone = input.phone;
  if (input.email !== undefined) update.email = input.email;
  if (input.preferredCarerGender !== undefined) update.preferred_carer_gender = input.preferredCarerGender;
  if (input.culturalReligiousNotes !== undefined) update.cultural_religious_notes = input.culturalReligiousNotes;
  if (input.photoUrl !== undefined) update.photo_url = input.photoUrl;
  if (input.primaryDiagnosis !== undefined) update.primary_diagnosis = input.primaryDiagnosis;
  if (input.secondaryConditions !== undefined) update.secondary_conditions = input.secondaryConditions;
  if (input.gpName !== undefined) update.gp_name = input.gpName;
  if (input.gpPhone !== undefined) update.gp_phone = input.gpPhone;
  if (input.fundingType !== undefined) update.funding_type = input.fundingType;
  if (input.keySafeCode !== undefined) update.key_safe_code = input.keySafeCode;
  if (input.branchId !== undefined) update.branch_id = input.branchId || null;
  if (input.status !== undefined) update.status = input.status;

  if (Object.keys(update).length === 0) return { ok: true };

  const { error: updateError } = await supabase
    .from('service_users')
    .update(update)
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId);

  if (updateError) {
    console.error('[clients.updateClient]', updateError);
    return { ok: false, error: 'Could not update client. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'UPDATE',
    entityType: 'service_user',
    entityId: id,
  });

  revalidatePath('/dashboard/clients');
  revalidatePath(`/dashboard/clients/${id}`);
  return { ok: true };
}

// ===========================================================================
// archiveClient — sets status to 'discharged'
// ===========================================================================

export async function archiveClient(id: string): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const { error } = await supabase
    .from('service_users')
    .update({ status: 'discharged' })
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId);

  if (error) {
    console.error('[clients.archiveClient]', error);
    return { ok: false, error: 'Could not archive client. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'ARCHIVE',
    entityType: 'service_user',
    entityId: id,
  });

  revalidatePath('/dashboard/clients');
  revalidatePath(`/dashboard/clients/${id}`);
  return { ok: true };
}

// ===========================================================================
// Contact CRUD
// ===========================================================================

export async function addContact(
  serviceUserId: string,
  contactData: ContactInput,
): Promise<AuthActionResult<{ id: string }>> {
  const ctx = await requireUser();
  const supabase = createClient();

  const parsed = contactSchema.safeParse(contactData);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  const { data, error } = await supabase
    .from('service_user_contacts')
    .insert({
      organisation_id: ctx.organisationId,
      service_user_id: serviceUserId,
      full_name: input.fullName,
      relationship: input.relationship ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      is_nok: input.isNok,
      has_portal_access: input.hasPortalAccess,
    })
    .select('id')
    .single();

  if (error || !data) {
    console.error('[clients.addContact]', error);
    return { ok: false, error: 'Could not add contact. Please try again.' };
  }

  // Contacts are part of the client's profile for audit purposes: a changed
  // next-of-kin number is exactly the kind of edit CQC expects attributed.
  // Logged against the service_user so it lands in that client's audit tab.
  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'INSERT',
    entityType: 'service_user',
    entityId: serviceUserId,
  });

  revalidatePath(`/dashboard/clients/${serviceUserId}`);
  return { ok: true, data: { id: data.id } };
}

export async function updateContact(
  id: string,
  contactData: ContactInput,
): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const parsed = contactSchema.safeParse(contactData);
  if (!parsed.success) {
    return {
      ok: false,
      error: 'Check the highlighted fields',
      fieldErrors: fieldErrorsFromZod(parsed.error),
    };
  }
  const input = parsed.data;

  const { data: existing } = await supabase
    .from('service_user_contacts')
    .select('id, service_user_id')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();

  if (!existing) return { ok: false, error: 'Contact not found.' };

  const { error } = await supabase
    .from('service_user_contacts')
    .update({
      full_name: input.fullName,
      relationship: input.relationship ?? null,
      phone: input.phone ?? null,
      email: input.email ?? null,
      is_nok: input.isNok,
      has_portal_access: input.hasPortalAccess,
    })
    .eq('id', id);

  if (error) {
    console.error('[clients.updateContact]', error);
    return { ok: false, error: 'Could not update contact. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'UPDATE',
    entityType: 'service_user',
    entityId: existing.service_user_id,
  });

  revalidatePath(`/dashboard/clients/${existing.service_user_id}`);
  return { ok: true };
}

export async function deleteContact(id: string): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const { data: existing } = await supabase
    .from('service_user_contacts')
    .select('id, service_user_id')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();

  if (!existing) return { ok: false, error: 'Contact not found.' };

  const { error } = await supabase.from('service_user_contacts').delete().eq('id', id);
  if (error) {
    console.error('[clients.deleteContact]', error);
    return { ok: false, error: 'Could not delete contact. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'DELETE',
    entityType: 'service_user',
    entityId: existing.service_user_id,
  });

  revalidatePath(`/dashboard/clients/${existing.service_user_id}`);
  return { ok: true };
}

