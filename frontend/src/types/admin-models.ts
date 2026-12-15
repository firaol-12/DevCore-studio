export type EntityId = number | string;

export type ProjectStatus = "in_progress" | "completed" | "Completed" | "Ongoing";
export type ProjectType = "project" | "product";

export interface ProjectImage {
  id: EntityId;
  image: string;
  order: number;
}

export interface Project {
  id: EntityId;
  slug: string;
  title: string;
  type?: ProjectType;
  short_description: string;
  description?: string;
  status: ProjectStatus;
  demo_url?: string | null;
  repo_url?: string | null;
  technologies: string[];
  contributors?: EntityId[];
  images?: ProjectImage[];
  is_public?: boolean;
  is_featured: boolean;
  is_archived?: boolean;
  // Legacy optional fields retained for overview/preview compatibility
  thumbnail_url?: string | null;
  detailed_description?: string;
  category?: string;
  progress?: number;
  start_date?: string;
  completion_date?: string | null;
  github_url?: string | null;
  live_demo_url?: string | null;
  is_published?: boolean;
  team_members?: EntityId[];
}

export type SocialPlatform =
  | "github"
  | "linkedin"
  | "portfolio"
  | "twitter"
  | "other";

export interface SocialLink {
  platform: SocialPlatform;
  url: string;
}

export type ContentSectionKey =
  | "site-settings"
  | "hero"
  | "about"
  | "team-section";

export type ContentState = "unpublished" | "published" | "modified";

export interface ContentEnvelope<T> {
  draft: T;
  published: T | null;
  state: ContentState;
  revision: number;
  updated_at: string | null;
  updated_by: string | null;
  published_at: string | null;
  published_by: string | null;
}

export interface SiteSettingsContent {
  team_name: string;
  contact_email: string;
  phone: string;
  social_links: SocialLink[];
  footer_text: string;
  logo_url?: string | null;
}

export interface HeroContent {
  headline: string;
  subheadline: string;
  cta_label: string;
  cta_url: string;
}

export interface AboutValueItem {
  title: string;
  description: string;
}

export interface AboutContent {
  intro: string;
  mission: string;
  vision: string;
  values: AboutValueItem[];
}

export interface TeamSectionContent {
  heading: string;
  intro: string;
}

export interface ServiceContent {
  title: string;
  description: string;
  technologies: string[];
  order: number;
}

export interface ServiceEnvelope extends ContentEnvelope<ServiceContent> {
  id: EntityId;
}

export interface ContentPreviewMetaEntry {
  state: ContentState;
  revision: number;
  publishable: boolean;
}

export interface ContentPreviewResponse {
  preview: boolean;
  site_settings: SiteSettingsContent | null;
  hero: HeroContent | null;
  about: AboutContent | null;
  team_section: TeamSectionContent | null;
  services: Array<ServiceContent & { id: EntityId }>;
  featured_projects: Project[];
  team_preview: Array<{
    slug: string;
    full_name: string;
    title?: string;
    photo?: string | null;
  }>;
  meta: {
    site_settings?: ContentPreviewMetaEntry;
    hero?: ContentPreviewMetaEntry;
    about?: ContentPreviewMetaEntry;
    team_section?: ContentPreviewMetaEntry;
    services?: Record<string, ContentPreviewMetaEntry>;
  };
}

export interface TeamMember {
  id: EntityId;
  slug: string;
  full_name: string;
  email: string;
  title?: string;
  bio?: string;
  photo?: string | null;
  is_public?: boolean;
  skills: string[];
  social_links?: SocialLink[];
  // Legacy optional fields retained for preview compatibility
  avatar_url?: string | null;
  role: string;
  short_bio?: string;
  responsibilities?: string;
  tools?: string[];
  expertise?: string[];
  projects_worked_on?: EntityId[];
  achievements?: string[];
  github_url?: string | null;
  linkedin_url?: string | null;
  portfolio_url?: string | null;
  is_active: boolean;
}

export type CalendarEventType = "deadline" | "event" | "milestone";

export interface CalendarEvent {
  id: EntityId;
  title: string;
  description: string;
  event_type: CalendarEventType;
  event_date: string;
  project_id?: EntityId | null;
  created_by?: EntityId | string | null;
}

export interface CalendarEventPayload {
  title: string;
  description: string;
  event_type: CalendarEventType;
  event_date: string;
  project_id?: EntityId | null;
}

export interface WeeklyJournal {
  id: EntityId;
  user_id: EntityId;
  title: string;
  week_range: string;
  activities_completed: string;
  accomplishments: string;
  challenges: string;
  lessons_learned: string;
  next_week_plans: string;
  created_at: string;
  updated_at: string;
}

export interface DrfPaginatedResponse<T> {
  count: number;
  next: string | null;
  previous: string | null;
  results: T[];
}

export type ApiListResponse<T> = T[] | DrfPaginatedResponse<T>;

export function extractListResults<T>(payload: ApiListResponse<T>): T[] {
  if (Array.isArray(payload)) {
    return payload;
  }
  if (payload && Array.isArray(payload.results)) {
    return payload.results;
  }
  return [];
}

// ---------------------------------------------------------------------------
// Chatbot knowledge base (/api/admin/knowledge/)
// ---------------------------------------------------------------------------

export type KnowledgeSource = "site" | "pdf";

export interface KnowledgeDocument {
  id: number;
  source: KnowledgeSource;
  title: string;
  /** Public page the content comes from (website documents only). */
  url: string;
  file_url: string | null;
  original_filename: string;
  file_size: number;
  page_count: number;
  chunk_count: number;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

export interface KnowledgeChunk {
  index: number;
  /** PDF page number; null for other file types and website content. */
  page: number | null;
  content: string;
}

export interface KnowledgeDocumentDetail extends KnowledgeDocument {
  chunks: KnowledgeChunk[];
}

export interface KnowledgeStatus {
  llm_configured: boolean;
  model: string;
  fallback_models: string[];
  embedding_model: string;
  /** "pdf" counts every uploaded file (PDF, DOCX, TXT, MD). */
  documents: Record<KnowledgeSource, number>;
  chunks: number;
  upload_max_bytes: number;
  upload_extensions: string[];
}

export interface KnowledgeSyncResult {
  created: number;
  updated: number;
  removed: number;
  total: number;
}
