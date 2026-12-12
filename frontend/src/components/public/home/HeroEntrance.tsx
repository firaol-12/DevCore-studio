"use client";

import type { ReactNode } from "react";

import { StaggerGroup, StaggerItem } from "./motion";

export function HeroEntrance({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <StaggerGroup className={className} inView={false} stagger={0.08}>
      {children}
    </StaggerGroup>
  );
}

export function HeroEntranceItem({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <StaggerItem className={className} y={16}>
      {children}
    </StaggerItem>
  );
}
