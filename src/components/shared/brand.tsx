"use client";

import Link from "next/link";
import { FileSignature } from "lucide-react";
import { cn } from "@/lib/utils";

export function Brand({
  light = false,
  compact = false,
  href = "/",
  className,
}: {
  light?: boolean;
  compact?: boolean;
  href?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("inline-flex items-center gap-2.5", className)}
      aria-label="Zep Docx home"
    >
      <span className="grid size-10 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <FileSignature size={21} strokeWidth={2.2} />
      </span>
      {!compact && (
        <span className={cn("text-base font-bold tracking-tight", light && "text-white")}>
          Zep <span className={cn(light ? "text-white/75" : "text-primary")}>Docx</span>
        </span>
      )}
    </Link>
  );
}
