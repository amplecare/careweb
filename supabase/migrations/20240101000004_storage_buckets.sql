-- =============================================================================
-- AmpleCare AI — Migration 4
-- Supabase Storage buckets + tenant-scoped RLS for object storage.
--
-- We define five buckets, each used by a specific feature surface:
--   * documents — generic file store (DBS certs, RTW, contracts, OT reports, …)
--   * audio     — voice-to-care-note recordings (Whisper input)
--   * pdfs      — generated outputs (care plan PDFs, invoices, CQC packs)
--   * photos    — service user photos + visit attachments
--   * exports   — GDPR data exports, payroll CSVs, Xero output
--
-- Multi-tenancy convention: every object path MUST start with the
-- organisation_id, e.g.  documents/<org_uuid>/<entity_type>/<entity_id>/<file>.
-- The RLS policies key off the first path segment so a user can only ever
-- read/write objects under their own org's prefix.
-- =============================================================================

-- Buckets. `public = false` for all of them — every download goes through a
-- signed URL or our own routed handler so we can audit access. Files larger
-- than the per-bucket limit are rejected by Storage automatically.

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES
  ('documents', 'documents', false, 50 * 1024 * 1024, ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'application/vnd.ms-excel',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
    'image/jpeg', 'image/png', 'image/webp', 'image/heic'
  ]),
  ('audio',     'audio',     false, 25 * 1024 * 1024, ARRAY[
    'audio/mpeg', 'audio/mp4', 'audio/m4a', 'audio/wav',
    'audio/webm', 'audio/ogg', 'audio/aac'
  ]),
  ('pdfs',      'pdfs',      false, 50 * 1024 * 1024, ARRAY['application/pdf']),
  ('photos',    'photos',    false, 10 * 1024 * 1024, ARRAY[
    'image/jpeg', 'image/png', 'image/webp', 'image/heic', 'image/heif'
  ]),
  ('exports',   'exports',   false, 200 * 1024 * 1024, ARRAY[
    'text/csv', 'application/json', 'application/zip', 'application/pdf'
  ])
ON CONFLICT (id) DO NOTHING;

-- =============================================================================
-- RLS policies on storage.objects.
-- Supabase ships with RLS already enabled on storage.objects, but no
-- permissive policies — we add tenant-scoped ones here.
--
-- Path convention enforced:
--   <bucket>/<organisation_id>/...rest
-- so split_part(name, '/', 1) is the org id.
-- =============================================================================

-- Drop any same-named policy first so the migration is idempotent on re-runs.
DO $$
DECLARE
  buckets text[] := ARRAY['documents', 'audio', 'pdfs', 'photos', 'exports'];
  b text;
BEGIN
  FOREACH b IN ARRAY buckets LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects',
      'tenant_isolation_storage_' || b);
  END LOOP;
END $$;

-- Per-bucket policy — checks both the bucket id and the org prefix.
CREATE POLICY tenant_isolation_storage_documents ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'documents' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'documents' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_audio ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'audio' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'audio' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_pdfs ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'pdfs' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_photos ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'photos' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'photos' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_exports ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'exports' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'exports' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);
