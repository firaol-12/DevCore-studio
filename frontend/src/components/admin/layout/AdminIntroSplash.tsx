"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { Building2 } from "lucide-react";

const INTRO_STORAGE_KEY = "arctic_harbor_admin_intro_v1";
const emptySubscribe = () => () => {};

function hasShownIntroInSession(): boolean {
  try {
    return window.sessionStorage.getItem(INTRO_STORAGE_KEY) === "1";
  } catch {
    return false;
  }
}

export function AdminIntroSplash() {
  const prefersReducedMotion = useReducedMotion();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );
  const [dismissed, setDismissed] = useState(false);

  const visible = isClient && !dismissed && !hasShownIntroInSession();

  useEffect(() => {
    if (!visible) return;

    const delay = prefersReducedMotion ? 150 : 1250;
    const timer = window.setTimeout(() => {
      try {
        window.sessionStorage.setItem(INTRO_STORAGE_KEY, "1");
      } catch {
        // Ignore storage errors
      }
      setDismissed(true);
    }, delay);

    return () => window.clearTimeout(timer);
  }, [visible, prefersReducedMotion]);

  return (
    <AnimatePresence>
      {visible && (
        <motion.div
          key="admin-intro-splash"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0, scale: 1.03 }}
          transition={{ duration: 0.35, ease: "easeOut" }}
          className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-gradient-to-br from-[#08131F] via-[#16314A] to-[#2E4F6B] text-[#E8EFF3]"
          aria-hidden="true"
        >
          <div className="flex flex-col items-center px-6 text-center">
            <motion.div
              initial={{ opacity: 0, scale: 0.72, y: 8 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
              className="flex size-14 items-center justify-center rounded-2xl bg-[#E8EFF3] text-[#16314A] shadow-xl"
            >
              <Building2 className="size-7" strokeWidth={2} />
            </motion.div>

            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, delay: 0.16, ease: "easeOut" }}
              className="mt-4 space-y-1"
            >
              <p className="text-lg font-semibold tracking-tight text-[#E8EFF3]">
                Company Portal
              </p>
              <p className="text-xs text-[#A9BDC9]">Admin Workspace</p>
            </motion.div>

            <div className="mt-5 h-1 w-44 overflow-hidden rounded-full bg-[#2E4F6B]/60">
              <motion.div
                initial={{ width: "0%" }}
                animate={{ width: "100%" }}
                transition={{ duration: 1.0, delay: 0.15, ease: "easeOut" }}
                className="h-full rounded-full bg-[#E8EFF3]"
              />
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
