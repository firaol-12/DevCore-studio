"use client";

import { Eye, RefreshCw } from "lucide-react";

import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import type { ContentPreviewResponse } from "@/types/admin-models";

interface ContentPreviewPanelProps {
  preview: ContentPreviewResponse | null;
  onRefresh: () => void;
}

export function ContentPreviewPanel({
  preview,
  onRefresh,
}: ContentPreviewPanelProps) {
  if (!preview) {
    return (
      <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
        <CardContent className="py-10 text-center text-xs text-adm-muted">
          Draft preview is unavailable. Connect to the backend and refresh.
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="rounded-2xl border border-adm-line bg-adm-card ring-0">
      <CardHeader className="border-b border-adm-line pb-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-base font-semibold text-adm-fg">
              <Eye className="size-4 text-adm-accent" />
              <span>Landing Page Draft Preview</span>
            </CardTitle>
            <CardDescription className="text-xs text-adm-muted">
              Live uncached view of your current drafts from{" "}
              <code className="font-mono text-[11px]">
                /api/admin/content/preview/
              </code>
            </CardDescription>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={onRefresh}
            className="rounded-full border-adm-line-strong text-adm-fg hover:bg-adm-fill"
          >
            <RefreshCw className="mr-1.5 size-3.5" />
            Refresh Preview
          </Button>
        </div>
      </CardHeader>

      <CardContent className="space-y-6 pt-5">
        {/* Hero — intentionally dark surface to simulate the live public site */}
        <section className="rounded-xl border border-adm-line bg-slate-900 p-6 text-white">
          <div className="mb-3 flex items-center justify-between">
            <span className="font-mono text-[11px] uppercase tracking-wider text-cobalt/80">
              Hero
            </span>
            {preview.meta.hero ? (
              <Badge variant="secondary" className="text-[11px]">
                {preview.meta.hero.state} ·{" "}
                {preview.meta.hero.publishable ? "publishable" : "incomplete"}
              </Badge>
            ) : null}
          </div>
          <h2 className="text-xl font-bold">
            {preview.hero?.headline || "No headline drafted yet"}
          </h2>
          {preview.hero?.subheadline ? (
            <p className="mt-2 text-sm text-slate-300">
              {preview.hero.subheadline}
            </p>
          ) : null}
          {preview.hero?.cta_label ? (
            <div className="mt-4 inline-flex rounded-full bg-cobalt px-3 py-1.5 text-xs font-medium text-white">
              {preview.hero.cta_label}
            </div>
          ) : null}
        </section>

        {/* About */}
        <section className="rounded-xl border border-adm-line p-5">
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-sm font-semibold text-adm-fg">About</h3>
            {preview.meta.about ? (
              <Badge variant="outline" className="text-[11px]">
                {preview.meta.about.state}
              </Badge>
            ) : null}
          </div>
          <p className="text-xs text-adm-fg-2">
            {preview.about?.intro || "No intro drafted yet."}
          </p>
          {preview.about?.values?.length ? (
            <div className="mt-3 grid gap-2 sm:grid-cols-3">
              {preview.about.values.map((val, idx) => (
                <div
                  key={idx}
                  className="rounded-lg border border-adm-line bg-adm-fill p-3"
                >
                  <p className="text-xs font-semibold text-adm-fg">
                    {val.title}
                  </p>
                  <p className="mt-1 text-[11px] text-adm-muted">
                    {val.description}
                  </p>
                </div>
              ))}
            </div>
          ) : null}
        </section>

        {/* Services */}
        <section className="rounded-xl border border-adm-line p-5">
          <h3 className="mb-3 text-sm font-semibold text-adm-fg">
            Services ({preview.services.length})
          </h3>
          {preview.services.length === 0 ? (
            <p className="text-xs text-adm-muted">No services drafted.</p>
          ) : (
            <div className="grid gap-3 sm:grid-cols-2">
              {preview.services.map((svc) => (
                <div
                  key={String(svc.id)}
                  className="rounded-lg border border-adm-line p-3"
                >
                  <p className="text-xs font-semibold text-adm-fg">
                    {svc.title}
                  </p>
                  <p className="mt-1 text-[11px] text-adm-fg-2">
                    {svc.description}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Team & Site Settings */}
        <div className="grid gap-4 sm:grid-cols-2">
          <section className="rounded-xl border border-adm-line p-5">
            <h3 className="text-sm font-semibold text-adm-fg">
              {preview.team_section?.heading || "Team Section"}
            </h3>
            <p className="mt-1 text-xs text-adm-fg-2">
              {preview.team_section?.intro || "No intro drafted."}
            </p>
            <p className="mt-2 text-[11px] text-adm-muted">
              Team preview items: {preview.team_preview.length} · Featured
              projects: {preview.featured_projects.length}
            </p>
          </section>

          <section className="rounded-xl border border-adm-line p-5">
            <h3 className="text-sm font-semibold text-adm-fg">
              {preview.site_settings?.team_name || "Site Settings"}
            </h3>
            <p className="mt-1 text-xs text-adm-fg-2">
              {preview.site_settings?.contact_email || "No contact email"}{" "}
              {preview.site_settings?.phone
                ? `· ${preview.site_settings.phone}`
                : ""}
            </p>
            <p className="mt-2 text-[11px] text-adm-muted">
              {preview.site_settings?.footer_text || "No footer text"}
            </p>
          </section>
        </div>
      </CardContent>
    </Card>
  );
}
