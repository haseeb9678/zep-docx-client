import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

export function CircularProgress({
  label,
  size = 16,
  className,
}: {
  label: string;
  size?: number;
  className?: string;
}) {
  return (
    <span role="status" aria-label={label} className={cn("inline-flex shrink-0", className)}>
      <LoaderCircle size={size} aria-hidden="true" className="animate-spin motion-reduce:animate-none" />
    </span>
  );
}

export function LinearProgress({
  value,
  label,
  className,
}: {
  value: number;
  label: string;
  className?: string;
}) {
  const clampedValue = Math.min(100, Math.max(0, value));
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuemin={0}
      aria-valuemax={100}
      aria-valuenow={clampedValue}
      className={cn("h-2 overflow-hidden rounded-full bg-muted", className)}
    >
      <div
        className="h-full rounded-full bg-primary transition-[width]"
        style={{ width: `${clampedValue}%` }}
      />
    </div>
  );
}

export function IndeterminateProgress({ label }: { label: string }) {
  return (
    <div
      role="progressbar"
      aria-label={label}
      aria-valuetext="Loading"
      className="page-loading-progress"
    />
  );
}
