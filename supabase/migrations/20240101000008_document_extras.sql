-- =============================================================================
-- AmpleCare AI — Migration 8
-- Document metadata columns. The Phase 1 `documents` table captured only
-- `url`, which is fine for "we have a thing in storage somewhere" but not
-- enough to render a sensible list view (filename, MIME, size).
--
--   name        — original filename as the user supplied it (display only)
--   mime_type   — content-type captured at upload time
--   size_bytes  — file size at upload time (used to flag oversized uploads
--                 retroactively if storage quotas change)
--
-- All three are nullable so historical rows keep validating.
-- The `url` column is repurposed to hold the *storage path*
-- (<org_id>/<entity_id>/<filename>); signed URLs are generated on demand by
-- the server, so we never let a stale public URL slip into the DB.
-- =============================================================================

ALTER TABLE documents
  ADD COLUMN IF NOT EXISTS name       text,
  ADD COLUMN IF NOT EXISTS mime_type  text,
  ADD COLUMN IF NOT EXISTS size_bytes bigint;

COMMENT ON COLUMN documents.url IS
  'Storage path within the bucket (e.g. <org_id>/<entity_id>/<filename>). The server generates signed URLs on demand for display/download.';
COMMENT ON COLUMN documents.name IS 'Original filename supplied at upload time.';
COMMENT ON COLUMN documents.mime_type IS 'MIME content-type captured at upload time.';
COMMENT ON COLUMN documents.size_bytes IS 'File size in bytes captured at upload time.';
