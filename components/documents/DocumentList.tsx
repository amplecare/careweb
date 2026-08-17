'use client';

/**
 * DocumentList — generic, used for clients, carers, organisation policies.
 *
 *   - Sortable by upload date or expiry
 *   - Filterable by document type
 *   - Highlights expired (red) and expiring-within-30-days (amber) rows
 *   - Each row exposes download (signed URL) + delete + click-to-preview
 *
 * The parent owns the source of truth — passes `documents` in and gets
 * `onViewDocument` / `onDeleteDocument` callbacks back so the same list can
 * drive different viewer / confirmation flows.
 */

import { useMemo, useState } from 'react';
import {
  FileText,
  FileImage,
  Download,
  Trash2,
  Clock,
  ArrowDownUp,
} from 'lucide-react';
import {
  DOCUMENT_TYPES,
  DOCUMENT_TYPE_LABELS,
  type Document,
  type DocumentType,
} from '@/types/clients';

interface DocumentListProps {
  documents: Document[];
  uploaderNames?: Record<string, string>;
  onDownload?: (doc: Document) => void;
  onPreview?: (doc: Document) => void;
  onDelete?: (doc: Document) => void;
  /** Hide actions (used in read-only contexts e.g. inspector view). */
  readOnly?: boolean;
}

type SortField = 'created' | 'expiry';

export function DocumentList({
  documents,
  uploaderNames,
  onDownload,
  onPreview,
  onDelete,
  readOnly = false,
}: DocumentListProps) {
  const [typeFilter, setTypeFilter] = useState<DocumentType | 'all'>('all');
  const [sortBy, setSortBy] = useState<SortField>('created');

  const filtered = useMemo(() => {
    let rows = documents;
    if (typeFilter !== 'all') {
      rows = rows.filter((d) => d.document_type === typeFilter);
    }
    rows = [...rows].sort((a, b) => {
      if (sortBy === 'expiry') {
        const ax = a.expires_at ? new Date(a.expires_at).getTime() : Infinity;
        const bx = b.expires_at ? new Date(b.expires_at).getTime() : Infinity;
        return ax - bx;
      }
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
    return rows;
  }, [documents, typeFilter, sortBy]);

  if (documents.length === 0) {
    return (
      <div className="rounded-2xl border-2 border-dashed border-slate-200 bg-white py-12 px-6 text-center">
        <FileText size={28} className="mx-auto text-slate-400" aria-hidden />
        <p className="mt-3 text-sm font-bold text-slate-900">No documents yet</p>
        <p className="mt-1 text-xs text-slate-500">
          Uploaded files appear here with their type, expiry, and a one-click download.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {/* Filter / sort row */}
      <div className="flex flex-wrap items-center gap-2">
        <label className="inline-flex items-center gap-2 text-xs">
          <span className="font-bold uppercase tracking-widest text-slate-500">Type</span>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value as DocumentType | 'all')}
            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
          >
            <option value="all">All</option>
            {DOCUMENT_TYPES.map((t) => (
              <option key={t} value={t}>{DOCUMENT_TYPE_LABELS[t]}</option>
            ))}
          </select>
        </label>

        <label className="inline-flex items-center gap-2 text-xs">
          <ArrowDownUp size={12} className="text-slate-400" />
          <select
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortField)}
            className="h-9 px-3 rounded-md border border-slate-200 bg-white text-sm font-medium text-slate-700 focus:outline-none focus:ring-2 focus:ring-teal-600/40"
          >
            <option value="created">Sort: Newest first</option>
            <option value="expiry">Sort: Expiring soonest</option>
          </select>
        </label>

        <p className="ml-auto text-xs text-slate-500">
          {filtered.length} of {documents.length}
        </p>
      </div>

      {/* Rows */}
      <ul className="rounded-2xl border border-slate-200 bg-white divide-y divide-slate-100 overflow-hidden">
        {filtered.map((doc) => (
          <li key={doc.id}>
            <Row
              doc={doc}
              uploaderName={doc.uploaded_by ? uploaderNames?.[doc.uploaded_by] : undefined}
              onDownload={onDownload}
              onPreview={onPreview}
              onDelete={onDelete}
              readOnly={readOnly}
            />
          </li>
        ))}
      </ul>
    </div>
  );
}

/* --------------------------------------------------------------------- */

function Row({
  doc,
  uploaderName,
  onDownload,
  onPreview,
  onDelete,
  readOnly,
}: {
  doc: Document;
  uploaderName: string | undefined;
  onDownload?: (doc: Document) => void;
  onPreview?: (doc: Document) => void;
  onDelete?: (doc: Document) => void;
  readOnly: boolean;
}) {
  const Icon = pickIcon(doc.mime_type, doc.name, doc.url);
  const expiryState = classifyExpiry(doc.expires_at);
  const filename = doc.name ?? doc.url.split('/').pop() ?? 'document';
  const type = doc.document_type as DocumentType | null;
  const typeLabel = type && (DOCUMENT_TYPE_LABELS as Record<string, string>)[type] ? DOCUMENT_TYPE_LABELS[type as DocumentType] : doc.document_type ?? 'Document';

  return (
    <div className="flex items-center gap-3 px-4 py-3">
      <button
        type="button"
        onClick={() => onPreview?.(doc)}
        className="flex h-9 w-9 items-center justify-center rounded-md bg-slate-100 text-slate-600 hover:bg-teal-50 hover:text-teal-700 transition-colors flex-shrink-0"
        aria-label="Preview document"
      >
        <Icon size={15} aria-hidden />
      </button>

      <div
        role={onPreview ? 'button' : undefined}
        tabIndex={onPreview ? 0 : -1}
        onClick={() => onPreview?.(doc)}
        onKeyDown={(e) => {
          if ((e.key === 'Enter' || e.key === ' ') && onPreview) {
            e.preventDefault();
            onPreview(doc);
          }
        }}
        className={`flex-1 min-w-0 ${onPreview ? 'cursor-pointer' : ''}`}
      >
        <p className="text-sm font-semibold text-slate-900 truncate">
          {filename}
        </p>
        <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs">
          <span className="inline-flex items-center px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider bg-slate-100 text-slate-700">
            {typeLabel}
          </span>
          <span className="text-slate-500">
            Uploaded {relative(doc.created_at)}
            {uploaderName && <> · by {uploaderName}</>}
          </span>
          {doc.expires_at && (
            <span
              className={[
                'inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-bold uppercase tracking-wider',
                expiryState.tone,
              ].join(' ')}
            >
              <Clock size={9} />
              {expiryState.label}
            </span>
          )}
        </div>
      </div>

      {!readOnly && (
        <div className="flex items-center gap-1 flex-shrink-0">
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDownload?.(doc);
            }}
            disabled={!onDownload}
            className="p-2 rounded-md text-slate-500 hover:text-teal-700 hover:bg-teal-50 disabled:opacity-30"
            aria-label="Download"
          >
            <Download size={15} />
          </button>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onDelete?.(doc);
            }}
            disabled={!onDelete}
            className="p-2 rounded-md text-slate-500 hover:text-red-600 hover:bg-red-50 disabled:opacity-30"
            aria-label="Delete"
          >
            <Trash2 size={15} />
          </button>
        </div>
      )}
    </div>
  );
}

/* --------------------------------------------------------------------- */
/* Utilities                                                             */
/* --------------------------------------------------------------------- */

function pickIcon(mime: string | null, name: string | null, path: string | null) {
  const candidate = (mime ?? name ?? path ?? '').toLowerCase();
  if (
    candidate.startsWith('image/') ||
    /\.(png|jpe?g|webp|gif)$/i.test(candidate)
  ) {
    return FileImage;
  }
  return FileText;
}

function classifyExpiry(iso: string | null): { tone: string; label: string } {
  if (!iso) return { tone: '', label: '' };
  const expiresAt = new Date(iso).getTime();
  const diffDays = Math.floor((expiresAt - Date.now()) / (1000 * 60 * 60 * 24));
  if (diffDays < 0) {
    return { tone: 'bg-red-50 text-red-700', label: `Expired ${Math.abs(diffDays)}d ago` };
  }
  if (diffDays <= 30) {
    return {
      tone: 'bg-amber-50 text-amber-700',
      label: diffDays === 0 ? 'Expires today' : `Expires in ${diffDays}d`,
    };
  }
  return {
    tone: 'bg-slate-100 text-slate-600',
    label: `Expires ${new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })}`,
  };
}

function relative(iso: string) {
  const days = Math.floor((Date.now() - new Date(iso).getTime()) / (1000 * 60 * 60 * 24));
  if (days === 0) return 'today';
  if (days === 1) return 'yesterday';
  if (days < 7) return `${days}d ago`;
  return new Date(iso).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}
