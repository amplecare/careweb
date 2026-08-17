'use server';

/**
 * Server Actions for the documents module (Phase 2 — Prompt 4).
 *
 * Upload pattern:
 *   The browser uploads the file straight to Supabase Storage using the
 *   user's anon-session client (RLS pins writes to the caller's org). Once
 *   the file is in the bucket, the client calls `uploadDocument()` with the
 *   storage path + metadata and we INSERT the `documents` row + audit log
 *   entry. Two-stage like this avoids the 10MB Server Action body cap and
 *   keeps a single source of truth for who's allowed to write where (RLS).
 *
 * Bucket routing is by entity_type:
 *   service_user → client-documents
 *   carer        → staff-documents
 *   visit        → visit-attachments
 *   organisation → policy-documents
 *   default      → client-documents (safest fallback for the "other" case)
 */

import 'server-only';
import { revalidatePath } from 'next/cache';
import { requireUser } from '@/lib/auth/rbac';
import { createClient } from '@/lib/supabase/server';
import type { AuthActionResult } from '@/types/auth';
import type { Document, DocumentBucket, DocumentType } from '@/types/clients';

// ===========================================================================
// Helpers
// ===========================================================================

/** Map entity_type → bucket. Keeps the convention in one place. */
function bucketForEntity(entityType: string): DocumentBucket {
  switch (entityType) {
    case 'carer':
    case 'user':
      return 'staff-documents';
    case 'visit':
      return 'visit-attachments';
    case 'organisation':
    case 'policy':
      return 'policy-documents';
    case 'service_user':
    default:
      return 'client-documents';
  }
}

async function logAudit(
  supabase: ReturnType<typeof createClient>,
  args: {
    organisationId: string;
    userId: string;
    action: 'INSERT' | 'DELETE';
    entityType: string;
    entityId: string;
  },
): Promise<void> {
  await supabase.from('audit_logs').insert({
    organisation_id: args.organisationId,
    user_id: args.userId,
    action: args.action,
    entity_type: args.entityType,
    entity_id: args.entityId,
  });
}

// ===========================================================================
// uploadDocument — records a document row after the browser has uploaded
// the file to storage. Returns the new row so the caller can render it
// without a re-fetch.
// ===========================================================================

export interface UploadDocumentArgs {
  /** Storage path (relative to the bucket): `<org_id>/<entity_id>/<filename>`. */
  storagePath: string;
  /** Storage bucket id the file lives in. */
  bucket: DocumentBucket;
  entityType: 'service_user' | 'carer' | 'visit' | 'organisation' | 'policy';
  entityId: string;
  documentType: DocumentType | null;
  /** ISO date string (yyyy-mm-dd), or null. */
  expiresAt: string | null;
  name: string;
  mimeType: string;
  sizeBytes: number;
}

export async function uploadDocument(
  args: UploadDocumentArgs,
): Promise<AuthActionResult<{ document: Document }>> {
  const ctx = await requireUser();
  const supabase = createClient();

  // Defence in depth — the storage path MUST start with the caller's org id,
  // matching the RLS policy on storage.objects. The browser controls the
  // path it uploaded to so we re-check before persisting.
  if (!args.storagePath.startsWith(`${ctx.organisationId}/`)) {
    return {
      ok: false,
      error: 'Storage path is missing the org prefix — refusing to record this row.',
    };
  }

  // Verify the bucket choice is consistent with the entity_type — saves
  // an "I uploaded a carer DBS into client-documents" silent foot-gun.
  const expectedBucket = bucketForEntity(args.entityType);
  if (args.bucket !== expectedBucket) {
    return {
      ok: false,
      error: `Bucket mismatch — ${args.entityType} files belong in ${expectedBucket}.`,
    };
  }

  const { data: row, error } = await supabase
    .from('documents')
    .insert({
      organisation_id: ctx.organisationId,
      entity_type: args.entityType,
      entity_id: args.entityId,
      document_type: args.documentType,
      url: args.storagePath,
      uploaded_by: ctx.userId,
      expires_at: args.expiresAt,
      name: args.name,
      mime_type: args.mimeType,
      size_bytes: args.sizeBytes,
    })
    .select(
      'id, organisation_id, entity_type, entity_id, document_type, url, uploaded_by, expires_at, name, mime_type, size_bytes, created_at',
    )
    .single();

  if (error || !row) {
    console.error('[documents.uploadDocument]', error);
    return { ok: false, error: 'Could not record the upload. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'INSERT',
    entityType: `document:${args.entityType}`,
    entityId: row.id,
  });

  if (args.entityType === 'service_user') {
    revalidatePath(`/dashboard/clients/${args.entityId}`);
  }

  return { ok: true, data: { document: row as Document } };
}

// ===========================================================================
// getDocuments
// ===========================================================================

export async function getDocuments(
  entityType: string,
  entityId: string,
): Promise<Document[]> {
  const ctx = await requireUser();
  const supabase = createClient();

  const { data, error } = await supabase
    .from('documents')
    .select(
      'id, organisation_id, entity_type, entity_id, document_type, url, uploaded_by, expires_at, name, mime_type, size_bytes, created_at',
    )
    .eq('organisation_id', ctx.organisationId)
    .eq('entity_type', entityType)
    .eq('entity_id', entityId)
    .order('created_at', { ascending: false });

  if (error) {
    console.error('[documents.getDocuments]', error);
    return [];
  }
  return (data ?? []) as Document[];
}

// ===========================================================================
// deleteDocument — drops the storage object and the row.
// ===========================================================================

export async function deleteDocument(id: string): Promise<AuthActionResult> {
  const ctx = await requireUser();
  const supabase = createClient();

  const { data: row, error: fetchError } = await supabase
    .from('documents')
    .select('id, entity_type, entity_id, url')
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId)
    .maybeSingle();

  if (fetchError || !row) {
    return { ok: false, error: 'Document not found.' };
  }

  const bucket = bucketForEntity(row.entity_type);

  // Storage delete is best-effort — a stray object in the bucket is annoying
  // but the row delete is what protects the audit trail. If both fail we
  // surface the error; if only storage fails we still wipe the row so the
  // user isn't stuck looking at a "ghost" entry in the list.
  await supabase.storage.from(bucket).remove([row.url]).catch(() => {});

  const { error: deleteError } = await supabase
    .from('documents')
    .delete()
    .eq('id', id)
    .eq('organisation_id', ctx.organisationId);

  if (deleteError) {
    console.error('[documents.deleteDocument]', deleteError);
    return { ok: false, error: 'Could not delete document. Please try again.' };
  }

  await logAudit(supabase, {
    organisationId: ctx.organisationId,
    userId: ctx.userId,
    action: 'DELETE',
    entityType: `document:${row.entity_type}`,
    entityId: id,
  });

  if (row.entity_type === 'service_user') {
    revalidatePath(`/dashboard/clients/${row.entity_id}`);
  }
  return { ok: true };
}

// ===========================================================================
// getSignedUrl — 1-hour signed URL for downloads/inline rendering.
// ===========================================================================

export async function getSignedUrl(
  documentPath: string,
  bucket: DocumentBucket,
): Promise<AuthActionResult<{ url: string }>> {
  // requireUser ensures only signed-in tenants can mint URLs; RLS on
  // storage.objects ensures they can only mint URLs for their own org.
  await requireUser();
  const supabase = createClient();

  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(documentPath, 60 * 60);

  if (error || !data?.signedUrl) {
    console.error('[documents.getSignedUrl]', error);
    return { ok: false, error: 'Could not generate a download link.' };
  }
  return { ok: true, data: { url: data.signedUrl } };
}

// ===========================================================================
// getExpiringDocuments — for the compliance / dashboard alerts widget.
// ===========================================================================

export async function getExpiringDocuments(
  daysAhead: number,
): Promise<Document[]> {
  const ctx = await requireUser();
  const supabase = createClient();

  const horizon = new Date();
  horizon.setUTCDate(horizon.getUTCDate() + Math.max(0, Math.floor(daysAhead)));
  const horizonIso = horizon.toISOString();

  const { data, error } = await supabase
    .from('documents')
    .select(
      'id, organisation_id, entity_type, entity_id, document_type, url, uploaded_by, expires_at, name, mime_type, size_bytes, created_at',
    )
    .eq('organisation_id', ctx.organisationId)
    .not('expires_at', 'is', null)
    .lte('expires_at', horizonIso)
    .order('expires_at', { ascending: true });

  if (error) {
    console.error('[documents.getExpiringDocuments]', error);
    return [];
  }
  return (data ?? []) as Document[];
}
