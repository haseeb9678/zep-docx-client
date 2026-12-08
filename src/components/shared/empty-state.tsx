import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";

export function EmptyState({
  icon: Icon,
  title,
  description,
  action,
}: {
  icon: LucideIcon;
  title: string;
  description: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-dashed bg-card px-6 py-14 text-center">
      <span className="mb-5 grid size-14 place-items-center rounded-2xl bg-accent text-primary">
        <Icon size={24} />
      </span>
      <h2 className="text-lg font-semibold">{title}</h2>
      <p className="mt-3 max-w-xl text-base leading-7 text-muted-foreground">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}
