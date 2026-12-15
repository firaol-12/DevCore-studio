/** Shared JSON models (SRS v1.2, Section 8.1). */

export type ProjectStatus = "Completed" | "Ongoing";

export interface Project {
  id: string;
  slug: string;
  title: string;
  thumbnail_url: string | null;
  short_description: string;
  detailed_description: string;
  technologies: string[];
  category: string;
  status: ProjectStatus;
  /** 0-100, or null when the progress is not tracked. */
  progress: number | null;
  start_date: string | null;
  completion_date: string | null;
  github_url: string | null;
  live_demo_url: string | null;
  is_published: boolean;
  is_featured: boolean;
  /** TeamMember.id values */
  team_members: string[];
}

export interface TeamMember {
  id: string;
  slug: string;
  full_name: string;
  email?: string;
  avatar_url: string | null;
  role: string;
  short_bio: string;
  responsibilities: string[];
  skills: string[];
  tools: string[];
  expertise: string[];
  /** Project.id values */
  projects_worked_on: string[];
  achievements: string[];
  github_url: string | null;
  linkedin_url: string | null;
  portfolio_url: string | null;
  telegram_url?: string | null;
  social_links?: { label: string; url: string }[];
  is_active: boolean;
}

export type CalendarEventType = "deadline" | "event" | "milestone";

export interface CalendarEvent {
  id: string;
  title: string;
  description: string;
  event_type: CalendarEventType;
  event_date: string;
  project_id: string | null;
  created_by: string;
}

export interface WeeklyJournal {
  id: string;
  user_id: string;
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

export interface ContactPayload {
  name: string;
  email: string;
  company?: string;
  service?: string;
  message: string;
}

export interface ContactResponse {
  success: boolean;
  message: string;
  id?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  timestamp: string;
}

export interface ChatRequest {
  message: string;
  history?: Pick<ChatMessage, "role" | "content">[];
}

export interface ChatResponse {
  reply: string;
  sources?: string[];
}

export interface ServiceItem {
  slug: string;
  title: string;
  short_description: string;
  full_description: string;
  deliverables: string[];
  technologies: string[];
  ideal_for: string;
  icon: "globe" | "server" | "smartphone" | "bot" | "palette" | "shield";
}
