"use client";

import { useEffect, useRef } from "react";

interface Node {
  x: number;
  y: number;
  vx: number;
  vy: number;
  accent: boolean;
}

const MIN_NODES = 24;
const MAX_NODES = 54;
const AREA_PER_NODE = 18000;
const MAX_SPEED = 0.22;
const LINK_DIST = 135;
const LINK_DIST_SQ = LINK_DIST * LINK_DIST;
const CURSOR_DIST = 170;
const CURSOR_DIST_SQ = CURSOR_DIST * CURSOR_DIST;

function randVelocity(): number {
  return (Math.random() * 2 - 1) * MAX_SPEED;
}

function createNode(index: number, w: number, h: number): Node {
  let vx = randVelocity();
  let vy = randVelocity();
  while (Math.abs(vx) + Math.abs(vy) < 0.05) {
    vx = randVelocity();
    vy = randVelocity();
  }
  return {
    x: Math.random() * w,
    y: Math.random() * h,
    vx,
    vy,
    accent: index % 4 === 0,
  };
}

export function HeroConstellationBg() {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const container = canvas?.parentElement;
    if (!canvas || !container) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const nodes: Node[] = [];
    let w = 0;
    let h = 0;
    let rafId = 0;
    let inView = true;
    let pointerActive = false;
    let pointerX = 0;
    let pointerY = 0;

    const mq = window.matchMedia("(prefers-reduced-motion: reduce)");
    let reduced = mq.matches;

    const draw = (withPointer: boolean) => {
      ctx.clearRect(0, 0, w, h);
      ctx.lineWidth = 1;

      const n = nodes.length;
      for (let i = 0; i < n; i++) {
        const a = nodes[i];
        for (let j = i + 1; j < n; j++) {
          const b = nodes[j];
          const dx = a.x - b.x;
          const dy = a.y - b.y;
          const d2 = dx * dx + dy * dy;
          if (d2 >= LINK_DIST_SQ) continue;
          const alpha = 0.32 * (1 - Math.sqrt(d2) / LINK_DIST);
          ctx.strokeStyle =
            a.accent || b.accent
              ? `rgba(29, 78, 216, ${alpha})`
              : `rgba(148, 163, 184, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(a.x, a.y);
          ctx.lineTo(b.x, b.y);
          ctx.stroke();
        }
      }

      for (let i = 0; i < n; i++) {
        const node = nodes[i];
        ctx.fillStyle = node.accent
          ? "rgba(29, 78, 216, 0.72)"
          : "rgba(100, 116, 139, 0.45)";
        ctx.beginPath();
        ctx.arc(node.x, node.y, node.accent ? 2.6 : 1.7, 0, Math.PI * 2);
        ctx.fill();
      }

      if (withPointer && pointerActive) {
        for (let i = 0; i < n; i++) {
          const node = nodes[i];
          const dx = node.x - pointerX;
          const dy = node.y - pointerY;
          const d2 = dx * dx + dy * dy;
          if (d2 >= CURSOR_DIST_SQ) continue;
          const alpha = 0.55 * (1 - Math.sqrt(d2) / CURSOR_DIST);
          ctx.strokeStyle = `rgba(29, 78, 216, ${alpha})`;
          ctx.beginPath();
          ctx.moveTo(pointerX, pointerY);
          ctx.lineTo(node.x, node.y);
          ctx.stroke();
        }
      }
    };

    const step = () => {
      for (let i = 0; i < nodes.length; i++) {
        const node = nodes[i];
        node.x += node.vx;
        node.y += node.vy;
        if (node.x < 0) {
          node.x = 0;
          node.vx = -node.vx;
        } else if (node.x > w) {
          node.x = w;
          node.vx = -node.vx;
        }
        if (node.y < 0) {
          node.y = 0;
          node.vy = -node.vy;
        } else if (node.y > h) {
          node.y = h;
          node.vy = -node.vy;
        }
      }
    };

    const frame = () => {
      step();
      draw(true);
      rafId = requestAnimationFrame(frame);
    };

    const shouldRun = () => !reduced && inView && !document.hidden;

    const sync = () => {
      if (shouldRun()) {
        if (rafId === 0) rafId = requestAnimationFrame(frame);
      } else {
        if (rafId !== 0) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
        if (reduced && w > 0 && h > 0) draw(false);
      }
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const nw = rect.width;
      const nh = rect.height;
      if (nw <= 0 || nh <= 0) return;
      w = nw;
      h = nh;
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.round(w * dpr);
      canvas.height = Math.round(h * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      const count = Math.min(
        MAX_NODES,
        Math.max(MIN_NODES, Math.floor((w * h) / AREA_PER_NODE)),
      );
      if (nodes.length !== count) {
        nodes.length = 0;
        for (let i = 0; i < count; i++) nodes.push(createNode(i, w, h));
      } else {
        for (let i = 0; i < nodes.length; i++) {
          nodes[i].x = Math.min(Math.max(nodes[i].x, 0), w);
          nodes[i].y = Math.min(Math.max(nodes[i].y, 0), h);
        }
      }
      if (rafId === 0) draw(false);
      sync();
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      const rect = canvas.getBoundingClientRect();
      const x = e.clientX - rect.left;
      const y = e.clientY - rect.top;
      pointerActive = x >= 0 && y >= 0 && x <= rect.width && y <= rect.height;
      pointerX = x;
      pointerY = y;
    };
    const onPointerOut = () => {
      pointerActive = false;
    };
    const onVisibility = () => sync();
    const onMotionChange = (e: MediaQueryListEvent) => {
      reduced = e.matches;
      pointerActive = false;
      sync();
      if (!reduced && rafId === 0 && w > 0) draw(false);
    };

    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const io = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      if (!entry) return;
      inView = entry.isIntersecting;
      sync();
    });
    io.observe(container);

    window.addEventListener("pointermove", onPointerMove, { passive: true });
    document.documentElement.addEventListener("pointerleave", onPointerOut, {
      passive: true,
    });
    window.addEventListener("blur", onPointerOut, { passive: true });
    document.addEventListener("visibilitychange", onVisibility);
    mq.addEventListener("change", onMotionChange);

    return () => {
      if (rafId !== 0) cancelAnimationFrame(rafId);
      rafId = 0;
      ro.disconnect();
      io.disconnect();
      window.removeEventListener("pointermove", onPointerMove);
      document.documentElement.removeEventListener(
        "pointerleave",
        onPointerOut,
      );
      window.removeEventListener("blur", onPointerOut);
      document.removeEventListener("visibilitychange", onVisibility);
      mq.removeEventListener("change", onMotionChange);
    };
  }, []);

  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      <canvas ref={canvasRef} aria-hidden="true" className="block h-full w-full" />
      <div className="absolute inset-x-0 top-0 h-[680px] bg-[radial-gradient(ellipse_48%_45%_at_50%_45%,rgba(255,255,255,0.82)_0%,rgba(255,255,255,0)_100%)]" />
    </div>
  );
}
