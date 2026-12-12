"use client";

import { useCallback, useEffect, useId, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Bot, MessageSquare, RotateCcw, Send, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { sendChatMessage } from "@/lib/api-client";
import { ChatMessageBubble } from "./ChatMessageBubble";
import { TypingIndicator } from "./TypingIndicator";
import {
  MAX_INPUT_LENGTH,
  STARTER_PROMPTS,
  WELCOME_MESSAGE,
  buildHistory,
  createId,
  type ChatUiMessage,
} from "./chat-utils";

const HEADER_BTN =
  "text-slate-300 hover:bg-white/10 hover:text-white focus-visible:border-transparent focus-visible:ring-2 focus-visible:ring-white/80";

export function ChatbotWidget() {
  const reduceMotion = useReducedMotion();
  const panelId = useId();
  const titleId = useId();

  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState<ChatUiMessage[]>([WELCOME_MESSAGE]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  const launcherRef = useRef<HTMLButtonElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bottomRef = useRef<HTMLDivElement>(null);
  const requestIdRef = useRef(0);

  // Invalidate any in-flight request on unmount.
  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
    };
  }, []);

  const closePanel = useCallback((restoreFocus: boolean) => {
    setOpen(false);
    if (restoreFocus) launcherRef.current?.focus();
  }, []);

  useEffect(() => {
    if (!open) return;
    inputRef.current?.focus();
    function onKeyDown(e: globalThis.KeyboardEvent) {
      if (e.key === "Escape") closePanel(true);
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [open, closePanel]);

  useEffect(() => {
    if (!open) return;
    bottomRef.current?.scrollIntoView({
      behavior: reduceMotion ? "auto" : "smooth",
      block: "end",
    });
  }, [messages.length, isLoading, open, reduceMotion]);

  async function send(raw: string) {
    const text = raw.trim();
    if (!text || isLoading) return;

    const history = buildHistory(messages);
    const userMessage: ChatUiMessage = {
      id: createId(),
      role: "user",
      content: text,
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMessage]);
    setInput("");
    setIsLoading(true);

    requestIdRef.current += 1;
    const requestId = requestIdRef.current;

    let reply: ChatUiMessage;
    try {
      const response = await sendChatMessage({ message: text, history });
      const content = response.reply?.trim();
      reply = content
        ? { id: createId(), role: "assistant", content, timestamp: new Date().toISOString() }
        : errorBubble();
    } catch {
      reply = errorBubble();
    }

    if (requestId !== requestIdRef.current) return;
    setMessages((prev) => [...prev, reply]);
    setIsLoading(false);
    inputRef.current?.focus();
  }

  function errorBubble(): ChatUiMessage {
    return {
      id: createId(),
      role: "assistant",
      content: "The assistant is temporarily unavailable.",
      timestamp: new Date().toISOString(),
      isError: true,
    };
  }

  function reset() {
    if (isLoading) return;
    requestIdRef.current += 1;
    setMessages([WELCOME_MESSAGE]);
    setInput("");
    inputRef.current?.focus();
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    void send(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault();
      void send(input);
    }
  }

  const hasUserMessage = messages.some((m) => m.role === "user");
  const canSend = input.trim().length > 0 && !isLoading;

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.div
            id={panelId}
            role="dialog"
            aria-modal="false"
            aria-labelledby={titleId}
            initial={reduceMotion ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={reduceMotion ? { opacity: 0 } : { opacity: 0, y: 8 }}
            transition={{ duration: reduceMotion ? 0 : 0.2, ease: "easeOut" }}
            className="fixed inset-x-3 bottom-20 z-50 flex h-[72vh] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-xl sm:inset-x-auto sm:right-5 sm:h-[540px] sm:max-h-[78vh] sm:w-[400px]"
          >
            <div className="flex items-center gap-3 bg-[#0B1120] px-4 py-3.5 text-white">
              <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-[#1D4ED8]">
                <Bot className="size-4" aria-hidden="true" />
              </div>
              <div className="min-w-0 flex-1">
                <h2 id={titleId} className="text-sm font-semibold">
                  Company AI Assistant
                </h2>
                <p className="truncate text-xs text-slate-400">
                  Ask about our services, projects &amp; team
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Reset conversation"
                onClick={reset}
                disabled={isLoading}
                className={HEADER_BTN}
              >
                <RotateCcw aria-hidden="true" />
              </Button>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                aria-label="Close assistant"
                onClick={() => closePanel(true)}
                className={HEADER_BTN}
              >
                <X aria-hidden="true" />
              </Button>
            </div>

            <div className="min-h-0 flex-1 overflow-y-auto px-4 py-4">
              <div
                role="log"
                aria-live="polite"
                aria-relevant="additions"
                className="flex flex-col gap-3"
              >
                {messages.map((m) => (
                  <ChatMessageBubble
                    key={m.id}
                    message={m}
                    onNavigate={() => closePanel(false)}
                  />
                ))}
                {isLoading && <TypingIndicator />}
              </div>
              {!hasUserMessage && (
                <div className="mt-4 flex flex-wrap gap-2">
                  {STARTER_PROMPTS.map((prompt) => (
                    <button
                      key={prompt}
                      type="button"
                      onClick={() => void send(prompt)}
                      disabled={isLoading}
                      className="rounded-full border border-slate-300 bg-white px-3 py-1.5 text-left text-xs text-slate-700 transition-colors hover:border-[#1D4ED8] hover:text-[#1D4ED8] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-1 focus-visible:outline-none disabled:opacity-50"
                    >
                      {prompt}
                    </button>
                  ))}
                </div>
              )}
              <div ref={bottomRef} />
            </div>

            <div className="border-t border-slate-200 bg-white p-3">
              <form onSubmit={onSubmit} className="flex items-end gap-2">
                <Textarea
                  ref={inputRef}
                  rows={1}
                  value={input}
                  onChange={(e) => setInput(e.target.value)}
                  onKeyDown={onKeyDown}
                  maxLength={MAX_INPUT_LENGTH}
                  disabled={isLoading}
                  aria-label="Message the assistant"
                  placeholder="Ask a question…"
                  className="max-h-28 min-h-10 resize-none text-slate-900 placeholder:text-slate-500"
                />
                <Button
                  type="submit"
                  size="icon"
                  aria-label="Send message"
                  disabled={!canSend}
                  className="size-10 shrink-0 bg-[#1D4ED8] text-white hover:bg-[#1E40AF]"
                >
                  <Send aria-hidden="true" />
                </Button>
              </form>
              <p className="mt-2 text-[11px] text-slate-600">
                AI answers may be incomplete. For quotes, use the contact form.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <button
        ref={launcherRef}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? "Close AI assistant" : "Open AI assistant"}
        aria-expanded={open}
        aria-controls={panelId}
        className="fixed right-5 bottom-5 z-50 inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-full bg-[#1D4ED8] px-4 py-3 text-sm font-medium text-white shadow-lg transition-colors hover:bg-[#1E40AF] focus-visible:ring-2 focus-visible:ring-[#1D4ED8] focus-visible:ring-offset-2 focus-visible:outline-none"
      >
        {open ? (
          <X className="size-5" aria-hidden="true" />
        ) : (
          <MessageSquare className="size-5" aria-hidden="true" />
        )}
        <span className="hidden sm:inline">Ask AI</span>
      </button>
    </>
  );
}
