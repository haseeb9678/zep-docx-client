import type { LucideIcon } from "lucide-react";
import type { InputHTMLAttributes } from "react";
import { FieldAdornment } from "@/components/ui/field-adornment";
import { cn } from "@/lib/utils";

export function Input({ className, type, icon, ...props }: InputHTMLAttributes<HTMLInputElement> & { icon?: LucideIcon }) {
  const input = (
    <input
      type={type}
      className={cn(
        "flex h-12 w-full rounded-xl border border-input bg-card px-4 py-2 text-base text-foreground shadow-sm outline-none transition placeholder:text-muted-foreground focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-50",
        className,
      )}
      {...props}
    />
  );

  return icon ? <FieldAdornment icon={icon}>{input}</FieldAdornment> : input;
}
