"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  Bot,
  FileText,
  Globe,
  Loader2,
  RefreshCw,
  Trash2,
  Upload,
} from "lucide-react";
import { toast } from "sonner";

import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { normalizeApiError } from "@/lib/admin-api-client";
import {
  deleteKnowledgeDocument,
  getKnowledgeStatus,
  listKnowledgeDocuments,
  syncWebsiteKnowledge,
  uploadKnowledgePdf,
} from "@/lib/api/knowledge";
import type { KnowledgeDocument, KnowledgeStatus } from "@/types/admin-models";

const CARD_CLASS = "border border-slate-200/90 bg-white shadow-xs ring-0";

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleString(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  });
}

export function KnowledgeBaseWorkspace() {
  const [status, setStatus] = useState<KnowledgeStatus | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<KnowledgeDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const load = useCallback(async () => {
    try {
      const [nextStatus, nextDocuments] = await Promise.all([
        getKnowledgeStatus(),
        listKnowledgeDocuments(),
      ]);
      setStatus(nextStatus);
      setDocuments(nextDocuments);
      setLoadError(null);
    } catch (error) {
      const info = normalizeApiError(error);
      setLoadError(
        info.status === 403
          ? "Only admins can manage the chatbot knowledge base."
          : info.message,
      );
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [load]);

  const pdfs = documents.filter((d) => d.source === "pdf");
  const pages = documents.filter((d) => d.source === "site");
  const maxBytes = status?.pdf_max_bytes ?? 10 * 1024 * 1024;

  function chooseFile(next: File | null) {
    if (next && next.size > maxBytes) {
      toast.error("File too large", {
        description: `PDFs must be ${formatBytes(maxBytes)} or smaller.`,
      });
      if (fileInputRef.current) fileInputRef.current.value = "";
      setFile(null);
      return;
    }
    setFile(next);
  }

  async function handleUpload(e: React.FormEvent) {
    e.preventDefault();
    if (!file || isUploading) return;
    setIsUploading(true);
    try {
      const doc = await uploadKnowledgePdf(file, title);
      toast.success("PDF added to the chatbot", {
        description: `${doc.title}: ${doc.page_count} pages, ${doc.chunk_count} chunks indexed.`,
      });
      setFile(null);
      setTitle("");
      if (fileInputRef.current) fileInputRef.current.value = "";
      await load();
    } catch (error) {
      const info = normalizeApiError(error);
      toast.error("Upload failed", {
        description: info.fieldErrors?.file?.[0] ?? info.message,
      });
    } finally {
      setIsUploading(false);
    }
  }

  async function handleSync() {
    if (isSyncing) return;
    setIsSyncing(true);
    try {
      const result = await syncWebsiteKnowledge();
      toast.success("Website content re-indexed", {
        description: `${result.total} pages indexed (${result.created} new, ${result.updated} updated, ${result.removed} removed).`,
      });
      await load();
    } catch (error) {
      toast.error("Sync failed", { description: normalizeApiError(error).message });
    } finally {
      setIsSyncing(false);
    }
  }

  async function confirmDelete() {
    if (!pendingDelete || isDeleting) return;
    setIsDeleting(true);
    try {
      await deleteKnowledgeDocument(pendingDelete.id);
      toast.success("PDF removed", {
        description: "The chatbot no longer uses this document.",
      });
      setPendingDelete(null);
      await load();
    } catch (error) {
      toast.error("Delete failed", { description: normalizeApiError(error).message });
    } finally {
      setIsDeleting(false);
    }
  }

  if (loadError) {
    return (
      <Card className={CARD_CLASS}>
        <CardContent className="flex flex-col items-start gap-3 pt-6 text-sm text-slate-600">
          <p>{loadError}</p>
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setIsLoading(true);
              setLoadError(null);
              void load();
            }}
          >
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <div className="space-y-6">
      <Card className={CARD_CLASS}>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <Bot className="size-4 text-teal-700" />
            <span>Ask AI chatbot</span>
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            The chatbot answers only from the published website content and the PDFs below.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-slate-500">Answer model</p>
            {isLoading && !status ? (
              <Loader2 className="mt-1 size-4 animate-spin text-slate-400" />
            ) : status?.llm_configured ? (
              <p className="mt-1 break-all font-mono text-xs text-slate-800">{status.model}</p>
            ) : (
              <Badge variant="destructive" className="mt-1">
                OPENROUTER_API_KEY not set
              </Badge>
            )}
          </div>
          <div>
            <p className="text-xs text-slate-500">Embedding model (local)</p>
            <p className="mt-1 break-all font-mono text-xs text-slate-800">
              {status?.embedding_model ?? "…"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Documents</p>
            <p className="mt-1 text-slate-800">
              {status ? `${status.documents.site} website, ${status.documents.pdf} PDF` : "…"}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Indexed chunks</p>
            <p className="mt-1 text-slate-800">{status?.chunks ?? "…"}</p>
          </div>
        </CardContent>
      </Card>

      <Card className={CARD_CLASS}>
        <CardHeader className="border-b border-slate-100 pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
            <FileText className="size-4 text-teal-700" />
            <span>Company PDFs</span>
          </CardTitle>
          <CardDescription className="text-xs text-slate-500">
            Upload PDFs with selectable text (up to {formatBytes(maxBytes)}). Scanned
            image-only PDFs can&apos;t be read. Anything in these files can be quoted to
            website visitors, so don&apos;t upload private information.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <form
            onSubmit={(e) => void handleUpload(e)}
            className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="kb-file" className="text-xs font-medium">
                PDF file
              </Label>
              <Input
                id="kb-file"
                ref={fileInputRef}
                type="file"
                accept="application/pdf,.pdf"
                disabled={isUploading}
                onChange={(e) => chooseFile(e.target.files?.[0] ?? null)}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="kb-title" className="text-xs font-medium">
                Title (optional)
              </Label>
              <Input
                id="kb-title"
                value={title}
                maxLength={255}
                disabled={isUploading}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g. Company profile 2026"
              />
            </div>
            <Button type="submit" disabled={!file || isUploading}>
              {isUploading ? (
                <Loader2 className="size-4 animate-spin" />
              ) : (
                <Upload className="size-4" />
              )}
              {isUploading ? "Indexing…" : "Upload"}
            </Button>
          </form>

          {pdfs.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isLoading ? "Loading…" : "No PDFs uploaded yet."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {pdfs.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-900">
                      {doc.file_url ? (
                        <a
                          href={doc.file_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {doc.title}
                        </a>
                      ) : (
                        doc.title
                      )}
                    </p>
                    <p className="text-xs text-slate-500">
                      {doc.original_filename} · {formatBytes(doc.file_size)} ·{" "}
                      {doc.page_count} pages · {doc.chunk_count} chunks · added{" "}
                      {formatDate(doc.created_at)}
                      {doc.uploaded_by ? ` by ${doc.uploaded_by}` : ""}
                    </p>
                  </div>
                  <Button
                    variant="destructive"
                    size="icon-sm"
                    title={`Remove ${doc.title}`}
                    aria-label={`Remove ${doc.title}`}
                    onClick={() => setPendingDelete(doc)}
                  >
                    <Trash2 className="size-3.5" />
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className={CARD_CLASS}>
        <CardHeader className="border-b border-slate-100 pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-slate-900">
                <Globe className="size-4 text-teal-700" />
                <span>Website content</span>
              </CardTitle>
              <CardDescription className="text-xs text-slate-500">
                Published sections, services, public projects and public team profiles.
                Changes are picked up automatically within a minute of the next chat
                message; use Sync now to update immediately.
              </CardDescription>
            </div>
            <Button variant="outline" size="sm" disabled={isSyncing} onClick={() => void handleSync()}>
              {isSyncing ? (
                <Loader2 className="size-3.5 animate-spin" />
              ) : (
                <RefreshCw className="size-3.5" />
              )}
              Sync now
            </Button>
          </div>
        </CardHeader>
        <CardContent className="pt-5">
          {pages.length === 0 ? (
            <p className="text-sm text-slate-500">
              {isLoading
                ? "Loading…"
                : "Nothing indexed yet. Publish website content, then press Sync now."}
            </p>
          ) : (
            <ul className="divide-y divide-slate-100 rounded-lg border border-slate-200">
              {pages.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <p className="min-w-0 truncate text-sm text-slate-800">{doc.title}</p>
                  <div className="flex shrink-0 items-center gap-2 text-xs text-slate-500">
                    <code className="font-mono text-[11px]">{doc.url}</code>
                    <span>· {doc.chunk_count} chunks</span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent className="bg-white">
          <AlertDialogHeader>
            <AlertDialogTitle>Remove this PDF?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.title}&rdquo; and its indexed chunks will be deleted. The
              chatbot will stop using it right away.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
            <AlertDialogAction
              disabled={isDeleting}
              onClick={(e) => {
                e.preventDefault();
                void confirmDelete();
              }}
            >
              {isDeleting ? "Removing…" : "Remove"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
