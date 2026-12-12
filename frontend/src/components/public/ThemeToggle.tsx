"use client";

import { useRef, useSyncExternalStore, type KeyboardEvent } from "react";
import { Monitor, Moon, Sun, type LucideIcon } from "lucide-react";

import { cn } from "@/lib/utils";
import {
  useTheme,
  type ThemePreference,
} from "@/components/providers/ThemeProvider";

const OPTIONS: ReadonlyArray<{
  value: ThemePreference;
  label: string;
  Icon: LucideIcon;
}> = [
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
  { value: "system", label: "System", Icon: Monitor },
];

const noopSubscribe = () => () => {};

export function ThemeToggle({
  tone = "light",
}: {
  tone?: "light" | "dark";
}) {
  const { preference, setPreference } = useTheme();
  const mounted = useSyncExternalStore(
    noopSubscribe,
    () => true,
    () => false,
  );
  const refs = useRef<Array<HTMLButtonElement | null>>([]);
  const dark = tone === "dark";

  const select = (index: number) => {
    const opt = OPTIONS[index];
    setPreference(opt.value);
    refs.current[index]?.focus();
  };

  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const last = OPTIONS.length - 1;
    let next: number;
    switch (e.key) {
      case "ArrowRight":
        next = index === last ? 0 : index + 1;
        break;
      case "ArrowLeft":
        next = index === 0 ? last : index - 1;
        break;
      case "Home":
        next = 0;
        break;
      case "End":
        next = last;
        break;
      default:
        return;
    }
    e.preventDefault();
    select(next);
  };

  // Before mount, render the server markup (nothing selected, "system" is the
  // tab stop) so SSR and the first client render match.
  const current: ThemePreference = mounted ? preference : "system";

  return (
    <div
      role="radiogroup"
      aria-label="Color theme"
      className={cn(
        "inline-flex items-center rounded-full border p-0.5",
        dark ? "border-white/15 bg-white/5" : "border-pub-line bg-pub-card",
      )}
    >
      {OPTIONS.map(({ value, label, Icon }, index) => {
        const selected = mounted && preference === value;
        return (
          <button
            key={value}
            ref={(el) => {
              refs.current[index] = el;
            }}
            type="button"
            role="radio"
            aria-checked={selected}
            title={label}
            tabIndex={current === value ? 0 : -1}
            onClick={() => select(index)}
            onKeyDown={(e) => onKeyDown(e, index)}
            className={cn(
              "inline-flex size-8 items-center justify-center rounded-full outline-none transition-colors focus-visible:ring-2",
              dark
                ? "ring-white/80 ring-offset-1 ring-offset-black"
                : "ring-pub-accent",
              selected
                ? "bg-cobalt text-white"
                : dark
                  ? "text-white/75 hover:text-white"
                  : "text-pub-fg-2 hover:text-pub-fg",
            )}
          >
            <Icon className="size-4" aria-hidden="true" />
            <span className="sr-only">{label}</span>
          </button>
        );
      })}
    </div>
  );
}
