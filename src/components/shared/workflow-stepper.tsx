import { Check } from "lucide-react";
import { cn } from "@/lib/utils";

export function WorkflowStepper({ labels, activeIndex, label, className }: {
  labels: readonly string[];
  activeIndex: number;
  label: string;
  className?: string;
}) {
  return (
    <ol aria-label={label} className={cn("mx-auto flex w-full max-w-lg items-start", className)}>
      {labels.map((text, index) => {
        const complete = index < activeIndex;
        const active = index === activeIndex;
        return (
          <li key={text} aria-current={active ? "step" : undefined}
            className="relative flex min-w-0 flex-1 flex-col items-center gap-2 px-1 text-center">
            {index < labels.length - 1 && <span aria-hidden="true" className={cn(
              "absolute left-[calc(50%+1.25rem)] top-4 w-[calc(100%-2.5rem)] border-t border-dashed",
              complete ? "border-success/60" : "border-border",
            )} />}
            <span className={cn(
              "grid size-8 place-items-center rounded-full text-xs font-semibold",
              complete ? "bg-success/15 text-success" : active ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground",
            )}>
              {complete ? <Check size={15} aria-hidden="true" /> : index + 1}
            </span>
            <span className={cn("text-[11px] font-medium leading-tight sm:text-xs", active ? "text-primary" : "text-muted-foreground")}>
              {text}
            </span>
          </li>
        );
      })}
    </ol>
  );
}
