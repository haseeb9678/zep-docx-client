"use client";

import { AlertCircle, RefreshCw } from "lucide-react";
import { SitePageShell } from "@/components/layouts/site-page-shell";
import { Button } from "@/components/ui/button";

export default function GlobalError({
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <SitePageShell>
      <div className="grid min-h-[60vh] w-full place-items-center px-[clamp(1rem,3vw,2.5rem)]">
        <div className="w-full max-w-xl rounded-[1.75rem] border bg-card p-8 text-center shadow-sm sm:p-12">
          <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-destructive/10 text-destructive">
            <AlertCircle size={26} />
          </span>
          <h1 className="mt-5 text-2xl font-semibold">This page could not load</h1>
          <p className="mt-3 text-base leading-7 text-muted-foreground">
            Something went wrong while rendering this page. Try again.
          </p>
          <Button className="mt-6" onClick={reset}>
            <RefreshCw size={17} /> Retry
          </Button>
        </div>
      </div>
    </SitePageShell>
  );
}
