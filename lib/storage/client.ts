/**
 * Storage helpers — encode the org-prefixed path convention enforced by the
 * Migration 4 storage RLS policies.
 *
 * Always build paths through these helpers. Building them manually is the
 * fastest way to upload a file to the wrong org's prefix and trip the RLS.
 */

import { createClient } from '@/lib/supabase/server';

export const STORAGE_BUCKETS = ['documents', 'audio', 'pdfs', 'photos', 'exports'] as const;
export type StorageBucket = (typeof STORAGE_BUCKETS)[number];

/**
 * Builds a tenant-scoped object key.
 * Example: storagePath('documents', orgId, 'dbs', carerId, 'certificate.pdf')
 *   → 'd0a…/dbs/c1b…/certificate.pdf'  (passed to .upload() / .createSignedUrl())
 */
export function storagePath(orgId: string, ...rest: string[]): string {
  return [orgId, ...rest.filter(Boolean)].join('/');
}

/** Convenience: signed URL for a private object, default 5 minutes. */
export async function signedUrl(
  bucket: StorageBucket,
  path: string,
  expiresInSeconds = 300,
) {
  const supabase = createClient();
  const { data, error } = await supabase.storage
    .from(bucket)
    .createSignedUrl(path, expiresInSeconds);
  if (error) throw error;
  return data.signedUrl;
}
