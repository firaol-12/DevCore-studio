"use client";

import type { ReactNode } from "react";
import {
  MotionConfig,
  motion,
  useReducedMotion,
  type Variants,
} from "framer-motion";

export const EASE_OUT_EXPO: [number, number, number, number] = [
  0.22, 1, 0.36, 1,
];

const VISIBLE_TRANSITION = { duration: 0.5, ease: EASE_OUT_EXPO };

export function MotionProvider({ children }: { children: ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>;
}

function buildItemVariants(
  y: number,
  scale: number | undefined,
  reduceMotion: boolean,
): Variants {
  return {
    hidden: reduceMotion
      ? { opacity: 1, y: 0, scale: 1 }
      : scale === undefined
        ? { opacity: 0, y }
        : { opacity: 0, y, scale },
    visible: {
      opacity: 1,
      y: 0,
      scale: 1,
      transition: VISIBLE_TRANSITION,
    },
  };
}

export function StaggerGroup({
  children,
  className,
  as = "div",
  stagger = 0.08,
  delay = 0,
  inView = true,
  amount = 0.25,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "ul" | "ol";
  stagger?: number;
  delay?: number;
  inView?: boolean;
  amount?: number;
}) {
  const variants: Variants = {
    hidden: {},
    visible: { transition: { staggerChildren: stagger, delayChildren: delay } },
  };
  const triggerProps = inView
    ? {
        initial: "hidden",
        whileInView: "visible",
        viewport: { once: true, amount },
      }
    : { initial: "hidden", animate: "visible" };

  if (as === "ul") {
    return (
      <motion.ul className={className} variants={variants} {...triggerProps}>
        {children}
      </motion.ul>
    );
  }
  if (as === "ol") {
    return (
      <motion.ol className={className} variants={variants} {...triggerProps}>
        {children}
      </motion.ol>
    );
  }
  return (
    <motion.div className={className} variants={variants} {...triggerProps}>
      {children}
    </motion.div>
  );
}

export function StaggerItem({
  children,
  className,
  as = "div",
  y = 16,
  scale,
}: {
  children: ReactNode;
  className?: string;
  as?: "div" | "li";
  y?: number;
  scale?: number;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const variants = buildItemVariants(y, scale, reduceMotion);

  if (as === "li") {
    return (
      <motion.li className={className} variants={variants}>
        {children}
      </motion.li>
    );
  }
  return (
    <motion.div className={className} variants={variants}>
      {children}
    </motion.div>
  );
}

export function Reveal({
  children,
  className,
  y = 16,
  scale,
  delay = 0,
  amount = 0.25,
}: {
  children: ReactNode;
  className?: string;
  y?: number;
  scale?: number;
  delay?: number;
  amount?: number;
}) {
  const reduceMotion = useReducedMotion() ?? false;
  const variants = buildItemVariants(y, scale, reduceMotion);
  const visible = variants.visible;

  return (
    <motion.div
      className={className}
      variants={{
        hidden: variants.hidden,
        visible:
          typeof visible === "object" && !Array.isArray(visible)
            ? { ...visible, transition: { ...VISIBLE_TRANSITION, delay } }
            : visible,
      }}
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
    >
      {children}
    </motion.div>
  );
}
