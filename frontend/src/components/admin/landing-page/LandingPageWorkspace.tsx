"use client";

import { AlertCircle, RefreshCw } from "lucide-react";

import { LandingPageProjectsManager } from "@/components/admin/projects/LandingPageProjectsManager";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAdminSession } from "@/hooks/useAdminSession";
import { useContentCMS } from "@/hooks/useContentCMS";
import { AboutEditorCard } from "./AboutEditorCard";
import { ContentPreviewPanel } from "./ContentPreviewPanel";
import { HeroEditorCard } from "./HeroEditorCard";
import { ServicesManagerCard } from "./ServicesManagerCard";
import { SiteSettingsEditorCard } from "./SiteSettingsEditorCard";
import { TeamSectionEditorCard } from "./TeamSectionEditorCard";

export function LandingPageWorkspace() {
  const { user } = useAdminSession();
  const isAdmin = user?.role === "admin";

  const {
    siteSettings,
    hero,
    about,
    teamSection,
    services,
    preview,
    isLoading,
    error,
    savingKey,
    reload,
    refreshPreview,
    saveSection,
    publishSection,
    uploadLogo,
    removeLogo,
    addService,
    saveService,
    removeService,
    publishService,
    unpublishService,
    publishAllServices,
    reorderServices,
  } = useContentCMS();

  return (
    <Tabs defaultValue="projects" className="space-y-5">
      <TabsList className="inline-flex h-auto flex-wrap gap-1 rounded-full border border-adm-line bg-adm-fill p-1">
        <TabsTrigger value="projects" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Projects</TabsTrigger>
        <TabsTrigger value="site-settings" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Site Settings</TabsTrigger>
        <TabsTrigger value="hero" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Hero</TabsTrigger>
        <TabsTrigger value="about" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">About</TabsTrigger>
        <TabsTrigger value="team-section" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Team Section</TabsTrigger>
        <TabsTrigger value="services" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Services</TabsTrigger>
        <TabsTrigger value="preview" className="rounded-full px-3.5 py-1.5 text-sm text-adm-fg-2 hover:text-adm-fg data-[active]:bg-cobalt data-[active]:text-white data-[active]:shadow-none">Draft Preview</TabsTrigger>
      </TabsList>

      <TabsContent value="projects">
        <LandingPageProjectsManager isAdmin={isAdmin} />
      </TabsContent>

      <TabsContent value="site-settings">
        {isLoading ? (
          <Skeleton className="h-96 w-full rounded-xl" />
        ) : error && !siteSettings ? (
          <ContentErrorCard message={error.message} onRetry={reload} />
        ) : (
          <SiteSettingsEditorCard
            key={`ss-${siteSettings?.revision ?? 0}`}
            envelope={siteSettings}
            publishable={preview?.meta.site_settings?.publishable}
            isAdmin={isAdmin}
            savingKey={savingKey}
            onSave={(payload, rev) =>
              saveSection("site-settings", payload, rev)
            }
            onPublish={(rev) => publishSection("site-settings", rev)}
            onUploadLogo={uploadLogo}
            onRemoveLogo={removeLogo}
          />
        )}
      </TabsContent>

      <TabsContent value="hero">
        {isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : (
          <HeroEditorCard
            key={`hero-${hero?.revision ?? 0}`}
            envelope={hero}
            publishable={preview?.meta.hero?.publishable}
            isAdmin={isAdmin}
            savingKey={savingKey}
            onSave={(payload, rev) => saveSection("hero", payload, rev)}
            onPublish={(rev) => publishSection("hero", rev)}
          />
        )}
      </TabsContent>

      <TabsContent value="about">
        {isLoading ? (
          <Skeleton className="h-96 w-full rounded-xl" />
        ) : (
          <AboutEditorCard
            key={`about-${about?.revision ?? 0}`}
            envelope={about}
            publishable={preview?.meta.about?.publishable}
            isAdmin={isAdmin}
            savingKey={savingKey}
            onSave={(payload, rev) => saveSection("about", payload, rev)}
            onPublish={(rev) => publishSection("about", rev)}
          />
        )}
      </TabsContent>

      <TabsContent value="team-section">
        {isLoading ? (
          <Skeleton className="h-72 w-full rounded-xl" />
        ) : (
          <TeamSectionEditorCard
            key={`ts-${teamSection?.revision ?? 0}`}
            envelope={teamSection}
            publishable={preview?.meta.team_section?.publishable}
            isAdmin={isAdmin}
            savingKey={savingKey}
            onSave={(payload, rev) => saveSection("team-section", payload, rev)}
            onPublish={(rev) => publishSection("team-section", rev)}
          />
        )}
      </TabsContent>

      <TabsContent value="services">
        {isLoading ? (
          <Skeleton className="h-80 w-full rounded-xl" />
        ) : (
          <ServicesManagerCard
            services={services}
            serviceMeta={preview?.meta.services}
            isAdmin={isAdmin}
            savingKey={savingKey}
            onAdd={addService}
            onSave={saveService}
            onDelete={removeService}
            onPublish={publishService}
            onUnpublish={unpublishService}
            onPublishAll={publishAllServices}
            onReorder={reorderServices}
          />
        )}
      </TabsContent>

      <TabsContent value="preview">
        <ContentPreviewPanel
          preview={preview}
          onRefresh={() => void refreshPreview()}
        />
      </TabsContent>
    </Tabs>
  );
}

function ContentErrorCard({
  message,
  onRetry,
}: {
  message: string;
  onRetry: () => void;
}) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-red-200 bg-red-50/70 p-4 text-xs text-red-800">
      <div className="flex items-center gap-2">
        <AlertCircle className="size-4 shrink-0" />
        <span>{message}</span>
      </div>
      <Button type="button" variant="outline" size="sm" onClick={onRetry}>
        <RefreshCw className="mr-1.5 size-3.5" />
        Retry
      </Button>
    </div>
  );
}
