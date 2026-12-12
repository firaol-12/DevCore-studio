"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { FormEvent, KeyboardEvent } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import {
  ArrowDown,
  ArrowUp,
  Check,
  ChevronsRight,
  Copy,
  Maximize2,
  MessageSquare,
  Minimize2,
  Square,
  ThumbsDown,
  ThumbsUp,
  Trash2,
} from "lucide-react";
import { sendChatMessage } from "@/lib/api-client";
import { AssistantText } from "./AssistantText";
import { useChatbot } from "./ChatbotContext";
import {
  MAX_INPUT_LENGTH,
  MAX_TEXTAREA_HEIGHT,
  STARTER_PROMPTS,
  buildHistory,
  conversationToText,
  createId,
  type ChatUiMessage,
} from "./chat-utils";

const ICON_BTN =
  "inline-flex items-center justify-center rounded-md transition-colors hover:bg-ah-ice hover:text-ah-midnight focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt disabled:pointer-events-none disabled:opacity-40";

function useCopy() {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  const copy = useCallback(async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      return;
    }
    setCopied(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), 2000);
  }, []);

  return { copied, copy };
}

function ReplyActions({ content }: { content: string }) {
  const { copied, copy } = useCopy();
  const [vote, setVote] = useState<"up" | "down" | null>(null);
  const btn = `${ICON_BTN} size-7`;
  return (
    <div className="mt-2 flex items-center gap-1 text-ah-muted">
      <button
        type="button"
        aria-label="Helpful"
        title="Helpful"
        aria-pressed={vote === "up"}
        onClick={() => setVote((v) => (v === "up" ? null : "up"))}
        className={`${btn} ${vote === "up" ? "text-cobalt" : "text-ah-muted"}`}
      >
        <ThumbsUp className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Not helpful"
        title="Not helpful"
        aria-pressed={vote === "down"}
        onClick={() => setVote((v) => (v === "down" ? null : "down"))}
        className={`${btn} ${vote === "down" ? "text-cobalt" : "text-ah-muted"}`}
      >
        <ThumbsDown className="size-3.5" aria-hidden="true" />
      </button>
      <button
        type="button"
        aria-label="Copy reply"
        title="Copy reply"
        onClick={() => void copy(content)}
        className={btn}
      >
        {copied ? (
          <Check className="size-3.5" aria-hidden="true" />
        ) : (
          <Copy className="size-3.5" aria-hidden="true" />
        )}
      </button>
    </div>
  );
}

function ShortcutTip({ label }: { label: string }) {
  return (
    <p className="mt-4 text-xs text-ah-muted-text">
      Tip: You can open and close chat with{" "}
      {label.split(" ").map((part, i) => (
        <kbd
          key={i}
          className="mr-1 rounded border border-ah-frost/50 bg-ah-ice px-1.5 py-0.5 font-mono text-[11px] text-ah-marine"
        >
          {part}
        </kbd>
      ))}
    </p>
  );
}

function errorMessage(): ChatUiMessage {
  return {
    id: createId(),
    role: "assistant",
    content: "",
    timestamp: new Date().toISOString(),
    isError: true,
  };
}

export function AskAiDrawer() {
  const pathname = usePathname();
  const reduceMotion = useReducedMotion();
  const { open, openChat, closeChat, shortcutLabel } = useChatbot();

  const [messages, setMessages] = useState<ChatUiMessage[]>([]);
  const [input, setInput] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [showScrollBtn, setShowScrollBtn] = useState(false);

  const { copied, copy } = useCopy();

  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const atBottomRef = useRef(true);
  const abortRef = useRef<AbortController | null>(null);
  const requestIdRef = useRef(0);

  useEffect(() => {
    return () => {
      requestIdRef.current += 1;
      abortRef.current?.abort();
    };
  }, []);

  // Focus the composer when the drawer opens.
  useEffect(() => {
    if (open) textareaRef.current?.focus({ preventScroll: true });
  }, [open]);

  // Auto-scroll when new content arrives and the user is at the bottom.
  useEffect(() => {
    const el = scrollRef.current;
    if (!el || !atBottomRef.current) return;
    el.scrollTop = el.scrollHeight;
  }, [messages, isLoading, open]);

  const onScroll = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    const near = el.scrollHeight - el.scrollTop - el.clientHeight < 48;
    atBottomRef.current = near;
    setShowScrollBtn(!near);
  }, []);

  const scrollToBottom = useCallback(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTo({ top: el.scrollHeight, behavior: reduceMotion ? "auto" : "smooth" });
  }, [reduceMotion]);

  const resizeTextarea = useCallback(() => {
    const ta = textareaRef.current;
    if (!ta) return;
    ta.style.height = "auto";
    ta.style.height = `${Math.min(ta.scrollHeight, MAX_TEXTAREA_HEIGHT)}px`;
  }, []);

  const send = useCallback(
    async (raw: string) => {
      const text = raw.trim();
      if (!text || isLoading) return;

      const history = buildHistory(messages);
      const userMessage: ChatUiMessage = {
        id: createId(),
        role: "user",
        content: text,
        timestamp: new Date().toISOString(),
      };
      atBottomRef.current = true;
      setMessages((prev) => [...prev, userMessage]);
      setInput("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setIsLoading(true);

      requestIdRef.current += 1;
      const requestId = requestIdRef.current;
      const controller = new AbortController();
      abortRef.current = controller;

      let reply: ChatUiMessage;
      try {
        const response = await sendChatMessage(
          { message: text, history },
          { signal: controller.signal },
        );
        const content = response.reply?.trim();
        reply = content
          ? {
              id: createId(),
              role: "assistant",
              content,
              timestamp: new Date().toISOString(),
            }
          : errorMessage();
      } catch {
        reply = errorMessage();
      }

      if (controller.signal.aborted || requestId !== requestIdRef.current) return;
      abortRef.current = null;
      setMessages((prev) => [...prev, reply]);
      setIsLoading(false);
    },
    [isLoading, messages],
  );

  function stop() {
    requestIdRef.current += 1;
    abortRef.current?.abort();
    abortRef.current = null;
    setIsLoading(false);
  }

  function clear() {
    stop();
    setMessages([]);
    setShowScrollBtn(false);
    atBottomRef.current = true;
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

  if (pathname.startsWith("/admin") || pathname.startsWith("/login")) return null;

  const hasMessages = messages.length > 0;
  const canSend = input.trim().length > 0;
  const slide = reduceMotion
    ? { initial: { opacity: 0 }, animate: { opacity: 1 }, exit: { opacity: 0 } }
    : {
        initial: { x: "100%" },
        animate: { x: 0 },
        exit: { x: "100%" },
      };

  return (
    <>
    {/*
      The launcher stays mounted and only fades out while the drawer is open,
      so the provider can restore focus to it when the drawer closes.
    */}
    <motion.button
      type="button"
      onClick={openChat}
      aria-haspopup="dialog"
      aria-expanded={open}
      aria-keyshortcuts="Control+I Meta+I"
      aria-hidden={open || undefined}
      tabIndex={open ? -1 : 0}
      title={`Ask AI (${shortcutLabel})`}
      initial={false}
      animate={open ? { opacity: 0, scale: 0.9, y: 8 } : { opacity: 1, scale: 1, y: 0 }}
      transition={{ duration: reduceMotion ? 0 : 0.2, ease: [0.22, 1, 0.36, 1] }}
      className={`fixed right-5 bottom-5 z-40 flex items-center gap-2 rounded-full bg-cobalt px-4 py-3 text-sm font-semibold text-white shadow-lg transition-colors hover:bg-cobalt-hover focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 ${
        open ? "pointer-events-none" : ""
      }`}
    >
      <MessageSquare className="size-4" aria-hidden="true" />
      Ask AI
    </motion.button>
    <AnimatePresence>
      {open && (
        <motion.div
          key="scrim"
          aria-hidden="true"
          onClick={closeChat}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: reduceMotion ? 0 : 0.2 }}
          className="fixed inset-0 z-40 bg-ah-midnight/20 sm:hidden"
        />
      )}
      {open && (
        <motion.aside
          key="panel"
          role="dialog"
          aria-label="Ask AI"
          aria-modal="false"
          data-chatbot-drawer
          {...slide}
          transition={{
            duration: reduceMotion ? 0 : 0.28,
            ease: [0.22, 1, 0.36, 1],
          }}
          className={`fixed inset-y-0 right-0 z-50 flex w-full flex-col border-l border-ah-frost/50 bg-white shadow-2xl ${
            expanded ? "sm:w-[540px]" : "sm:w-[400px]"
          }`}
        >
          <header className="flex h-14 shrink-0 items-center justify-between border-b border-ah-frost/50 px-4">
            <h2 className="text-sm font-semibold text-ah-midnight">Ask AI</h2>
            <div className="flex items-center gap-1">
              <button
                type="button"
                title="Copy conversation"
                aria-label="Copy conversation"
                disabled={!hasMessages}
                onClick={() => void copy(conversationToText(messages))}
                className={`${ICON_BTN} size-8 text-ah-muted-text`}
              >
                {copied ? (
                  <Check className="size-4" aria-hidden="true" />
                ) : (
                  <Copy className="size-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                title={expanded ? "Collapse width" : "Expand width"}
                aria-label={expanded ? "Collapse width" : "Expand width"}
                aria-pressed={expanded}
                onClick={() => setExpanded((v) => !v)}
                className={`${ICON_BTN} hidden size-8 text-ah-muted-text sm:inline-flex`}
              >
                {expanded ? (
                  <Minimize2 className="size-4" aria-hidden="true" />
                ) : (
                  <Maximize2 className="size-4" aria-hidden="true" />
                )}
              </button>
              <button
                type="button"
                title="Clear conversation"
                aria-label="Clear conversation"
                disabled={!hasMessages}
                onClick={clear}
                className={`${ICON_BTN} size-8 text-ah-muted-text`}
              >
                <Trash2 className="size-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                title="Close Ask AI"
                aria-label="Close Ask AI"
                onClick={closeChat}
                className={`${ICON_BTN} size-8 text-ah-muted-text`}
              >
                <ChevronsRight className="size-4" aria-hidden="true" />
              </button>
            </div>
          </header>

          <div className="relative min-h-0 flex-1">
            <div
              ref={scrollRef}
              onScroll={onScroll}
              role="log"
              aria-live="polite"
              aria-relevant="additions"
              className="relative h-full overflow-y-auto px-4 py-5"
            >
              {!hasMessages ? (
                <div className="flex h-full flex-col justify-end">
                  <div>
                    {STARTER_PROMPTS.map((prompt) => (
                      <button
                        key={prompt}
                        type="button"
                        onClick={() => void send(prompt)}
                        className="block w-full py-1.5 text-left text-sm text-ah-marine transition-colors hover:text-ah-midnight"
                      >
                        {prompt}
                      </button>
                    ))}
                  </div>
                  <ShortcutTip label={shortcutLabel} />
                </div>
              ) : (
                <div className="flex flex-col gap-5">
                  {messages.map((m) =>
                    m.role === "user" ? (
                      <div
                        key={m.id}
                        className="ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-ah-midnight px-4 py-2.5 text-sm break-words whitespace-pre-wrap text-white"
                      >
                        {m.content}
                      </div>
                    ) : (
                      <div
                        key={m.id}
                        className="max-w-full text-sm leading-relaxed text-ah-marine"
                      >
                        {m.isError ? (
                          <p>
                            The assistant is temporarily unavailable. Please try again
                            in a moment, or reach us through the{" "}
                            <Link
                              href="/contact"
                              onClick={closeChat}
                              className="text-ah-midnight underline underline-offset-2 hover:text-cobalt"
                            >
                              contact page
                            </Link>
                            .
                          </p>
                        ) : (
                          <>
                            <AssistantText text={m.content} onNavigate={closeChat} />
                            <ReplyActions content={m.content} />
                          </>
                        )}
                      </div>
                    ),
                  )}
                </div>
              )}
            </div>
            {hasMessages && showScrollBtn && (
              <button
                type="button"
                aria-label="Scroll to latest message"
                onClick={scrollToBottom}
                className="absolute bottom-3 left-1/2 grid size-9 -translate-x-1/2 place-items-center rounded-full bg-ah-midnight text-white shadow-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
              >
                <ArrowDown className="size-4" aria-hidden="true" />
              </button>
            )}
          </div>

          {isLoading && (
            <div
              role="status"
              className="flex items-center gap-2 px-4 pb-2 text-xs text-ah-muted-text"
            >
              <span
                aria-hidden="true"
                className="grid grid-cols-2 gap-0.5 motion-safe:animate-pulse"
              >
                <span className="size-1 rounded-full bg-ah-muted" />
                <span className="size-1 rounded-full bg-ah-muted" />
                <span className="size-1 rounded-full bg-ah-muted" />
                <span className="size-1 rounded-full bg-ah-muted" />
              </span>
              Searching...
            </div>
          )}

          <div className="shrink-0 border-t border-ah-frost/50 p-3">
            <form
              onSubmit={onSubmit}
              className="rounded-2xl border border-ah-frost/50 bg-white p-3 focus-within:border-cobalt focus-within:ring-2 focus-within:ring-cobalt/15"
            >
              <textarea
                ref={textareaRef}
                rows={1}
                value={input}
                onChange={(e) => {
                  setInput(e.target.value);
                  resizeTextarea();
                }}
                onKeyDown={onKeyDown}
                maxLength={MAX_INPUT_LENGTH}
                aria-label="Ask a question"
                placeholder="Ask a question..."
                className="w-full resize-none bg-transparent text-sm text-ah-midnight outline-none placeholder:text-ah-muted-text"
              />
              <div className="mt-2 flex items-center justify-end">
                {isLoading ? (
                  <button
                    type="button"
                    aria-label="Stop generating"
                    onClick={stop}
                    className="inline-flex items-center gap-1.5 rounded-lg bg-ah-midnight px-3 py-1.5 text-xs font-medium text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2"
                  >
                    <Square className="size-3 fill-current" aria-hidden="true" />
                    Stop
                  </button>
                ) : (
                  <button
                    type="submit"
                    aria-label="Send message"
                    disabled={!canSend}
                    className={`grid size-8 place-items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-cobalt focus-visible:ring-offset-2 ${
                      canSend
                        ? "bg-ah-midnight text-white hover:bg-ah-steel"
                        : "bg-ah-ice text-ah-muted"
                    }`}
                  >
                    <ArrowUp className="size-4" aria-hidden="true" />
                  </button>
                )}
              </div>
            </form>
          </div>
        </motion.aside>
      )}
    </AnimatePresence>
    </>
  );
}
