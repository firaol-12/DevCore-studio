"use client";

import { useEffect, useState } from "react";
import { ExternalLink, Loader2 } from "lucide-react";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { normalizeApiError } from "@/lib/admin-api-client";
import { getKnowledgeDocument } from "@/lib/api/knowledge";
import type { KnowledgeDocument, KnowledgeDocumentDetail } from "@/types/admin-models";

interface DocumentViewerDialogProps {
  document: KnowledgeDocument | null;
  onOpenChange: (open: boolean) => void;
}

/** Shows the text the chatbot reads from a document, chunk by chunk. */
export function DocumentViewerDialog({ document, onOpenChange }: DocumentViewerDialogProps) {
  const [detail, setDetail] = useState<KnowledgeDocumentDetail | null>(null);
  const [error, setError] = useState<string | null>(null);
  const documentId = document?.id ?? null;

  useEffect(() => {
    if (documentId === null) return;
    let active = true;
    getKnowledgeDocument(documentId)
      .then((data) => {
        if (active) setDetail(data);
      })
      .catch((err: unknown) => {
        if (active) setError(normalizeApiError(err).message);
      });
    return () => {
      active = false;
    };
  }, [documentId]);

  const shown = detail && detail.id === documentId ? detail : null;

  return (
    <Dialog
      open={document !== null}
      onOpenChange={(open) => {
        if (!open) {
          setDetail(null);
          setError(null);
        }
        onOpenChange(open);
      }}
    >
      <DialogContent className="max-h-[90vh] overflow-y-auto bg-adm-card p-6 sm:max-w-3xl">
        <DialogHeader className="pr-6">
          <DialogTitle className="text-lg font-semibold text-adm-fg">
            {document?.title}
          </DialogTitle>
          <DialogDescription className="text-xs text-adm-muted">
            This is the text the chatbot reads from this{" "}
            {document?.source === "site" ? "page" : "document"}, split into the
            chunks it searches.
          </DialogDescription>
        </DialogHeader>

        {document?.file_url && (
          <a
            href={document.file_url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex w-fit items-center gap-1.5 text-sm font-medium text-adm-accent hover:underline"
          >
            <ExternalLink className="size-3.5" />
            Open original file ({document.original_filename})
          </a>
        )}

        {error ? (
          <p className="text-sm text-destructive">{error}</p>
        ) : !shown ? (
          <div className="flex items-center gap-2 py-6 text-sm text-adm-muted">
            <Loader2 className="size-4 animate-spin" /> Loading text…
          </div>
        ) : shown.chunks.length === 0 ? (
          <p className="text-sm text-adm-muted">No text was indexed for this document.</p>
        ) : (
          <ol className="space-y-3">
            {shown.chunks.map((chunk) => (
              <li
                key={chunk.index}
                className="rounded-lg border border-adm-line bg-adm-fill/50 p-3"
              >
                <p className="mb-1.5 text-[11px] font-medium uppercase tracking-wide text-adm-muted">
                  Chunk {chunk.index + 1}
                  {chunk.page !== null ? ` · page ${chunk.page}` : ""}
                </p>
                <p className="whitespace-pre-wrap text-sm leading-relaxed text-adm-fg-2">
                  {chunk.content}
                </p>
              </li>
            ))}
          </ol>
        )}
      </DialogContent>
    </Dialog>
  );
}
