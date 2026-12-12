import type { ChatMessage } from "@/types/models";

export interface ChatUiMessage extends ChatMessage {
  /** Local-only flag for the assistant-unavailable fallback message. */
  isError?: boolean;
}

export const STARTER_PROMPTS = [
  "What services does DevCore Studio offer?",
  "Tell me about your recent projects",
  "Who are the developers on your team?",
  "How can I start a project with you?",
] as const;

export const MAX_HISTORY = 10;
export const MAX_INPUT_LENGTH = 1000;
export const MAX_TEXTAREA_HEIGHT = 160;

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
    .filter((m) => !m.isError)
    .slice(-MAX_HISTORY)
    .map(({ role, content }) => ({ role, content }));
}

export function conversationToText(messages: ChatUiMessage[]): string {
  return messages
    .filter((m) => !m.isError)
    .map((m) => `${m.role === "user" ? "You" : "Assistant"}: ${m.content}`)
    .join("\n\n");
}
