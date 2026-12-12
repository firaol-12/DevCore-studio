"use client";

import { useCallback, useEffect, useState } from "react";
import { toast } from "sonner";

import { normalizeApiError, type ApiErrorInfo } from "@/lib/admin-api-client";
import {
  createAdminService,
  deleteAdminService,
  deleteSiteLogo,
  getAdminServices,
  getContentPreview,
  getContentSection,
  publishAdminService,
  publishAllAdminServices,
  publishContentSection,
  reorderAdminServices,
  unpublishAdminService,
  updateAdminService,
  updateContentSection,
  uploadSiteLogo,
  type SectionContentMap,
} from "@/lib/api/content";
import type {
  AboutContent,
  ContentEnvelope,
  ContentPreviewResponse,
  ContentSectionKey,
  EntityId,
  HeroContent,
  ServiceContent,
  ServiceEnvelope,
  SiteSettingsContent,
  TeamSectionContent,
} from "@/types/admin-models";

export function useContentCMS() {
  const [siteSettings, setSiteSettings] =
    useState<ContentEnvelope<SiteSettingsContent> | null>(null);
  const [hero, setHero] = useState<ContentEnvelope<HeroContent> | null>(null);
  const [about, setAbout] = useState<ContentEnvelope<AboutContent> | null>(
    null
  );
  const [teamSection, setTeamSection] =
    useState<ContentEnvelope<TeamSectionContent> | null>(null);
  const [services, setServices] = useState<ServiceEnvelope[]>([]);
  const [preview, setPreview] = useState<ContentPreviewResponse | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<ApiErrorInfo | null>(null);
  const [savingKey, setSavingKey] = useState<string | null>(null);

  const loadAll = useCallback(async () => {
    setIsLoading(true);
    setError(null);

    const [
      settingsRes,
      heroRes,
      aboutRes,
      teamRes,
      servicesRes,
      previewRes,
    ] = await Promise.allSettled([
      getContentSection("site-settings"),
      getContentSection("hero"),
      getContentSection("about"),
      getContentSection("team-section"),
      getAdminServices(),
      getContentPreview(),
    ]);

    if (settingsRes.status === "fulfilled") {
      setSiteSettings(settingsRes.value);
    } else {
      setError(normalizeApiError(settingsRes.reason));
    }

    if (heroRes.status === "fulfilled") setHero(heroRes.value);
    if (aboutRes.status === "fulfilled") setAbout(aboutRes.value);
    if (teamRes.status === "fulfilled") setTeamSection(teamRes.value);
    if (servicesRes.status === "fulfilled") setServices(servicesRes.value);
    if (previewRes.status === "fulfilled") setPreview(previewRes.value);

    setIsLoading(false);
  }, []);

  useEffect(() => {
    const timer = window.setTimeout(() => {
      void loadAll();
    }, 0);
    return () => window.clearTimeout(timer);
  }, [loadAll]);

  const refreshPreview = useCallback(async () => {
    try {
      const nextPreview = await getContentPreview();
      setPreview(nextPreview);
    } catch {
      // Preview refresh is best-effort after mutations
    }
  }, []);

  const setSectionEnvelope = useCallback(
    <K extends ContentSectionKey>(
      section: K,
      envelope: ContentEnvelope<SectionContentMap[K]>
    ) => {
      if (section === "site-settings") {
        setSiteSettings(envelope as ContentEnvelope<SiteSettingsContent>);
      } else if (section === "hero") {
        setHero(envelope as ContentEnvelope<HeroContent>);
      } else if (section === "about") {
        setAbout(envelope as ContentEnvelope<AboutContent>);
      } else {
        setTeamSection(envelope as ContentEnvelope<TeamSectionContent>);
      }
    },
    []
  );

  const handleMutationError = useCallback(
    (err: unknown, fallbackTitle: string) => {
      const info = normalizeApiError(err);
      if (info.status === 409) {
        toast.error("Revision conflict", {
          description:
            "Someone else saved a newer revision. Reloading latest drafts.",
        });
        void loadAll();
      } else {
        toast.error(fallbackTitle, { description: info.message });
      }
      return info;
    },
    [loadAll]
  );

  const saveSection = useCallback(
    async <K extends ContentSectionKey>(
      section: K,
      payload: Partial<SectionContentMap[K]>,
      expectedRevision?: number
    ) => {
      setSavingKey(`save:${section}`);
      try {
        const updated = await updateContentSection(section, {
          ...payload,
          expected_revision: expectedRevision,
        });
        setSectionEnvelope(section, updated);
        toast.success("Draft saved", {
          description: `Revision ${updated.revision} (${updated.state}).`,
        });
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not save draft");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview, setSectionEnvelope]
  );

  const publishSection = useCallback(
    async <K extends ContentSectionKey>(section: K, revision?: number) => {
      setSavingKey(`publish:${section}`);
      try {
        const updated = await publishContentSection(section, revision);
        setSectionEnvelope(section, updated);
        toast.success("Section published to live site");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not publish section");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview, setSectionEnvelope]
  );

  const uploadLogo = useCallback(
    async (file: File) => {
      setSavingKey("logo");
      try {
        const updated = await uploadSiteLogo(file);
        setSiteSettings(updated);
        toast.success("Draft logo uploaded");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not upload logo");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const removeLogo = useCallback(async () => {
    setSavingKey("logo");
    try {
      const updated = await deleteSiteLogo();
      setSiteSettings(updated);
      toast.success("Draft logo cleared");
      void refreshPreview();
      return updated;
    } catch (err) {
      handleMutationError(err, "Could not clear logo");
      throw err;
    } finally {
      setSavingKey(null);
    }
  }, [handleMutationError, refreshPreview]);

  const addService = useCallback(
    async (payload: Partial<ServiceContent>) => {
      setSavingKey("service:create");
      try {
        const created = await createAdminService(payload);
        setServices((prev) => [...prev, created]);
        toast.success("Service draft created");
        void refreshPreview();
        return created;
      } catch (err) {
        handleMutationError(err, "Could not create service");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const saveService = useCallback(
    async (
      id: EntityId,
      payload: Partial<ServiceContent>,
      expectedRevision?: number
    ) => {
      setSavingKey(`service:${id}`);
      try {
        const updated = await updateAdminService(id, {
          ...payload,
          expected_revision: expectedRevision,
        });
        setServices((prev) =>
          prev.map((s) => (String(s.id) === String(id) ? updated : s))
        );
        toast.success("Service draft saved");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not save service");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const removeService = useCallback(
    async (id: EntityId) => {
      setSavingKey(`service:${id}`);
      try {
        await deleteAdminService(id);
        setServices((prev) => prev.filter((s) => String(s.id) !== String(id)));
        toast.success("Service deleted");
        void refreshPreview();
      } catch (err) {
        handleMutationError(err, "Could not delete service");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const publishService = useCallback(
    async (id: EntityId, revision?: number) => {
      setSavingKey(`service:${id}`);
      try {
        const updated = await publishAdminService(id, revision);
        setServices((prev) =>
          prev.map((s) => (String(s.id) === String(id) ? updated : s))
        );
        toast.success("Service published");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not publish service");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const unpublishService = useCallback(
    async (id: EntityId) => {
      setSavingKey(`service:${id}`);
      try {
        const updated = await unpublishAdminService(id);
        setServices((prev) =>
          prev.map((s) => (String(s.id) === String(id) ? updated : s))
        );
        toast.success("Service unpublished (draft kept)");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not unpublish service");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  const publishAllServices = useCallback(async () => {
    setSavingKey("services:publish-all");
    try {
      const updated = await publishAllAdminServices();
      setServices(updated);
      toast.success("All changed services published");
      void refreshPreview();
      return updated;
    } catch (err) {
      const info = normalizeApiError(err);
      const servicesErrors = info.rawData?.services;
      if (servicesErrors && typeof servicesErrors === "object") {
        toast.error("Some services failed validation", {
          description: "Check required title and description on each service.",
        });
      } else {
        toast.error("Could not publish all services", {
          description: info.message,
        });
      }
      throw err;
    } finally {
      setSavingKey(null);
    }
  }, [refreshPreview]);

  const reorderServices = useCallback(
    async (ids: EntityId[]) => {
      setSavingKey("services:reorder");
      try {
        const updated = await reorderAdminServices(ids);
        setServices(updated);
        toast.success("Service order updated");
        void refreshPreview();
        return updated;
      } catch (err) {
        handleMutationError(err, "Could not reorder services");
        throw err;
      } finally {
        setSavingKey(null);
      }
    },
    [handleMutationError, refreshPreview]
  );

  return {
    siteSettings,
    hero,
    about,
    teamSection,
    services,
    preview,
    isLoading,
    error,
    savingKey,
    reload: loadAll,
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
  };
}
