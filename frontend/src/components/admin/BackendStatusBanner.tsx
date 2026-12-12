"use client";

import { AlertTriangle, FlaskConical, RefreshCw, ServerOff } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

interface BackendStatusBannerProps {
  isLoading: boolean;
  isPreviewMode: boolean;
  isBackendUnavailable: boolean;
  endpointsLabel: string;
  previewNote?: string;
  onRetry: () => void;
  onEnablePreview: () => void;
  onExitPreview: () => void;
}

export function BackendStatusBanner({
  isLoading,
  isPreviewMode,
  isBackendUnavailable,
  endpointsLabel,
  previewNote = "Changes in preview mode stay in local memory only until the backend API is running.",
  onRetry,
  onEnablePreview,
  onExitPreview,
}: BackendStatusBannerProps) {
  if (isPreviewMode) {
    return (
      <div
        role="status"
        className="flex flex-col justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/80 px-4 py-3 text-amber-950 sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-2.5 sm:items-center">
          <FlaskConical className="mt-0.5 size-4 shrink-0 text-amber-700 sm:mt-0" />
          <div className="text-xs">
            <div className="flex flex-wrap items-center gap-2">
              <Badge
                variant="outline"
                className="border-amber-300 bg-amber-100 text-[10px] font-semibold text-amber-900"
              >
                Temporary Mock Preview
              </Badge>
              <span className="font-medium">
                Showing temporary SRS sample data because the Django backend is
                not connected.
              </span>
            </div>
            <p className="mt-0.5 text-amber-800">{previewNote}</p>
          </div>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={onExitPreview}
          className="shrink-0 gap-1.5 border-amber-300 bg-white text-xs text-amber-950 hover:bg-amber-100"
        >
          <RefreshCw className="size-3.5" />
          <span>Reconnect Backend</span>
        </Button>
      </div>
    );
  }

  if (!isLoading && isBackendUnavailable) {
    return (
      <div
        role="alert"
        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3.5 shadow-xs sm:flex-row sm:items-center"
      >
        <div className="flex items-start gap-3">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
            <ServerOff className="size-4" />
          </div>
          <div className="space-y-0.5 text-xs">
            <p className="flex items-center gap-1.5 font-semibold text-slate-900">
              <AlertTriangle className="size-3.5 text-amber-600" />
              Backend API Not Reachable
            </p>
            <p className="text-slate-600">
              Live requests to{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                {endpointsLabel}
              </code>{" "}
              did not reach a Django server. Set{" "}
              <code className="rounded bg-slate-100 px-1 py-0.5 font-mono text-[11px]">
                NEXT_PUBLIC_API_BASE_URL
              </code>{" "}
              when ready, or load temporary preview data to inspect the UI.
            </p>
          </div>
        </div>

        <div className="flex shrink-0 flex-wrap items-center gap-2">
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRetry}
            className="gap-1.5 text-xs"
          >
            <RefreshCw className="size-3.5" />
            <span>Retry</span>
          </Button>
          <Button
            type="button"
            size="sm"
            onClick={onEnablePreview}
            className="gap-1.5 bg-teal-700 text-xs text-white hover:bg-teal-800"
          >
            <FlaskConical className="size-3.5" />
            <span>Preview Sample Data</span>
          </Button>
        </div>
      </div>
    );
  }

  return null;
}
