import Link from "next/link";
import type { ChatUiMessage } from "./chat-utils";

interface ChatMessageBubbleProps {
  message: ChatUiMessage;
  onNavigate: () => void;
}

export function ChatMessageBubble({ message, onNavigate }: ChatMessageBubbleProps) {
  const isUser = message.role === "user";
  return (
    <div className={`flex ${isUser ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-3.5 py-2.5 text-sm break-words whitespace-pre-wrap ${
          isUser
            ? "bg-[#1D4ED8] text-white"
            : "border border-slate-200 bg-slate-100 text-slate-900"
        }`}
      >
        {message.isError ? (
          <>
            The assistant is temporarily unavailable. Please try again in a moment, or
            reach us directly via the{" "}
            <Link
              href="/contact"
              onClick={onNavigate}
              className="font-medium text-[#1D4ED8] underline underline-offset-2 focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 focus-visible:outline-none"
            >
              contact page
            </Link>
            .
          </>
        ) : (
          message.content
        )}
      </div>
    </div>
  );
}
