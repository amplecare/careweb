-- =============================================================================
-- AmpleCare AI — Migration 5
-- Storage buckets v2: align with productspec.md.
--
-- The previous migration (00004_storage_buckets) created 5 generic buckets
-- (documents, audio, pdfs, photos, exports). The product spec asks for
-- 7 entity-specific buckets so paths and access policies can be tighter:
--
--   client-documents   (private, 50MB, PDF/DOC/DOCX/PNG/JPG)
--   staff-documents    (private, 50MB, PDF/DOC/DOCX/PNG/JPG)
--   visit-attachments  (private, 20MB, PNG/JPG/PDF)
--   audio-recordings   (private, 100MB, MP3/WAV/M4A/WEBM)
--   exports            (private, 100MB, PDF/CSV/XLSX)
--   avatars            (public,  5MB,  PNG/JPG/WEBP)
--   policy-documents   (private, 50MB, PDF/DOC/DOCX)
--
-- All private buckets enforce the path convention:
--     <organisation_id>/<entity_id>/<filename>
-- so split_part(name, '/', 1) == organisation_id. RLS pins access to the
-- caller's org via public.get_user_organisation_id().
--
-- The public `avatars` bucket is readable by anyone (signed URLs not needed
-- to render head shots on the directory listing), but writes are still
-- tenant-scoped — only an org's own members can upload/modify/delete
-- avatars under that org's prefix.
-- =============================================================================

-- ---------------------------------------------------------------------------
-- 1. Drop the old generic-bucket RLS policies so we can replace them.
-- We do NOT delete the legacy buckets themselves — Supabase blocks SQL deletes
-- on storage.buckets / storage.objects as a safety measure. The old empty
-- buckets (documents, audio, pdfs, photos) can sit unused; new code will only
-- write to the entity-specific buckets defined below.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  old_policies text[] := ARRAY[
    'tenant_isolation_storage_documents',
    'tenant_isolation_storage_audio',
    'tenant_isolation_storage_pdfs',
    'tenant_isolation_storage_photos',
    'tenant_isolation_storage_exports'
  ];
  p text;
BEGIN
  FOREACH p IN ARRAY old_policies LOOP
    EXECUTE format('DROP POLICY IF EXISTS %I ON storage.objects', p);
  END LOOP;
END $$;

-- ---------------------------------------------------------------------------
-- 2. Create / upsert the 7 buckets the spec calls for.
-- ON CONFLICT keeps the migration idempotent for re-runs.
-- ---------------------------------------------------------------------------
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types) VALUES
  ('client-documents',  'client-documents',  false,  50 * 1024 * 1024, ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg', 'image/png'
  ]),
  ('staff-documents',   'staff-documents',   false,  50 * 1024 * 1024, ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    'image/jpeg', 'image/png'
  ]),
  ('visit-attachments', 'visit-attachments', false,  20 * 1024 * 1024, ARRAY[
    'image/jpeg', 'image/png', 'application/pdf'
  ]),
  ('audio-recordings',  'audio-recordings',  false, 100 * 1024 * 1024, ARRAY[
    'audio/mpeg', 'audio/wav', 'audio/mp4', 'audio/m4a', 'audio/webm', 'audio/x-m4a'
  ]),
  ('exports',           'exports',           false, 100 * 1024 * 1024, ARRAY[
    'application/pdf',
    'text/csv',
    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
  ]),
  ('avatars',           'avatars',           true,    5 * 1024 * 1024, ARRAY[
    'image/jpeg', 'image/png', 'image/webp'
  ]),
  ('policy-documents',  'policy-documents',  false,  50 * 1024 * 1024, ARRAY[
    'application/pdf',
    'application/msword',
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document'
  ])
ON CONFLICT (id) DO UPDATE SET
  public             = EXCLUDED.public,
  file_size_limit    = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

-- ---------------------------------------------------------------------------
-- 3. RLS policies for the six PRIVATE buckets.
-- Per-bucket policies are simpler to audit than one parametric policy.
-- ---------------------------------------------------------------------------
DO $$
DECLARE
  private_buckets text[] := ARRAY[
    'client-documents',
    'staff-documents',
    'visit-attachments',
    'audio-recordings',
    'exports',
    'policy-documents'
  ];
  b text;
BEGIN
  FOREACH b IN ARRAY private_buckets LOOP
    EXECUTE format(
      'DROP POLICY IF EXISTS %I ON storage.objects',
      'tenant_isolation_storage_' || replace(b, '-', '_')
    );
  END LOOP;
END $$;

CREATE POLICY tenant_isolation_storage_client_documents ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'client-documents'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'client-documents'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_staff_documents ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'staff-documents'   AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'staff-documents'   AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_visit_attachments ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'visit-attachments' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'visit-attachments' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_audio_recordings ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'audio-recordings'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'audio-recordings'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_exports ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'exports'           AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'exports'           AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY tenant_isolation_storage_policy_documents ON storage.objects
  FOR ALL TO authenticated
  USING      (bucket_id = 'policy-documents'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'policy-documents'  AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

-- ---------------------------------------------------------------------------
-- 4. RLS policies for the PUBLIC `avatars` bucket.
-- Anyone can SELECT (read) — needed for the consumer-facing directory.
-- Writes (INSERT/UPDATE/DELETE) are still tenant-scoped.
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS avatars_public_read    ON storage.objects;
DROP POLICY IF EXISTS avatars_tenant_write   ON storage.objects;
DROP POLICY IF EXISTS avatars_tenant_update  ON storage.objects;
DROP POLICY IF EXISTS avatars_tenant_delete  ON storage.objects;

CREATE POLICY avatars_public_read ON storage.objects
  FOR SELECT TO anon, authenticated
  USING (bucket_id = 'avatars');

CREATE POLICY avatars_tenant_write ON storage.objects
  FOR INSERT TO authenticated
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY avatars_tenant_update ON storage.objects
  FOR UPDATE TO authenticated
  USING      (bucket_id = 'avatars' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text)
  WITH CHECK (bucket_id = 'avatars' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

CREATE POLICY avatars_tenant_delete ON storage.objects
  FOR DELETE TO authenticated
  USING (bucket_id = 'avatars' AND (storage.foldername(name))[1] = public.get_user_organisation_id()::text);

-- ---------------------------------------------------------------------------
-- 5. SQL helper — single source of truth for the storage path convention.
-- Server-side code should call this before any upload so the path can never
-- drift from what RLS expects. Pure function, no DB lookups.
-- ---------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.get_storage_path(
  bucket    text,
  org_id    uuid,
  entity_id uuid,
  filename  text
) RETURNS text
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT org_id::text || '/' || entity_id::text || '/' || filename
$$;

COMMENT ON FUNCTION public.get_storage_path IS
  'Returns the canonical storage path for a tenant-scoped object: <org_id>/<entity_id>/<filename>. The `bucket` argument is accepted for caller ergonomics but the bucket id is set separately on the upload call.';

GRANT EXECUTE ON FUNCTION public.get_storage_path(text, uuid, uuid, text) TO authenticated;
