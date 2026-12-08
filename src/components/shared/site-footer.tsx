"use client";

import { ArrowUpRight, FileSignature, ShieldCheck } from "lucide-react";
import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="border-t bg-card">
      <div className="grid w-full gap-9 px-[clamp(1.25rem,4vw,4rem)] py-10 md:grid-cols-[1.4fr_0.8fr_0.8fr] md:py-12">
        <div>
          <Link href="/" className="inline-flex items-center gap-3" aria-label="Zep Docx home">
            <span className="grid size-11 place-items-center rounded-2xl bg-primary text-primary-foreground shadow-sm">
              <FileSignature size={21} aria-hidden="true" />
            </span>
            <span className="text-lg font-bold tracking-tight">
              Zep <span className="text-primary">Docx</span>
            </span>
          </Link>
          <p className="mt-4 max-w-xl text-sm leading-6 text-muted-foreground">
            A replaceable frontend sample. Connected workflows use server API contracts; unsupported operations are disclosed rather than fabricated.
          </p>
          <span className="mt-4 inline-flex items-center gap-2 rounded-full bg-success/10 px-3 py-1.5 text-sm font-medium text-success">
            <ShieldCheck size={15} aria-hidden="true" /> Workflows use server APIs
          </span>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Explore</h2>
          <nav aria-label="Footer product links" className="mt-3 flex flex-col items-start gap-2.5 text-sm text-muted-foreground">
            <Link href="/" className="hover:text-foreground">Product overview</Link>
            <Link href="/dashboard" className="hover:text-foreground">Workspace preview</Link>
          </nav>
        </div>
        <div>
          <h2 className="text-sm font-semibold">Your account</h2>
          <nav aria-label="Footer account links" className="mt-3 flex flex-col items-start gap-2.5 text-sm text-muted-foreground">
            <Link href="/login" className="hover:text-foreground">Sign in</Link>
            <Link href="/signup" className="hover:text-foreground">Create an account</Link>
          </nav>
        </div>
      </div>
      <div className="flex w-full flex-col gap-2 border-t px-[clamp(1.25rem,4vw,4rem)] py-4 text-sm text-muted-foreground sm:flex-row sm:items-center sm:justify-between">
        <p>Zep Docx Development Client</p>
        <Link href="/" className="inline-flex items-center gap-1 font-medium hover:text-foreground">
          Back to overview <ArrowUpRight size={14} aria-hidden="true" />
        </Link>
      </div>
    </footer>
  );
}
