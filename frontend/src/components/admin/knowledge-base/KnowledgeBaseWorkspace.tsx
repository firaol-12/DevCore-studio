"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  Bot,
  Eye,
  FileText,
  Globe,
  Loader2,
  RefreshCw,
  Replace,
  Search,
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
  replaceKnowledgeDocument,
  syncWebsiteKnowledge,
  uploadKnowledgeDocument,
} from "@/lib/api/knowledge";
import type { KnowledgeDocument, KnowledgeStatus } from "@/types/admin-models";

import { DocumentViewerDialog } from "./DocumentViewerDialog";

const CARD_CLASS = "rounded-2xl border border-adm-line bg-adm-card ring-0";
const DEFAULT_EXTENSIONS = ["pdf", "docx", "txt", "md"];
const DEFAULT_MAX_BYTES = 10 * 1024 * 1024;
/** Uploaded files not updated for this long get a "Review" badge. */
const STALE_AFTER_DAYS = 180;
const DAY_MS = 24 * 60 * 60 * 1000;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDate(value: string): string {
  return new Date(value).toLocaleDateString(undefined, { dateStyle: "medium" });
}

function fileType(doc: KnowledgeDocument): string {
  const ext = doc.original_filename.split(".").pop()?.toUpperCase();
  return ext && ext !== doc.original_filename.toUpperCase() ? ext : "FILE";
}

function fileError(file: File, extensions: string[], maxBytes: number): string | null {
  const ext = file.name.split(".").pop()?.toLowerCase() ?? "";
  if (!extensions.includes(ext)) {
    return `Use one of: ${extensions.map((e) => `.${e}`).join(", ")}.`;
  }
  if (file.size > maxBytes) return `Files must be ${formatBytes(maxBytes)} or smaller.`;
  return null;
}

export function KnowledgeBaseWorkspace() {
  const [status, setStatus] = useState<KnowledgeStatus | null>(null);
  const [documents, setDocuments] = useState<KnowledgeDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  // Captured once on mount; Date.now() must not run during render.
  const [now] = useState(() => Date.now());

  const [file, setFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [query, setQuery] = useState("");
  const [viewing, setViewing] = useState<KnowledgeDocument | null>(null);
  const [pendingDelete, setPendingDelete] = useState<KnowledgeDocument | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [replacingId, setReplacingId] = useState<number | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);
  const replaceTargetRef = useRef<KnowledgeDocument | null>(null);

  const extensions = status?.upload_extensions ?? DEFAULT_EXTENSIONS;
  const maxBytes = status?.upload_max_bytes ?? DEFAULT_MAX_BYTES;
  const accept = extensions.map((e) => `.${e}`).join(",");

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
          ? "Only admins can manage the chatbot documents."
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

  const uploads = useMemo(() => {
    const term = query.trim().toLowerCase();
    return documents
      .filter((d) => d.source === "pdf")
      .filter(
        (d) =>
          !term ||
          d.title.toLowerCase().includes(term) ||
          d.original_filename.toLowerCase().includes(term),
      );
  }, [documents, query]);
  const pages = documents.filter((d) => d.source === "site");
  const uploadCount = documents.filter((d) => d.source === "pdf").length;

  function chooseFile(next: File | null) {
    const problem = next ? fileError(next, extensions, maxBytes) : null;
    if (problem) {
      toast.error("Can't use this file", { description: problem });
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
      const doc = await uploadKnowledgeDocument(file, title);
      toast.success("Document added to the chatbot", {
        description: `${doc.title}: ${doc.chunk_count} chunks indexed.`,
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

  function startReplace(doc: KnowledgeDocument) {
    replaceTargetRef.current = doc;
    if (replaceInputRef.current) {
      replaceInputRef.current.value = "";
      replaceInputRef.current.click();
    }
  }

  async function handleReplaceFile(next: File | null) {
    const target = replaceTargetRef.current;
    if (!next || !target) return;
    const problem = fileError(next, extensions, maxBytes);
    if (problem) {
      toast.error("Can't use this file", { description: problem });
      return;
    }
    setReplacingId(target.id);
    try {
      const doc = await replaceKnowledgeDocument(target.id, next);
      toast.success("Document updated", {
        description: `${doc.title} now uses ${next.name} (${doc.chunk_count} chunks).`,
      });
      await load();
    } catch (error) {
      const info = normalizeApiError(error);
      toast.error("Replace failed", {
        description: info.fieldErrors?.file?.[0] ?? info.message,
      });
    } finally {
      setReplacingId(null);
      replaceTargetRef.current = null;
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
      toast.success("Document deleted", {
        description: "The chatbot no longer uses it.",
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
        <CardContent className="flex flex-col items-start gap-3 pt-6 text-sm text-adm-fg-2">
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
        <CardHeader className="border-b border-adm-line pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
            <Bot className="size-4 text-adm-accent" />
            <span>Ask AI chatbot</span>
          </CardTitle>
          <CardDescription className="text-xs text-adm-muted">
            The chatbot answers only from the documents below and the published
            website content.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-4 pt-5 text-sm sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <p className="text-xs text-adm-muted">Answer model (free)</p>
            {isLoading && !status ? (
              <Loader2 className="mt-1 size-4 animate-spin text-adm-muted" />
            ) : status?.llm_configured ? (
              <p className="mt-1 break-all font-mono text-xs text-adm-fg">{status.model}</p>
            ) : (
              <Badge variant="destructive" className="mt-1">
                OPENROUTER_API_KEY not set
              </Badge>
            )}
          </div>
          <div>
            <p className="text-xs text-adm-muted">Embedding model (local)</p>
            <p className="mt-1 break-all font-mono text-xs text-adm-fg">
              {status?.embedding_model ?? "…"}
            </p>
          </div>
          <div>
            <p className="text-xs text-adm-muted">Sources</p>
            <p className="mt-1 text-adm-fg">
              {status
                ? `${status.documents.pdf} documents, ${status.documents.site} website pages`
                : "…"}
            </p>
          </div>
          <div>
            <p className="text-xs text-adm-muted">Indexed chunks</p>
            <p className="mt-1 text-adm-fg">{status?.chunks ?? "…"}</p>
          </div>
        </CardContent>
      </Card>

      <Card className={CARD_CLASS}>
        <CardHeader className="border-b border-adm-line pb-4">
          <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
            <FileText className="size-4 text-adm-accent" />
            <span>Documents</span>
          </CardTitle>
          <CardDescription className="text-xs text-adm-muted">
            Upload {extensions.map((e) => `.${e}`).join(", ")} files up to{" "}
            {formatBytes(maxBytes)}. PDFs need selectable text (scanned images can&apos;t be
            read). Anything in these files can be quoted to website visitors, so don&apos;t
            upload private information. Replace or delete documents when they go out of
            date.
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-5 pt-5">
          <form
            onSubmit={(e) => void handleUpload(e)}
            className="grid gap-4 md:grid-cols-[1fr_1fr_auto] md:items-end"
          >
            <div className="space-y-1.5">
              <Label htmlFor="kb-file" className="text-xs font-medium">
                File
              </Label>
              <Input
                id="kb-file"
                ref={fileInputRef}
                type="file"
                accept={accept}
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

          {uploadCount > 0 && (
            <div className="relative max-w-sm">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-adm-muted" />
              <Input
                aria-label="Search documents"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search documents"
                className="pl-8"
              />
            </div>
          )}

          {/* Shared hidden picker for "Replace". */}
          <input
            ref={replaceInputRef}
            type="file"
            accept={accept}
            className="hidden"
            aria-hidden="true"
            tabIndex={-1}
            onChange={(e) => void handleReplaceFile(e.target.files?.[0] ?? null)}
          />

          {uploads.length === 0 ? (
            <p className="text-sm text-adm-muted">
              {isLoading
                ? "Loading…"
                : uploadCount === 0
                  ? "No documents uploaded yet."
                  : "No documents match your search."}
            </p>
          ) : (
            <ul className="divide-y divide-adm-line rounded-lg border border-adm-line">
              {uploads.map((doc) => {
                const ageDays = Math.floor((now - new Date(doc.updated_at).getTime()) / DAY_MS);
                const stale = ageDays >= STALE_AFTER_DAYS;
                const busy = replacingId === doc.id;
                return (
                  <li
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 px-4 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <Badge variant="outline" className="font-mono text-[10px]">
                          {fileType(doc)}
                        </Badge>
                        <p className="truncate text-sm font-medium text-adm-fg">{doc.title}</p>
                        {stale && (
                          <Badge
                            variant="secondary"
                            title={`Last updated ${ageDays} days ago`}
                          >
                            Review: {Math.floor(ageDays / 30)} months old
                          </Badge>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-adm-muted">
                        {doc.original_filename} · {formatBytes(doc.file_size)} ·{" "}
                        {fileType(doc) === "PDF" ? `${doc.page_count} pages · ` : ""}
                        {doc.chunk_count} chunks · updated {formatDate(doc.updated_at)}
                        {doc.uploaded_by ? ` by ${doc.uploaded_by}` : ""}
                      </p>
                    </div>
                    <div className="flex shrink-0 items-center gap-1.5">
                      <Button variant="outline" size="sm" onClick={() => setViewing(doc)}>
                        <Eye className="size-3.5" /> View
                      </Button>
                      <Button
                        variant="outline"
                        size="sm"
                        disabled={busy}
                        title="Upload a newer version of this document"
                        onClick={() => startReplace(doc)}
                      >
                        {busy ? (
                          <Loader2 className="size-3.5 animate-spin" />
                        ) : (
                          <Replace className="size-3.5" />
                        )}
                        {busy ? "Replacing…" : "Replace"}
                      </Button>
                      <Button
                        variant="destructive"
                        size="sm"
                        disabled={busy}
                        aria-label={`Delete ${doc.title}`}
                        onClick={() => setPendingDelete(doc)}
                      >
                        <Trash2 className="size-3.5" /> Delete
                      </Button>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card className={CARD_CLASS}>
        <CardHeader className="border-b border-adm-line pb-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1">
              <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
                <Globe className="size-4 text-adm-accent" />
                <span>Website content</span>
              </CardTitle>
              <CardDescription className="text-xs text-adm-muted">
                Published sections, services, public projects and public team profiles
                are added automatically within a minute of the next chat message. To
                remove one, unpublish it on the website. Use Sync now to update
                immediately.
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
            <p className="text-sm text-adm-muted">
              {isLoading
                ? "Loading…"
                : "Nothing indexed yet. Publish website content, then press Sync now."}
            </p>
          ) : (
            <ul className="divide-y divide-adm-line rounded-lg border border-adm-line">
              {pages.map((doc) => (
                <li key={doc.id} className="flex items-center justify-between gap-3 px-4 py-2.5">
                  <div className="min-w-0">
                    <p className="truncate text-sm text-adm-fg">{doc.title}</p>
                    <p className="text-xs text-adm-muted">
                      <code className="font-mono text-[11px]">{doc.url}</code> ·{" "}
                      {doc.chunk_count} chunks
                    </p>
                  </div>
                  <Button variant="ghost" size="sm" onClick={() => setViewing(doc)}>
                    <Eye className="size-3.5" /> View
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <DocumentViewerDialog
        document={viewing}
        onOpenChange={(open) => {
          if (!open) setViewing(null);
        }}
      />

      <AlertDialog
        open={pendingDelete !== null}
        onOpenChange={(open) => {
          if (!open && !isDeleting) setPendingDelete(null);
        }}
      >
        <AlertDialogContent className="bg-adm-card">
          <AlertDialogHeader>
            <AlertDialogTitle>Delete this document?</AlertDialogTitle>
            <AlertDialogDescription>
              &ldquo;{pendingDelete?.title}&rdquo;, its file and its indexed text will be
              deleted. The chatbot stops using it right away. This can&apos;t be undone.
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
              {isDeleting ? "Deleting…" : "Delete"}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}
