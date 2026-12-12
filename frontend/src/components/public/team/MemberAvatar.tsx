import Image from "next/image";

import { getInitials } from "@/components/public/projects/project-utils";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/models";
import { safeHttpUrl } from "./social-links";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const PX: Record<AvatarSize, number> = { sm: 40, md: 64, lg: 96, xl: 128 };

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: "size-10 text-sm",
  md: "size-16 text-lg",
  lg: "size-24 text-3xl",
  xl: "size-32 text-4xl",
};

const BG_COLORS = ["bg-[#1D4ED8]", "bg-[#0F172A]"] as const;

function hashSeed(seed: string): number {
  let h = 0;
  for (let i = 0; i < seed.length; i++) {
    h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return h;
}

export function avatarBgClass(seed: string | undefined, index: number): string {
  const i = seed !== undefined ? hashSeed(seed) : index;
  return BG_COLORS[i % BG_COLORS.length];
}

export function MemberAvatar({
  member,
  size = "md",
  index = 0,
  seed,
  className,
}: {
  member: Pick<TeamMember, "full_name" | "avatar_url">;
  size?: AvatarSize;
  index?: number;
  seed?: string;
  className?: string;
}) {
  const px = PX[size];
  const src = safeHttpUrl(member.avatar_url);

  if (src !== null) {
    return (
      <div
        className={cn(
          SIZE_CLASS[size],
          "shrink-0 overflow-hidden rounded-full",
          className,
        )}
      >
        <Image
          src={src}
          alt={member.full_name}
          width={px}
          height={px}
          className="rounded-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      role="img"
      aria-label={member.full_name}
      className={cn(
        SIZE_CLASS[size],
        "flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        avatarBgClass(seed, index),
        className,
      )}
    >
      <span aria-hidden="true">{getInitials(member.full_name)}</span>
    </div>
  );
}
