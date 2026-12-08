import { Check } from "lucide-react";

export function AuthSteps({ labels, current }: { labels: readonly string[]; current: number }) {
  return <ol aria-label="Authentication progress" className="mb-6 flex gap-2 sm:gap-3">
    {labels.map((label, index) => {
      const complete = index < current;
      const active = index === current;
      return <li key={label} aria-current={active ? "step" : undefined} className="min-w-0 flex-1">
        <span className={`mb-2.5 block h-1 rounded-full ${active || complete ? "bg-primary" : "bg-muted"}`} aria-hidden="true" />
        <span className={`flex items-center gap-1.5 text-xs leading-4 ${active ? "font-semibold text-primary" : "text-muted-foreground"}`}>
          <span className={`grid size-5 shrink-0 place-items-center rounded-full text-[.65rem] font-semibold ${active || complete ? "bg-accent text-primary" : "bg-muted"}`} aria-hidden="true">
            {complete ? <Check size={12} /> : index + 1}
          </span>
          <span>{label}<span className="sr-only">{complete ? ", completed" : ""}</span></span>
        </span>
      </li>;
    })}
  </ol>;
}
