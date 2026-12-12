"use client";

import { useChatbot } from "@/components/chatbot/ChatbotContext";

export function OpenAskAiButton() {
  const { openChat } = useChatbot();

  return (
    <button
      type="button"
      onClick={openChat}
      aria-haspopup="dialog"
      aria-keyshortcuts="Control+I Meta+I"
      className="inline-flex h-10 items-center gap-1.5 rounded-full bg-cobalt px-5 text-sm font-semibold text-white outline-none transition-colors hover:bg-cobalt-hover focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 focus-visible:ring-offset-ah-midnight"
    >
      Open Ask AI
      <span aria-hidden="true">→</span>
    </button>
  );
}
