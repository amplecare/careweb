'use client';

/**
 * DocumentUploader — drag-and-drop + click-to-browse, type picker,
 * optional expiry, live progress bar.
 *
 * Flow:
 *   1. User picks a file (drop or browse).
 *   2. We validate size + MIME against the bucket's rules.
 *   3. Browser uploads straight to the appropriate Supabase Storage bucket
 *      using the user's session — RLS on storage.objects pins the write
 *      to the caller's org.
 *   4. On 200, we call the `uploadDocument` server action with the metadata
 *      (storage path, name, size, mime, type, expiry) which inserts the
 *      `documents` row + audits the action.
 *
 * The browser-side upload bypasses Next.js's 10MB body limit on Server
 * Actions, so files up to the bucket's 50MB cap go through.
 */

import {
  useCallback,
  useRef,
  useState,
  type ChangeEvent,
  type DragEvent,
} from 'react';
import { useRouter } from 'next/navigation';
import { UploadCloud, FileText, AlertCircle, X, Check } from 'lucide-react';
import { createClient } from '@/lib/supabase/client';
import { uploadDocument } from '@/app/actions/documents';
import {
  DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  type Document,
  type DocumentBucket,
  type DocumentType,
} from '@/types/clients';
import { useOrganisation } from '@/lib/features/context';

/** MIME → bucket rule mapping. Mirrors migration 5 so we catch rejects
 *  client-side and explain them properly before hitting the network. */
const BUCKET_LIMITS: Record<DocumentBucket, { maxBytes: number; mimes: string[] }> = {
  'client-documents': {
    maxBytes: 50 * 1024 * 1024,
    mimes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ],
  },
  'staff-documents': {
    maxBytes: 50 * 1024 * 1024,
    mimes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'image/jpeg',
      'image/png',
    ],
  },
  'visit-attachments': {
    maxBytes: 20 * 1024 * 1024,
    mimes: ['image/jpeg', 'image/png', 'application/pdf'],
  },
  'policy-documents': {
    maxBytes: 50 * 1024 * 1024,
    mimes: [
      'application/pdf',
      'application/msword',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    ],
  },
};

interface DocumentUploaderProps {
  entityType: 'service_user' | 'carer' | 'visit' | 'organisation' | 'policy';
  entityId: string;
  bucket: DocumentBucket;
  /** Default document type pre-selected in the dropdown. */
  defaultType?: DocumentType;
  /** Called once the documents row is recorded. */
  onUploaded?: (doc: Document) => void;
  /** Render compact (single row) — used inside tab panels. */
  compact?: boolean;
}

interface PendingFile {
  file: File;
  documentType: DocumentType;
  expiresAt: string; // yyyy-mm-dd or ''
}

export function DocumentUploader({
  entityType,
  entityId,
  bucket,
  defaultType = 'other',
  onUploaded,
  compact = false,
}: DocumentUploaderProps) {
  const router = useRouter();
  const { organisation } = useOrganisation();
  const inputRef = useRef<HTMLInputElement>(null);
  const [pending, setPending] = useState<PendingFile | null>(null);
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const accept = BUCKET_LIMITS[bucket].mimes.join(',');

  // --- File handlers ---------------------------------------------------

  const validate = useCallback(
    (file: File): string | null => {
      const rule = BUCKET_LIMITS[bucket];
      if (file.size > rule.maxBytes) {
        return `Files must be ${(rule.maxBytes / 1024 / 1024).toFixed(0)} MB or smaller (this one is ${(file.size / 1024 / 1024).toFixed(1)} MB).`;
      }
      if (rule.mimes.length && file.type && !rule.mimes.includes(file.type)) {
        return `${file.type || 'This file type'} isn't accepted for this bucket.`;
      }
      return null;
    },
    [bucket],
  );

  function pickFile(file: File) {
    setError(null);
    const validationError = validate(file);
    if (validationError) {
      setError(validationError);
      return;
    }
    setPending({ file, documentType: defaultType, expiresAt: '' });
  }

  function onInputChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (file) pickFile(file);
  }

  function onDrop(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) pickFile(file);
  }

  function onDragOver(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(true);
  }

  function onDragLeave(e: DragEvent<HTMLLabelElement>) {
    e.preventDefault();
    setIsDragging(false);
  }

  function cancelPending() {
    setPending(null);
    setError(null);
    setProgress(0);
  }

  // --- Upload ----------------------------------------------------------

  async function doUpload() {
    if (!pending || !organisation) return;
    setError(null);
    setUploading(true);
    setProgress(0);

    try {
      // Path: <org_id>/<entity_id>/<timestamp>_<sanitized-filename>
      const safeName = pending.file.name.replace(/[^A-Za-z0-9._-]/g, '_');
      const path = `${organisation.id}/${entityId}/${Date.now()}_${safeName}`;

      const supabase = createClient();

      // supabase-js doesn't expose upload progress yet — fake a smooth bar
      // so the user has feedback. Real progress lands when the SDK does.
      const tick = window.setInterval(() => {
        setProgress((p) => (p < 90 ? p + Math.max(1, (90 - p) / 10) : p));
      }, 120);

      const { error: uploadError } = await supabase.storage
        .from(bucket)
        .upload(path, pending.file, {
          upsert: false,
          contentType: pending.file.type || 'application/octet-stream',
        });

      window.clearInterval(tick);

      if (uploadError) {
        setError(uploadError.message);
        setProgress(0);
        return;
      }
      setProgress(95);

      const res = await uploadDocument({
        storagePath: path,
        bucket,
        entityType,
        entityId,
        documentType: pending.documentType,
        expiresAt: pending.expiresAt || null,
        name: pending.file.name,
        mimeType: pending.file.type || 'application/octet-stream',
        sizeBytes: pending.file.size,
      });

      if (!res.ok) {
        // Roll back the storage object so we don't orphan it.
        await supabase.storage.from(bucket).remove([path]).catch(() => {});
        setError(res.error);
        setProgress(0);
        return;
      }

      setProgress(100);
      onUploaded?.(res.data!.document);
      router.refresh();
      // Brief flash of "done" before resetting.
      window.setTimeout(() => {
        setPending(null);
        setUploading(false);
        setProgress(0);
      }, 600);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Upload failed');
      setProgress(0);
      setUploading(false);
    } finally {
      // setUploading(false) happens in the setTimeout above on success so
      // the user can see the green tick — leave it alone here.
    }
  }

  // --- Render ----------------------------------------------------------

  if (pending) {
    return (
      <div className="rounded-2xl border-2 border-teal-200 bg-teal-50/40 p-4 sm:p-5 space-y-3">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 items-center justify-center rounded-md bg-white border border-teal-200 text-teal-700">
            <FileText size={18} aria-hidden />
          </span>
          <div className="flex-1 min-w-0">
            <p className="text-sm font-semibold text-slate-900 truncate">{pending.file.name}</p>
            <p className="text-xs text-slate-500">
              {(pending.file.size / 1024 / 1024).toFixed(2)} MB · {pending.file.type || 'unknown type'}
            </p>
          </div>
          {!uploading && (
            <button
              type="button"
              onClick={cancelPending}
              className="p-1.5 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50"
              aria-label="Cancel"
            >
              <X size={14} />
            </button>
          )}
        </div>

        <div className="grid sm:grid-cols-2 gap-2">
          <label className="text-xs">
            <span className="block font-semibold text-slate-700 mb-1">Document type</span>
            <select
              value={pending.documentType}
              onChange={(e) =>
                setPending({ ...pending, documentType: e.target.value as DocumentType })
              }
              disabled={uploading}
              className="block w-full h-9 rounded-md border border-slate-200 bg-white text-sm font-medium px-2.5 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
            >
              {DOCUMENT_TYPES.map((t) => (
                <option key={t} value={t}>{DOCUMENT_TYPE_LABELS[t]}</option>
              ))}
            </select>
          </label>
          <label className="text-xs">
            <span className="block font-semibold text-slate-700 mb-1">
              Expires <span className="text-slate-400 font-normal">(optional)</span>
            </span>
            <input
              type="date"
              value={pending.expiresAt}
              onChange={(e) => setPending({ ...pending, expiresAt: e.target.value })}
              disabled={uploading}
              className="block w-full h-9 rounded-md border border-slate-200 bg-white text-sm font-medium px-2.5 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
            />
          </label>
        </div>

        {/* Progress bar */}
        {(uploading || progress > 0) && (
          <div className="space-y-1.5">
            <div className="h-1.5 rounded-full bg-slate-200 overflow-hidden">
              <div
                className={`h-full transition-all duration-200 ${progress >= 100 ? 'bg-emerald-500' : 'bg-teal-600'}`}
                style={{ width: `${Math.min(100, progress)}%` }}
              />
            </div>
            <p className="text-[10px] font-semibold text-slate-500 flex items-center gap-1">
              {progress >= 100 ? (
                <>
                  <Check size={11} className="text-emerald-600" /> Uploaded
                </>
              ) : (
                <>Uploading… {Math.floor(progress)}%</>
              )}
            </p>
          </div>
        )}

        {error && (
          <div className="flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
            <AlertCircle size={13} />
            {error}
          </div>
        )}

        {!uploading && (
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={cancelPending}
              className="px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 border border-slate-200 bg-white hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={doUpload}
              className="px-4 py-1.5 rounded-md text-xs font-bold bg-teal-600 text-white hover:bg-teal-700"
            >
              Upload
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <label
      onDrop={onDrop}
      onDragOver={onDragOver}
      onDragLeave={onDragLeave}
      htmlFor="doc-uploader-input"
      className={[
        'block w-full cursor-pointer rounded-2xl border-2 border-dashed transition-colors',
        compact ? 'p-4' : 'p-8',
        isDragging
          ? 'border-teal-400 bg-teal-50'
          : 'border-slate-300 bg-white hover:border-slate-400 hover:bg-slate-50',
      ].join(' ')}
    >
      <input
        ref={inputRef}
        id="doc-uploader-input"
        type="file"
        accept={accept}
        onChange={onInputChange}
        className="sr-only"
      />
      <div className={`flex items-center ${compact ? 'gap-3' : 'flex-col gap-2 text-center'}`}>
        <span
          className={[
            'flex items-center justify-center rounded-full',
            compact ? 'h-10 w-10' : 'h-12 w-12',
            isDragging ? 'bg-teal-100 text-teal-700' : 'bg-slate-100 text-slate-500',
          ].join(' ')}
        >
          <UploadCloud size={compact ? 18 : 22} aria-hidden />
        </span>
        <div className={compact ? 'flex-1 min-w-0' : ''}>
          <p className="text-sm font-semibold text-slate-900">
            {isDragging ? 'Drop the file to upload' : 'Drop a file or click to browse'}
          </p>
          <p className="mt-0.5 text-xs text-slate-500">
            Accepted: {accept.split(',').map((m) => m.split('/').pop()).join(', ')}.
            Max {(BUCKET_LIMITS[bucket].maxBytes / 1024 / 1024).toFixed(0)} MB.
          </p>
        </div>
      </div>

      {error && (
        <div className="mt-3 flex items-center gap-2 rounded-md border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
          <AlertCircle size={13} />
          {error}
        </div>
      )}
    </label>
  );
}
