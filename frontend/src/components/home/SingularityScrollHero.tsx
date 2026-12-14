"use client";

import Link from "next/link";
import {
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  motion,
  useMotionValueEvent,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
  type MotionValue,
} from "framer-motion";
import { ChevronDown } from "lucide-react";

// Frames are .webp (not .jpg): /public/sequence/frame_0.webp … frame_179.webp
// (0-based, no zero padding, 1920x1080, pure #000 background).
const FRAME_COUNT = 180;
const PHASE1_STEP = 6;
const PHASE2_BATCH = 6;

export function getFramePath(index: number): string {
  return `/sequence/frame_${index}.webp`;
}

const subscribeNoop = () => () => {};
function useIsMounted(): boolean {
  return useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false,
  );
}

function useBeat(
  progress: MotionValue<number>,
  start: number,
  end: number,
  first = false,
) {
  const input = first
    ? [0, 0.18, 0.22]
    : [start, start + 0.04, end - 0.04, end];
  const opacityOut = first ? [1, 1, 0] : [0, 1, 1, 0];
  const yOut = first ? [0, 0, -20] : [20, 0, 0, -20];
  const opacity = useTransform(progress, input, opacityOut);
  const y = useTransform(progress, input, yOut);
  return { opacity, y };
}

const SCRIM =
  "pointer-events-none absolute -inset-x-10 -inset-y-8 -z-10 bg-[radial-gradient(ellipse_at_center,rgba(0,0,0,0.65)_0%,rgba(0,0,0,0.35)_45%,transparent_75%)]";

const PRIMARY_BTN =
  "pointer-events-auto inline-flex h-12 items-center rounded-full bg-[#1D4ED8] px-7 font-semibold text-white transition-colors hover:bg-[#1E40AF] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";
const SECONDARY_BTN =
  "pointer-events-auto inline-flex h-12 items-center rounded-full border border-white/25 px-7 font-semibold text-white transition-colors hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black";

function Eyebrow({ children }: { children: ReactNode }) {
  return (
    <p className="font-mono text-xs uppercase tracking-[0.2em] text-[#60A5FA]">
      {children}
    </p>
  );
}

function BeatA() {
  return (
    <div className="relative">
      <div className={SCRIM} />
      <Eyebrow>DEVCORE STUDIO</Eyebrow>
      <h1 className="mt-4 text-5xl font-bold tracking-tight text-white/95 md:text-7xl lg:text-8xl">
        Engineered for Production.
      </h1>
      <p className="mx-auto mt-6 max-w-2xl text-base text-white/70 md:text-lg">
        Full-stack web, Flutter mobile, applied AI, and cybersecurity—built in
        Ethiopia.
      </p>
    </div>
  );
}

function CtaButtons({ active }: { active: boolean }) {
  const hiddenProps = active
    ? {}
    : { tabIndex: -1, "aria-hidden": true as const };
  return (
    <div
      className={`mt-8 flex flex-wrap items-center justify-center gap-3 ${
        active ? "" : "pointer-events-none"
      }`}
    >
      <Link
        href="/contact"
        className={`${PRIMARY_BTN} ${active ? "" : "pointer-events-none"}`}
        {...hiddenProps}
      >
        Start a Project
      </Link>
      <Link
        href="/projects"
        className={`${SECONDARY_BTN} ${active ? "" : "pointer-events-none"}`}
        {...hiddenProps}
      >
        Explore Our Work
      </Link>
    </div>
  );
}

function BeatDText() {
  return (
    <>
      <h2 className="text-4xl font-bold tracking-tight text-white/95 md:text-6xl">
        Let&apos;s Build Something Real
      </h2>
      <p className="mx-auto mt-5 max-w-2xl text-base text-white/70 md:text-lg">
        From architecture to deployment, we ship systems that hold up in
        production.
      </p>
    </>
  );
}

function BeatLayerA({ progress }: { progress: MotionValue<number> }) {
  const { opacity, y } = useBeat(progress, 0, 0.22, true);
  return (
    <motion.div
      style={{ opacity, y }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-sans"
    >
      <BeatA />
    </motion.div>
  );
}

function BeatLayerSide({
  progress,
  start,
  end,
  align,
  heading,
  body,
}: {
  progress: MotionValue<number>;
  start: number;
  end: number;
  align: "left" | "right";
  heading: string;
  body: string;
}) {
  const { opacity, y } = useBeat(progress, start, end);
  const right = align === "right";
  return (
    <motion.div
      style={{ opacity, y }}
      className="pointer-events-none absolute inset-0 flex items-center font-sans"
    >
      <div className="container-page w-full">
        <div
          className={`relative max-w-xl ${right ? "ml-auto text-right" : ""}`}
        >
          <div className={SCRIM} />
          <h2 className="text-4xl font-bold tracking-tight text-white/95 md:text-6xl">
            {heading}
          </h2>
          <p className="mt-5 text-base text-white/70 md:text-lg">{body}</p>
        </div>
      </div>
    </motion.div>
  );
}

function BeatLayerD({ progress }: { progress: MotionValue<number> }) {
  const { opacity, y } = useBeat(progress, 0.78, 0.98);
  const [active, setActive] = useState(false);
  useMotionValueEvent(opacity, "change", (v) => setActive(v >= 0.5));
  return (
    <motion.div
      style={{ opacity, y }}
      className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-sans"
    >
      <div className="relative">
        <div className={SCRIM} />
        <BeatDText />
        <CtaButtons active={active} />
      </div>
    </motion.div>
  );
}

function ScrollIndicator({
  progress,
  reduced,
}: {
  progress: MotionValue<number>;
  reduced: boolean;
}) {
  const opacity = useTransform(progress, [0, 0.1], [1, 0]);
  return (
    <motion.div
      aria-hidden="true"
      style={{ opacity }}
      className="pointer-events-none absolute inset-x-0 bottom-8 flex justify-center"
    >
      <div className="inline-flex items-center gap-2 rounded-full border border-white/20 px-3 py-1.5 font-mono text-[11px] uppercase tracking-widest text-white/70">
        Scroll to explore
        <motion.span
          className="inline-flex"
          animate={reduced ? undefined : { y: [0, 4, 0] }}
          transition={{ duration: 1.6, repeat: Infinity, ease: "easeInOut" }}
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </motion.span>
      </div>
    </motion.div>
  );
}

export function SingularityScrollHero() {
  const mounted = useIsMounted();
  const prefersReduced = useReducedMotion();
  // Server and first hydration render always use the full-height layout;
  // the reduced variant only applies once mounted (no hydration mismatch).
  const reduced = mounted && prefersReduced === true;

  const containerRef = useRef<HTMLElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const imagesRef = useRef<(HTMLImageElement | null)[]>(
    Array.from({ length: FRAME_COUNT }, () => null),
  );
  const loadedRef = useRef<boolean[]>(
    Array.from({ length: FRAME_COUNT }, () => false),
  );
  const targetIndexRef = useRef(0);
  const requestDrawRef = useRef<() => void>(() => {});
  const [phase1Ready, setPhase1Ready] = useState(false);

  const { scrollYProgress } = useScroll({
    target: containerRef,
    offset: ["start start", "end end"],
  });
  const smooth = useSpring(scrollYProgress, {
    stiffness: 100,
    damping: 30,
    restDelta: 0.001,
  });

  useMotionValueEvent(smooth, "change", (v) => {
    if (reduced) return;
    const next = Math.min(
      FRAME_COUNT - 1,
      Math.max(0, Math.floor(v * FRAME_COUNT)),
    );
    if (next === targetIndexRef.current) return;
    targetIndexRef.current = next;
    requestDrawRef.current();
  });

  useEffect(() => {
    const canvas = canvasRef.current;
    const viewport = viewportRef.current;
    if (!canvas || !viewport) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const images = imagesRef.current;
    const loaded = loadedRef.current;
    const loading = new Set<HTMLImageElement>();
    let aborted = false;
    let rafId = 0;
    let cssW = 0;
    let cssH = 0;
    let lastDrawnIndex = -1;
    let lastDrawnSource: HTMLImageElement | null = null;

    if (reduced) targetIndexRef.current = 0;

    const nearestLoaded = (target: number): number => {
      for (let d = 0; d < FRAME_COUNT; d++) {
        const a = target - d;
        if (a >= 0 && loaded[a]) return a;
        const b = target + d;
        if (d > 0 && b < FRAME_COUNT && loaded[b]) return b;
      }
      return -1;
    };

    const draw = (force: boolean) => {
      rafId = 0;
      if (aborted || cssW <= 0 || cssH <= 0) return;
      const idx = nearestLoaded(targetIndexRef.current);
      if (idx < 0) return;
      const img = images[idx];
      if (!img) return;
      if (!force && idx === lastDrawnIndex && img === lastDrawnSource) return;

      ctx.fillStyle = "#000000";
      ctx.fillRect(0, 0, cssW, cssH);
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = "high";

      const iw = img.naturalWidth || 1920;
      const ih = img.naturalHeight || 1080;
      const scale =
        cssW >= 768
          ? Math.max(cssW / iw, cssH / ih)
          : Math.min(cssW / iw, cssH / ih);
      const dw = iw * scale;
      const dh = ih * scale;
      ctx.drawImage(img, (cssW - dw) / 2, (cssH - dh) / 2, dw, dh);
      lastDrawnIndex = idx;
      lastDrawnSource = img;
    };

    const requestDraw = () => {
      if (aborted || rafId !== 0) return;
      rafId = requestAnimationFrame(() => draw(false));
    };
    requestDrawRef.current = requestDraw;

    const resize = () => {
      const rect = viewport.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      cssW = rect.width;
      cssH = rect.height;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(cssW * dpr);
      canvas.height = Math.round(cssH * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      if (rafId !== 0) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
      draw(true);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(viewport);

    const loadFrame = (i: number): Promise<void> =>
      new Promise((resolve) => {
        if (aborted || loaded[i]) {
          resolve();
          return;
        }
        const img = new Image();
        img.decoding = "async";
        loading.add(img);
        const finish = (ok: boolean) => {
          img.onload = null;
          img.onerror = null;
          loading.delete(img);
          if (aborted) {
            resolve();
            return;
          }
          if (ok) {
            images[i] = img;
            loaded[i] = true;
            const target = targetIndexRef.current;
            const drawn = lastDrawnIndex;
            if (
              i === target ||
              drawn < 0 ||
              Math.abs(i - target) < Math.abs(drawn - target)
            ) {
              requestDraw();
            }
          }
          resolve();
        };
        img.onload = () => {
          if (typeof img.decode === "function") {
            img.decode().then(
              () => finish(true),
              () => finish(true),
            );
          } else {
            finish(true);
          }
        };
        img.onerror = () => finish(false);
        img.src = getFramePath(i);
      });

    const run = async () => {
      const phase1: number[] = [];
      for (let i = 0; i < FRAME_COUNT; i += PHASE1_STEP) phase1.push(i);

      if (reduced) {
        await loadFrame(0);
        if (!aborted) setPhase1Ready(true);
        return;
      }

      let done = 0;
      const tracked = phase1.map((i) =>
        loadFrame(i).then(() => {
          done += 1;
          const bar = progressBarRef.current;
          if (bar && !aborted) {
            bar.style.transform = `scaleX(${done / phase1.length})`;
          }
        }),
      );
      await Promise.allSettled(tracked);
      if (aborted) return;
      setPhase1Ready(true);

      const rest: number[] = [];
      for (let i = 0; i < FRAME_COUNT; i++) if (!loaded[i]) rest.push(i);
      for (let s = 0; s < rest.length; s += PHASE2_BATCH) {
        if (aborted) return;
        await Promise.allSettled(
          rest.slice(s, s + PHASE2_BATCH).map((i) => loadFrame(i)),
        );
      }
    };
    void run();

    return () => {
      aborted = true;
      if (rafId !== 0) cancelAnimationFrame(rafId);
      rafId = 0;
      ro.disconnect();
      requestDrawRef.current = () => {};
      loading.forEach((img) => {
        img.onload = null;
        img.onerror = null;
        img.src = "";
      });
      loading.clear();
    };
  }, [reduced]);

  return (
    <section
      ref={containerRef}
      data-dark-hero=""
      aria-label="DevCore Studio introduction"
      className={`relative w-full bg-[#000000] ${
        reduced ? "h-screen" : "h-[380vh]"
      }`}
    >
      <div className="sticky top-0 h-screen w-full overflow-hidden bg-[#000000]">
        <div ref={viewportRef} className="absolute inset-0">
          <canvas
            ref={canvasRef}
            aria-hidden="true"
            className="block h-full w-full"
          />
        </div>

        {reduced ? (
          <div className="pointer-events-none absolute inset-0 flex items-center justify-center px-6 text-center font-sans">
            <div className="relative">
              <BeatA />
              <CtaButtons active />
            </div>
          </div>
        ) : (
          <>
            <BeatLayerA progress={smooth} />
            <BeatLayerSide
              progress={smooth}
              start={0.26}
              end={0.48}
              align="left"
              heading="Web & Flutter at Scale"
              body="High-performance Next.js platforms and cross-platform Flutter apps architected for reliability."
            />
            <BeatLayerSide
              progress={smooth}
              start={0.52}
              end={0.74}
              align="right"
              heading="Applied AI & Security by Default"
              body="Custom ML pipelines, curated AI assistants, and hardened security built into every release."
            />
            <BeatLayerD progress={smooth} />
            <ScrollIndicator progress={smooth} reduced={false} />
          </>
        )}

        <div
          role="status"
          aria-hidden={phase1Ready}
          className={`pointer-events-none absolute inset-0 grid place-items-center bg-[#000000] transition-opacity duration-500 ${
            phase1Ready ? "opacity-0" : "opacity-100"
          }`}
        >
          <div className="flex flex-col items-center gap-3">
            <div className="h-0.5 w-[160px] overflow-hidden bg-white/10">
              <div
                ref={progressBarRef}
                className="h-full w-full origin-left bg-[#1D4ED8]"
                style={{ transform: "scaleX(0)" }}
              />
            </div>
            <span className="font-mono text-[11px] uppercase tracking-widest text-white/60">
              Loading
            </span>
            <span className="sr-only">Loading introduction animation</span>
          </div>
        </div>
      </div>

      <div className="pointer-events-none absolute inset-x-0 bottom-0 h-24 bg-gradient-to-b from-transparent to-[#000000]" />
    </section>
  );
}
