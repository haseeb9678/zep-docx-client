import { cn } from "@/lib/utils";

export function RequiredMark({ className }: { className?: string }) {
  return <span aria-hidden="true" className={cn("ml-1 font-semibold text-destructive", className)}>*</span>;
}
