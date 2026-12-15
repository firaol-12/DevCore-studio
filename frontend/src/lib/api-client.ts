import { SERVICES_LIST, SITE_INFO } from "@/config/site";
import { MOCK_PROJECTS, MOCK_TEAM_MEMBERS } from "@/lib/mock-data";
import type {
  ChatRequest,
  ChatResponse,
  ContactPayload,
  ContactResponse,
  Project,
  TeamMember,
} from "@/types/models";

// Literal property access so Next.js inlines NEXT_PUBLIC_* values at build time.
export const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ?? "http://localhost:8000"
).replace(/\/+$/, "");
export const USE_MOCK_DATA = process.env.NEXT_PUBLIC_USE_MOCK_DATA === "true";

const DEFAULT_TIMEOUT_MS = 10000;
const CHAT_TIMEOUT_MS = 90000;

export class ApiError extends Error {
  status: number;
  message: string;

  constructor(status: number, message: string) {
    super(message);
    this.name = "ApiError";
    this.status = status;
    this.message = message;
  }
}

async function extractErrorMessage(response: Response): Promise<string> {
  try {
    const body: unknown = await response.json();
    if (body && typeof body === "object") {
      const record = body as Record<string, unknown>;
      for (const key of ["detail", "message", "error"]) {
        const value = record[key];
        if (typeof value === "string" && value.length > 0) return value;
      }
    }
  } catch {
    // Body is not JSON; fall through.
  }
  return response.statusText || `Request failed with status ${response.status}`;
}

export async function apiFetch<T>(
  endpoint: string,
  options: RequestInit & { timeoutMs?: number } = {},
): Promise<T> {
  const { timeoutMs = DEFAULT_TIMEOUT_MS, headers, ...init } = options;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  const callerSignal = init.signal ?? undefined;
  const onCallerAbort = () => controller.abort();
  if (callerSignal) {
    if (callerSignal.aborted) controller.abort();
    else callerSignal.addEventListener("abort", onCallerAbort, { once: true });
  }
  const url = `${API_BASE_URL}${endpoint.startsWith("/") ? endpoint : `/${endpoint}`}`;

  try {
    const response = await fetch(url, {
      ...init,
      headers: { "Content-Type": "application/json", ...headers },
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new ApiError(response.status, await extractErrorMessage(response));
    }
    if (response.status === 204) {
      return undefined as T;
    }
    return (await response.json()) as T;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError") {
      throw new ApiError(408, "Request timed out");
    }
    throw new ApiError(
      0,
      "Network error: unable to reach the server. Please check your connection and try again.",
    );
  } finally {
    clearTimeout(timer);
    callerSignal?.removeEventListener("abort", onCallerAbort);
  }
}

// ---------------------------------------------------------------------------
// Filtering helpers
// ---------------------------------------------------------------------------

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function waitAbortable(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException("Aborted", "AbortError"));
      return;
    }
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException("Aborted", "AbortError"));
    };
    const timer = setTimeout(() => {
      signal?.removeEventListener("abort", onAbort);
      resolve();
    }, ms);
    signal?.addEventListener("abort", onAbort, { once: true });
  });
}

function publishedOnly(projects: Project[]): Project[] {
  return projects.filter((p) => p.is_published === true);
}

function stripEmail(member: TeamMember): TeamMember {
  const copy: TeamMember = { ...member };
  delete copy.email;
  return copy;
}

function publicMembers(members: TeamMember[]): TeamMember[] {
  return members.filter((m) => m.is_active === true).map(stripEmail);
}

async function nullOn404<T>(request: () => Promise<T>): Promise<T | null> {
  try {
    return await request();
  } catch (error) {
    if (error instanceof ApiError && error.status === 404) return null;
    throw error;
  }
}

// ---------------------------------------------------------------------------
// Public API (SRS 8.2)
// ---------------------------------------------------------------------------

export async function getPublicProjects(): Promise<Project[]> {
  if (USE_MOCK_DATA) return publishedOnly(MOCK_PROJECTS);
  const data = await apiFetch<Project[]>("/api/public/projects/");
  return publishedOnly(data);
}

export async function getPublicProjectBySlug(slug: string): Promise<Project | null> {
  if (USE_MOCK_DATA) {
    return publishedOnly(MOCK_PROJECTS).find((p) => p.slug === slug) ?? null;
  }
  const project = await nullOn404(() =>
    apiFetch<Project>(`/api/public/projects/${encodeURIComponent(slug)}/`),
  );
  return project && project.is_published === true ? project : null;
}

export async function getPublicTeam(): Promise<TeamMember[]> {
  if (USE_MOCK_DATA) return publicMembers(MOCK_TEAM_MEMBERS);
  const data = await apiFetch<TeamMember[]>("/api/public/team/");
  return publicMembers(data);
}

export async function getPublicTeamMemberBySlug(slug: string): Promise<TeamMember | null> {
  if (USE_MOCK_DATA) {
    return publicMembers(MOCK_TEAM_MEMBERS).find((m) => m.slug === slug) ?? null;
  }
  const member = await nullOn404(() =>
    apiFetch<TeamMember>(`/api/public/team/${encodeURIComponent(slug)}/`),
  );
  return member && member.is_active === true ? stripEmail(member) : null;
}

export async function submitContactInquiry(payload: ContactPayload): Promise<ContactResponse> {
  if (USE_MOCK_DATA) {
    await wait(500);
    return { success: true, message: "Thank you! Your inquiry has been received." };
  }
  return apiFetch<ContactResponse>("/api/public/contact/", {
    method: "POST",
    body: JSON.stringify(payload),
  });
}

export async function sendChatMessage(
  payload: ChatRequest,
  options: { signal?: AbortSignal } = {},
): Promise<ChatResponse> {
  if (USE_MOCK_DATA) {
    await waitAbortable(600, options.signal);
    return buildMockChatReply(payload.message);
  }
  return apiFetch<ChatResponse>("/api/chat/", {
    method: "POST",
    body: JSON.stringify(payload),
    signal: options.signal,
    // Free models can be slow; the backend gives up after ~45 s per model.
    timeoutMs: CHAT_TIMEOUT_MS,
  });
}

// ---------------------------------------------------------------------------
// Mock chat (built only from public site data)
// ---------------------------------------------------------------------------

const QUOTE_REPLY =
  "Exact pricing and quotes depend on the scope of each project, so I can't give numbers here. Please share your requirements through our contact page (/contact) and the team will get back to you with a quote.";

function hasAny(text: string, patterns: RegExp[]): boolean {
  return patterns.some((p) => p.test(text));
}

function replyGreeting(): ChatResponse {
  return {
    reply: `Hello! Welcome to ${SITE_INFO.name}. I can tell you about our services, projects, team, technologies, or how to get in touch. What would you like to know?`,
  };
}

function replyServices(): ChatResponse {
  const list = SERVICES_LIST.map((s) => `- ${s.title}: ${s.short_description}`).join("\n");
  return {
    reply: `We offer the following services:\n${list}`,
    sources: ["/services"],
  };
}

function replyService(text: string): ChatResponse | null {
  const service = SERVICES_LIST.find(
    (s) => text.includes(s.slug.replace(/-/g, " ")) || text.includes(s.title.toLowerCase()),
  ) ?? matchServiceByKeyword(text);
  if (!service) return null;
  const path = `/services?service=${service.slug}`;
  return {
    reply: `${service.title}: ${service.full_description}\nDeliverables: ${service.deliverables.join(", ")}.\nTechnologies: ${service.technologies.join(", ")}.\nIdeal for: ${service.ideal_for}\nLearn more: ${path}`,
    sources: [path],
  };
}

// Checked in priority order so specific topics win over broad ones
// (e.g. "web app security" is a security question, not a web question).
const SERVICE_KEYWORDS: ReadonlyArray<readonly [string, RegExp]> = [
  ["cybersecurity", /\b(security|cybersecurity|cyber|owasp|auth|authentication|authorization|rbac|vulnerability|vulnerabilities|penetration|pentest|hardening)\b/],
  ["mobile-development", /\b(flutter|dart|mobile|android|ios|app store|play store)\b/],
  ["ai-integration", /\b(ai|ml|machine learning|chatbot|chatbots|llm|llms|model|models)\b/],
  ["ui-ux-design", /\b(ui|ux|design|figma|prototype|prototyping|wireframe|wireframes)\b/],
  ["web-development", /\b(web|website|websites|web app|web apps|frontend|backend|django|api|apis|rest|database|databases|postgres|postgresql|next\.js|nextjs)\b/],
];

function matchServiceByKeyword(text: string) {
  for (const [slug, pattern] of SERVICE_KEYWORDS) {
    if (!pattern.test(text)) continue;
    const service = SERVICES_LIST.find((s) => s.slug === slug);
    if (service) return service;
  }
  return undefined;
}

function replyProjects(): ChatResponse {
  const projects = publishedOnly(MOCK_PROJECTS);
  const list = projects
    .map((p) => `- ${p.title} (${p.status}, ${p.progress}%): ${p.short_description}`)
    .join("\n");
  return {
    reply: `Here are some of our projects:\n${list}`,
    sources: ["/projects"],
  };
}

function replyTeam(text: string): ChatResponse {
  const members = publicMembers(MOCK_TEAM_MEMBERS);
  const named = members.find(
    (m) => text.includes(m.full_name.toLowerCase()) || text.includes(m.slug),
  );
  if (named) {
    return {
      reply: `${named.full_name} is our ${named.role}. ${named.short_bio} Skills: ${named.skills.join(", ")}.`,
      sources: [`/team/${named.slug}`],
    };
  }
  const list = members.map((m) => `- ${m.full_name}: ${m.role}`).join("\n");
  return { reply: `Our team:\n${list}`, sources: ["/team"] };
}

function findNamedMember(text: string): TeamMember | undefined {
  return publicMembers(MOCK_TEAM_MEMBERS).find((m) =>
    new RegExp(`\\b${m.full_name.toLowerCase()}\\b`).test(text),
  );
}

function replyTech(): ChatResponse {
  const techs = new Set<string>();
  SERVICES_LIST.forEach((s) => s.technologies.forEach((t) => techs.add(t)));
  publishedOnly(MOCK_PROJECTS).forEach((p) => p.technologies.forEach((t) => techs.add(t)));
  return {
    reply: `Our main technologies include: ${Array.from(techs).join(", ")}.`,
    sources: ["/services", "/projects"],
  };
}

function replyContact(): ChatResponse {
  return {
    reply: `You can reach us at ${SITE_INFO.contactEmail}. We are based in ${SITE_INFO.location}. You can also send a message through our contact page (/contact).`,
    sources: ["/contact"],
  };
}

function replyFallback(): ChatResponse {
  return {
    reply:
      "Sorry, I can only help with questions about our company. I can tell you about our services, projects, team, technologies, or how to contact us. What would you like to know?",
  };
}

function buildMockChatReply(message: string): ChatResponse {
  const text = message.toLowerCase().trim();

  if (hasAny(text, [/\b(price|prices|pricing|quote|quotes|cost|costs|how much|rate|rates|budget)\b/])) {
    return { reply: QUOTE_REPLY, sources: ["/contact"] };
  }
  if (hasAny(text, [/\b(contact|email|e-mail|location|located|where|reach|address|phone)\b/])) {
    return replyContact();
  }
  if (findNamedMember(text) || hasAny(text, [/\b(team|member|members|who|developer|developers|engineer|engineers)\b/])) {
    return replyTeam(text);
  }
  if (hasAny(text, [/\b(tech|technology|technologies|stack|tools|framework|frameworks)\b/])) {
    return replyTech();
  }
  if (hasAny(text, [/\b(project|projects|portfolio|product|products|work)\b/])) {
    return replyProjects();
  }
  const service = replyService(text);
  if (service) return service;
  if (hasAny(text, [/\b(service|services|offer|offers|do you do|what do you do)\b/])) {
    return replyServices();
  }
  if (hasAny(text, [/^(hi|hello|hey|greetings|good (morning|afternoon|evening))\b/])) {
    return replyGreeting();
  }
  return replyFallback();
}
