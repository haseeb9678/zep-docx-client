import Link from "next/link";
import { ArrowLeft, FileQuestion } from "lucide-react";
import { SitePageShell } from "@/components/layouts/site-page-shell";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <SitePageShell>
      <div className="grid min-h-[60vh] w-full place-items-center px-[clamp(1rem,3vw,2.5rem)]">
        <div className="w-full max-w-xl text-center">
          <span className="mx-auto grid size-16 place-items-center rounded-2xl bg-accent text-primary">
            <FileQuestion size={28} />
          </span>
          <p className="mt-6 text-sm font-semibold uppercase tracking-[0.16em] text-primary">404 · Not found</p>
          <h1 className="mt-3 text-4xl font-semibold tracking-tight">This page isn’t here.</h1>
          <p className="mt-4 text-base leading-7 text-muted-foreground">
            The address may be outdated, or the page may not exist in this client.
          </p>
          <Button className="mt-7" variant="outline" asChild>
            <Link href="/"><ArrowLeft size={17} /> Back to home</Link>
          </Button>
        </div>
      </div>
    </SitePageShell>
  );
}
