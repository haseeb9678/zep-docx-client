import Link from "next/link";
import { cn } from "@/lib/utils";

export function BrandMark({ className }: { className?: string }) {
  return <svg viewBox="0 0 48 48" aria-hidden="true" className={cn("brand-mark size-9 shrink-0", className)}>
    <path d="M14 14h14l6 6v15H14z" fill="#b9caff" opacity=".55" />
    <path d="M12 11h15l6 6v16H12z" fill="white" />
    <path d="M27 11v6h6" fill="#aec5ff" />
    <path d="m16 26 4-4 2 6 3-3 2 1h3" fill="none" stroke="#3554db" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" />
  </svg>;
}

export function Brand({ light = false, compact = false, href = "/", className }: {
  light?: boolean; compact?: boolean; href?: string; className?: string;
}) {
  return <Link href={href} aria-label="Zep docx" className={cn("inline-flex w-fit items-center gap-2.5 whitespace-nowrap", className)}>
    <BrandMark />
    {!compact && <span className={cn("brand-wordmark text-[1.15rem] font-bold tracking-[-.05em]", light && "text-white")}>Zep <span className={light ? "text-indigo-200" : "text-primary"}>docx</span></span>}
  </Link>;
}

