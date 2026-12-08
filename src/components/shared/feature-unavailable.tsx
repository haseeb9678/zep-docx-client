import { ArrowUpRight, CircleDashed, FileWarning } from "lucide-react";
import Link from "next/link";
import type { LucideIcon } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { PageHeading } from "@/components/shared/page-heading";

export function FeatureUnavailable({
  title,
  icon: Icon,
  description,
  available,
}: {
  title: string;
  icon: LucideIcon;
  description: string;
  available: string[];
}) {
  return (
    <>
      <PageHeading
        eyebrow="Workspace preview"
        title={title}
        description={description}
        action={<Badge tone="warning"><CircleDashed size={12} /> Not connected</Badge>}
      />
      <Card className="overflow-hidden">
        <div className="grid min-h-[min(70vh,44rem)] gap-10 bg-[radial-gradient(ellipse_at_80%_0%,rgba(147,197,253,0.14),transparent_55%)] p-7 sm:p-12 lg:grid-cols-[1fr_0.85fr] lg:items-center lg:p-16">
          <div>
            <span className="grid size-14 place-items-center rounded-2xl bg-accent text-primary">
              <Icon size={25} />
            </span>
            <h2 className="mt-6 text-2xl font-semibold">This screen is a UI foundation</h2>
            <p className="mt-3 max-w-2xl text-base leading-7 text-muted-foreground">
              The current backend does not expose the data or actions needed for this feature. This client intentionally shows no fabricated records and cannot submit or sign documents here.
            </p>
            <Button className="mt-6" variant="outline" asChild>
              <Link href="/dashboard">Return to dashboard <ArrowUpRight size={15} /></Link>
            </Button>
          </div>
          <div className="rounded-2xl border bg-card/80 p-6 shadow-sm sm:p-7">
            <div className="flex items-center gap-3">
              <FileWarning size={18} className="text-warning" />
              <h3 className="text-base font-semibold">Connected server APIs</h3>
            </div>
            <ul className="mt-4 space-y-3">
              {available.map((item) => (
                <li key={item} className="flex items-start gap-3 text-base leading-6 text-muted-foreground">
                  <span className="mt-2 size-2 shrink-0 rounded-full bg-success" /> {item}
                </li>
              ))}
            </ul>
            <p className="mt-5 border-t pt-4 text-sm leading-6 text-muted-foreground">
              This view is informational and does not make a network request for unavailable features.
            </p>
          </div>
        </div>
      </Card>
    </>
  );
}
