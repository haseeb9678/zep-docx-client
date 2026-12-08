"use client";

import * as AvatarPrimitive from "@radix-ui/react-avatar";
import { cn, getInitials } from "@/lib/utils";

export function UserAvatar({
  firstName,
  lastName,
  avatarUrl,
  className,
}: {
  firstName?: string | null;
  lastName?: string | null;
  avatarUrl?: string | null;
  className?: string;
}) {
  return (
    <AvatarPrimitive.Root
      className={cn(
        "grid size-9 shrink-0 place-items-center overflow-hidden rounded-full bg-accent text-xs font-semibold text-primary",
        className,
      )}
    >
      <AvatarPrimitive.Image src={avatarUrl || undefined} alt="" className="size-full object-cover" />
      <AvatarPrimitive.Fallback>{getInitials(firstName, lastName)}</AvatarPrimitive.Fallback>
    </AvatarPrimitive.Root>
  );
}
