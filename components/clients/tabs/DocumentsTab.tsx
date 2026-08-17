'use client';

/**
 * Documents tab — thin shell around the generic document components.
 *
 *   - DocumentUploader handles drag/drop, validation, storage upload, and
 *     calls the `uploadDocument` server action to record the row.
 *   - DocumentList renders rows + filter/sort + per-row download/delete.
 *   - DocumentViewer renders the picked document in an inline sheet (PDF
 *     via iframe, image via <img>).
 *
 * All three are entity-agnostic; passing `service_user` + `client-documents`
 * here scopes them to client documents. Carer / org docs reuse the same
 * components later in the build.
 */

import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { DocumentUploader } from '@/components/documents/DocumentUploader';
import { DocumentList } from '@/components/documents/DocumentList';
import { DocumentViewer } from '@/components/documents/DocumentViewer';
import { deleteDocument, getSignedUrl } from '@/app/actions/documents';
import type { Document } from '@/types/clients';

/** Re-exported so the server page can keep importing this name. */
export type ClientDocument = Document;

/** Used by AuditTrailTab via the dashboard route — keep the type here so the
 *  detail page doesn't have to import from two files. */
export interface AuditEntry {
  id: string;
  action: string;
  user_id: string | null;
  created_at: string;
}

interface DocumentsTabProps {
  clientId: string;
  initialDocuments: ClientDocument[];
  /** Reserved — kept for future per-uploader name resolution. */
  currentUserId?: string;
}

export function DocumentsTab({ clientId, initialDocuments }: DocumentsTabProps) {
  const router = useRouter();
  const [documents, setDocuments] = useState<Document[]>(initialDocuments);
  const [viewing, setViewing] = useState<Document | null>(null);
  const [, startTransition] = useTransition();

  async function handleDownload(doc: Document) {
    const res = await getSignedUrl(doc.url, 'client-documents');
    if (!res.ok) {
      window.alert(res.error);
      return;
    }
    // Trigger a native download via a transient anchor.
    const a = window.document.createElement('a');
    a.href = res.data!.url;
    a.download = doc.name ?? '';
    window.document.body.appendChild(a);
    a.click();
    a.remove();
  }

  function handleDelete(doc: Document) {
    if (!window.confirm(`Delete ${doc.name ?? 'this document'}?`)) return;
    startTransition(async () => {
      const res = await deleteDocument(doc.id);
      if (!res.ok) {
        window.alert(res.error);
        return;
      }
      setDocuments((prev) => prev.filter((d) => d.id !== doc.id));
      router.refresh();
    });
  }

  function handleUploaded(doc: Document) {
    setDocuments((prev) => [doc, ...prev]);
  }

  return (
    <div className="space-y-5">
      <DocumentUploader
        entityType="service_user"
        entityId={clientId}
        bucket="client-documents"
        onUploaded={handleUploaded}
      />

      <DocumentList
        documents={documents}
        onPreview={(doc) => setViewing(doc)}
        onDownload={handleDownload}
        onDelete={handleDelete}
      />

      <DocumentViewer
        document={viewing}
        bucket="client-documents"
        onClose={() => setViewing(null)}
      />
    </div>
  );
}
