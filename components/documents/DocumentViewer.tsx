'use client';

/**
 * DocumentViewer — modal sheet that renders the picked document inline.
 *
 *   - PDFs render via a native `<iframe>` against the signed URL (browsers
 *     ship with a PDF plugin, no JS PDF library required).
 *   - Images render in an `<img>`.
 *   - Anything else falls back to a "this file type can't be previewed" card
 *     with a download button.
 *
 * The viewer fetches the signed URL via the `getSignedUrl` server action
 * once it opens. The URL is valid for an hour — plenty for a preview session
 * and short enough that it can't be shared casually.
 */

import { useEffect, useState } from 'react';
import { X, Download, ExternalLink, FileText } from 'lucide-react';
import {
  DOCUMENT_TYPE_LABELS,
  type Document,
  type DocumentBucket,
  type DocumentType,
} from '@/types/clients';
import { getSignedUrl } from '@/app/actions/documents';

interface DocumentViewerProps {
  document: Document | null;
  bucket: DocumentBucket;
  uploaderName?: string;
  onClose: () => void;
}

export function DocumentViewer({ document: doc, bucket, uploaderName, onClose }: DocumentViewerProps) {
  const [signedUrl, setSignedUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Reset when the doc changes (panel re-used across clicks).
  useEffect(() => {
    if (!doc) return;
    let cancelled = false;
    setSignedUrl(null);
    setError(null);
    setLoading(true);
    (async () => {
      const res = await getSignedUrl(doc.url, bucket);
      if (cancelled) return;
      if (res.ok) setSignedUrl(res.data!.url);
      else setError(res.error);
      setLoading(false);
    })();
    return () => {
      cancelled = true;
    };
  }, [doc, bucket]);

  // Esc closes.
  useEffect(() => {
    if (!doc) return;
    function onKey(e: KeyboardEvent) {
      if (e.key === 'Escape') onClose();
    }
    window.document.addEventListener('keydown', onKey);
    return () => window.document.removeEventListener('keydown', onKey);
  }, [doc, onClose]);

  if (!doc) return null;

  const isPdf =
    doc.mime_type?.includes('pdf') ||
    /\.pdf$/i.test(doc.name ?? doc.url ?? '');
  const isImage =
    doc.mime_type?.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(doc.name ?? doc.url ?? '');
  const filename = doc.name ?? doc.url.split('/').pop() ?? 'document';
  const docType = doc.document_type as DocumentType | null;
  const typeLabel =
    docType && (DOCUMENT_TYPE_LABELS as Record<string, string>)[docType]
      ? DOCUMENT_TYPE_LABELS[docType as DocumentType]
      : doc.document_type ?? 'Document';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={filename}
      className="fixed inset-0 z-50 flex items-stretch justify-center p-0 sm:p-6"
    >
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-slate-900/60 backdrop-blur-sm"
        onClick={onClose}
        aria-hidden
      />

      {/* Sheet */}
      <div className="relative flex flex-col w-full max-w-5xl bg-white sm:rounded-2xl overflow-hidden shadow-2xl">
        {/* Header */}
        <header className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3 border-b border-slate-200">
          <div className="min-w-0">
            <p className="text-[10px] font-bold uppercase tracking-widest text-teal-700">
              {typeLabel}
            </p>
            <p className="mt-0.5 text-sm font-semibold text-slate-900 truncate">
              {filename}
            </p>
          </div>
          <div className="flex items-center gap-1 flex-shrink-0">
            {signedUrl && (
              <>
                <a
                  href={signedUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-semibold text-slate-700 border border-slate-200 hover:bg-slate-50"
                >
                  <ExternalLink size={12} /> Open
                </a>
                <a
                  href={signedUrl}
                  download={filename}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-bold text-white bg-slate-900 hover:bg-teal-600"
                >
                  <Download size={12} /> Download
                </a>
              </>
            )}
            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-md text-slate-500 hover:text-slate-900 hover:bg-slate-100"
              aria-label="Close"
            >
              <X size={16} />
            </button>
          </div>
        </header>

        {/* Body — split: viewer + metadata sidebar */}
        <div className="flex-1 flex flex-col lg:flex-row min-h-0">
          {/* Viewer */}
          <div className="flex-1 bg-slate-100 min-h-[60vh] lg:min-h-0 flex items-center justify-center overflow-auto">
            {loading && (
              <div className="text-sm text-slate-500 inline-flex items-center gap-2">
                <span className="h-3 w-3 rounded-full bg-teal-500 animate-pulse" />
                Loading…
              </div>
            )}
            {error && (
              <div className="text-sm text-red-700 max-w-sm text-center px-6">
                {error}
              </div>
            )}
            {!loading && !error && signedUrl && (
              <>
                {isImage ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={signedUrl}
                    alt={filename}
                    className="max-h-[80vh] max-w-full object-contain"
                  />
                ) : isPdf ? (
                  <iframe
                    src={signedUrl}
                    title={filename}
                    className="w-full h-[80vh] bg-white border-0"
                  />
                ) : (
                  <div className="flex flex-col items-center text-center p-8 max-w-sm">
                    <FileText size={32} className="text-slate-400 mb-3" aria-hidden />
                    <p className="text-sm font-bold text-slate-900">No inline preview</p>
                    <p className="mt-1 text-xs text-slate-500">
                      This file type can&apos;t be previewed in the browser. Click
                      Download or Open to see it.
                    </p>
                  </div>
                )}
              </>
            )}
          </div>

          {/* Metadata sidebar */}
          <aside className="w-full lg:w-72 lg:border-l border-t lg:border-t-0 border-slate-200 p-5 bg-white text-sm space-y-3">
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500">
              Metadata
            </p>
            <dl className="divide-y divide-slate-100">
              <Meta label="Type">{typeLabel}</Meta>
              <Meta label="Uploaded">
                {new Date(doc.created_at).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'short',
                  year: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}
              </Meta>
              {uploaderName && <Meta label="Uploaded by">{uploaderName}</Meta>}
              <Meta label="Expires">
                {doc.expires_at
                  ? new Date(doc.expires_at).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
                  : '—'}
              </Meta>
              <Meta label="Size">
                {doc.size_bytes != null ? `${(doc.size_bytes / 1024 / 1024).toFixed(2)} MB` : '—'}
              </Meta>
              <Meta label="MIME">
                <code className="text-xs">{doc.mime_type ?? '—'}</code>
              </Meta>
            </dl>
          </aside>
        </div>
      </div>
    </div>
  );
}

function Meta({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="py-2 grid grid-cols-3 gap-3 first:pt-0 last:pb-0">
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className="text-sm text-slate-900 col-span-2 break-words">{children}</dd>
    </div>
  );
}
