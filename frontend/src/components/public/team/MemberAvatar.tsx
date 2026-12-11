import Image from "next/image";

import { getInitials } from "@/components/public/projects/project-utils";
import { cn } from "@/lib/utils";
import type { TeamMember } from "@/types/models";

type AvatarSize = "sm" | "md" | "lg" | "xl";

const PX: Record<AvatarSize, number> = { sm: 40, md: 64, lg: 96, xl: 128 };

const SIZE_CLASS: Record<AvatarSize, string> = {
  sm: "size-10 text-sm",
  md: "size-16 text-lg",
  lg: "size-24 text-3xl",
  xl: "size-32 text-4xl",
};

export function MemberAvatar({
  member,
  size = "md",
  index = 0,
  className,
}: {
  member: Pick<TeamMember, "full_name" | "avatar_url">;
  size?: AvatarSize;
  index?: number;
  className?: string;
}) {
  const px = PX[size];

  if (member.avatar_url) {
    return (
      <Image
        src={member.avatar_url}
        alt={member.full_name}
        width={px}
        height={px}
        className={cn(SIZE_CLASS[size], "shrink-0 rounded-full object-cover", className)}
      />
    );
  }

  return (
    <div
      role="img"
      aria-label={member.full_name}
      className={cn(
        SIZE_CLASS[size],
        "flex shrink-0 items-center justify-center rounded-full font-semibold text-white",
        index % 2 === 0 ? "bg-[#1D4ED8]" : "bg-[#0F172A]",
        className,
      )}
    >
      <span aria-hidden="true">{getInitials(member.full_name)}</span>
    </div>
  );
}
