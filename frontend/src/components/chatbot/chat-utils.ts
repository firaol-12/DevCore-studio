import type { ChatMessage } from "@/types/models";

export interface ChatUiMessage extends ChatMessage {
  /** Local-only flag for the assistant-unavailable fallback bubble. */
  isError?: boolean;
}

export const WELCOME_MESSAGE: ChatUiMessage = {
  id: "welcome",
  role: "assistant",
  content:
    "Hi! I'm the company assistant. Ask me about our services, projects, or team.",
  timestamp: "",
};

export const STARTER_PROMPTS = [
  "What services do you offer?",
  "Tell me about your recent projects",
  "Who are the developers on your team?",
  "How can I contact your team?",
] as const;

export const MAX_HISTORY = 10;
export const MAX_INPUT_LENGTH = 1000;

let counter = 0;

export function createId(): string {
  if (typeof crypto !== "undefined" && typeof crypto.randomUUID === "function") {
    return crypto.randomUUID();
  }
  counter += 1;
  return `msg-${Date.now()}-${counter}`;
}

export function buildHistory(
  messages: ChatUiMessage[],
): Pick<ChatMessage, "role" | "content">[] {
  return messages
    .filter((m) => m.id !== WELCOME_MESSAGE.id && !m.isError)
    .slice(-MAX_HISTORY)
    .map(({ role, content }) => ({ role, content }));
}
