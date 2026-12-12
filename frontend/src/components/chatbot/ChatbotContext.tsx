"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";

export interface ChatbotContextValue {
  open: boolean;
  openChat: () => void;
  closeChat: () => void;
  toggleChat: () => void;
  shortcutLabel: string;
}

const ChatbotContext = createContext<ChatbotContextValue | null>(null);

const noopSubscribe = () => () => {};
const SERVER_LABEL = "Ctrl I";

function getClientLabel(): string {
  const nav = navigator as Navigator & { userAgentData?: { platform?: string } };
  const platform = nav.userAgentData?.platform ?? nav.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform) ? "⌘ I" : SERVER_LABEL;
}

function isEditableOutsideDrawer(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) return false;
  const editable =
    target instanceof HTMLInputElement ||
    target instanceof HTMLTextAreaElement ||
    target instanceof HTMLSelectElement ||
    target.isContentEditable;
  if (!editable) return false;
  return !target.closest("[data-chatbot-drawer]");
}

export function ChatbotProvider({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const openRef = useRef(false);
  const lastFocusRef = useRef<HTMLElement | null>(null);

  const shortcutLabel = useSyncExternalStore(
    noopSubscribe,
    getClientLabel,
    () => SERVER_LABEL,
  );

  const openChat = useCallback(() => {
    if (openRef.current) return;
    openRef.current = true;
    const active = document.activeElement;
    lastFocusRef.current = active instanceof HTMLElement ? active : null;
    setOpen(true);
  }, []);

  const closeChat = useCallback(() => {
    if (!openRef.current) return;
    openRef.current = false;
    setOpen(false);
    const el = lastFocusRef.current;
    lastFocusRef.current = null;
    if (el && el.isConnected) el.focus({ preventScroll: true });
  }, []);

  const toggleChat = useCallback(() => {
    if (openRef.current) closeChat();
    else openChat();
  }, [openChat, closeChat]);

  useEffect(() => {
    function onKeyDown(e: KeyboardEvent) {
      if (e.isComposing) return;
      if (
        (e.ctrlKey || e.metaKey) &&
        !e.altKey &&
        !e.shiftKey &&
        e.key.toLowerCase() === "i"
      ) {
        if (isEditableOutsideDrawer(e.target)) return;
        e.preventDefault();
        toggleChat();
        return;
      }
      if (e.key === "Escape" && openRef.current && !e.defaultPrevented) {
        closeChat();
      }
    }
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [toggleChat, closeChat]);

  const value = useMemo<ChatbotContextValue>(
    () => ({ open, openChat, closeChat, toggleChat, shortcutLabel }),
    [open, openChat, closeChat, toggleChat, shortcutLabel],
  );

  return <ChatbotContext.Provider value={value}>{children}</ChatbotContext.Provider>;
}

export function useChatbot(): ChatbotContextValue {
  const ctx = useContext(ChatbotContext);
  if (!ctx) {
    throw new Error("useChatbot must be used within a <ChatbotProvider>.");
  }
  return ctx;
}
