import type { LucideIcon } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export function FieldAdornment({ icon: Icon, multiline, className, children }: {
  icon: LucideIcon;
  multiline?: boolean;
  className?: string;
  children: ReactNode;
}) {
  return (
    <span className={cn(
      "relative block min-w-0 [&>input]:ps-10 [&>select]:w-full [&>select]:ps-10 [&>textarea]:w-full [&>textarea]:ps-10",
      className,
    )}>
      <Icon aria-hidden="true" focusable="false" size={16} className={cn(
        "pointer-events-none absolute start-3.5 text-muted-foreground",
        multiline ? "top-3.5" : "top-1/2 -translate-y-1/2",
      )} />
      {children}
    </span>
  );
}
