"use client";

import {
  ArrowDown,
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  FileCheck2,
  FileSignature,
  Files,
  Fingerprint,
  LockKeyhole,
  PenLine,
  ShieldCheck,
  Workflow,
} from "lucide-react";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/layouts/marketing-shell";
import { Reveal } from "@/components/shared/reveal";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";

const workflows = [
  {
    number: "01",
    title: "Prepare a PDF",
    description: "Upload one verified PDF source, then add recipients and place fields on its pages.",
    icon: Files,
  },
  {
    number: "02",
    title: "Route the agreement",
    description: "Choose sequential or parallel signing and review the configuration before issuing a revision.",
    icon: Workflow,
  },
  {
    number: "03",
    title: "Collect evidence",
    description: "Recipients use a restricted signing session to review, consent, complete fields and submit.",
    icon: PenLine,
  },
  {
    number: "04",
    title: "Access finalized files",
    description: "After completion, authorized users can access the generated signed PDF and audit certificate.",
    icon: FileCheck2,
  },
];

const capabilities = [
  {
    icon: Fingerprint,
    title: "Account security",
    description: "Cookie-backed refresh sessions, email verification, password recovery and session controls.",
  },
  {
    icon: Files,
    title: "PDF workflows",
    description: "One active source PDF per envelope, multiple pages, recipient roles and normalized field placement.",
  },
  {
    icon: Workflow,
    title: "Sequential or parallel",
    description: "Set a signing mode and participant order using the envelope configuration APIs.",
  },
  {
    icon: BadgeCheck,
    title: "Revision evidence",
    description: "Issued revisions preserve their configuration and recipient evidence as the working draft changes.",
  },
  {
    icon: ShieldCheck,
    title: "Completion artifacts",
    description: "Finalization exposes short-lived authorized download links and a SHA-256 integrity check.",
  },
  {
    icon: LockKeyhole,
    title: "Replaceable client",
    description: "The Next.js app is a reference client. Backend contracts do not depend on this frontend framework.",
  },
];

const questions = [
  {
    question: "Is this a production signing service?",
    answer: "This is a reference client for the Zep Docx backend. Availability depends on server configuration, email delivery and object-storage setup.",
  },
  {
    question: "Does the audit certificate provide a digital certificate signature?",
    answer: "No. The generated audit certificate summarizes workflow evidence; it is not an X.509 certificate or a CMS/PAdES digital signature.",
  },
  {
    question: "Can I use a different frontend?",
    answer: "Yes. The backend exposes independent GraphQL and REST contracts. This Next.js project is a sample client, not a backend dependency.",
  },
  {
    question: "Does this product claim a compliance certification?",
    answer: "No compliance certification or legal conclusion is claimed by this reference experience.",
  },
];

function ProductPreview() {
  return (
    <div className="relative mx-auto w-full max-w-[620px]">
      <div className="overflow-hidden rounded-[1.65rem] border bg-card shadow-[0_32px_90px_-50px_rgba(0,0,0,0.22)]">
        <div className="flex items-center justify-between border-b px-5 py-4">
          <div className="flex items-center gap-3">
            <span className="grid size-9 place-items-center rounded-xl bg-accent text-primary">
              <FileSignature size={18} />
            </span>
            <div>
              <p className="text-sm font-semibold">Agreement workspace</p>
              <p className="text-xs text-muted-foreground">Illustrative interface</p>
            </div>
          </div>
          <Badge tone="muted">Preview</Badge>
        </div>
        <div className="grid gap-4 bg-muted/50 p-4 sm:grid-cols-[minmax(0,1fr)_190px]">
          <div className="min-h-[350px] rounded-xl border bg-background p-6 shadow-sm">
            <div className="flex items-start justify-between gap-5">
              <div>
                <div className="h-2 w-24 rounded bg-primary/30" />
                <div className="mt-3 h-2 w-40 rounded bg-muted" />
              </div>
              <span className="text-xs text-muted-foreground">PDF page</span>
            </div>
            <div className="mt-9 space-y-3">
              <div className="h-1.5 w-full rounded bg-muted" />
              <div className="h-1.5 w-[94%] rounded bg-muted" />
              <div className="h-1.5 w-[88%] rounded bg-muted" />
              <div className="h-1.5 w-[76%] rounded bg-muted" />
            </div>
            <div className="mt-9 rounded-lg border border-dashed border-primary/50 bg-accent/50 p-3">
              <p className="text-xs font-semibold text-primary">Signature field</p>
              <div className="mt-4 h-px bg-primary/30" />
            </div>
            <div className="mt-5 space-y-3">
              <div className="h-1.5 w-full rounded bg-muted" />
              <div className="h-1.5 w-3/4 rounded bg-muted" />
            </div>
          </div>
          <aside className="rounded-xl border bg-background p-4">
            <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Preparation</p>
            {["PDF", "Recipients", "Fields", "Review"].map((item, index) => (
              <div key={item} className="mt-3 flex items-center gap-3 rounded-lg border px-3 py-2.5">
                <span className={`grid size-6 place-items-center rounded-full text-xs font-semibold ${
                  index === 0 ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"
                }`}>
                  {index + 1}
                </span>
                <span className="text-sm font-medium">{item}</span>
              </div>
            ))}
            <p className="mt-4 text-xs leading-5 text-muted-foreground">
              This illustration contains no real envelope, recipient or document data.
            </p>
          </aside>
        </div>
      </div>
    </div>
  );
}

export function MarketingPage() {
  return (
    <div className="overflow-hidden">
      <MarketingHeader />
      <main id="main-content">
        <section id="product" className="relative isolate">
          <div className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[680px] bg-[radial-gradient(ellipse_at_55%_0%,rgba(147,197,253,0.18),transparent_58%)]" />
          <div className="grid w-full items-center gap-14 px-[clamp(1.25rem,4vw,4rem)] pb-20 pt-16 sm:pt-24 lg:grid-cols-[0.88fr_1.12fr] lg:gap-10 lg:pb-28">
            <div>
              <Badge className="gap-2 px-3 py-1.5 text-xs">
                <FileSignature size={13} /> Zep Docx reference client
              </Badge>
              <h1 className="mt-7 max-w-2xl text-4xl font-semibold leading-[1.08] tracking-[-0.045em] sm:text-5xl lg:text-[3.8rem]">
                Electronic agreements, with a clearer workflow.
              </h1>
              <p className="mt-6 max-w-xl text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">
                Prepare PDF-based agreements, route them to recipients and follow revision-aware signing and finalization through the Zep Docx API.
              </p>
              <div className="mt-8 flex flex-wrap gap-3">
                <Button size="lg" asChild>
                  <Link href="/signup">Create an account <ArrowUpRight size={17} /></Link>
                </Button>
                <Button variant="outline" size="lg" asChild>
                  <a href="#how-it-works">See how it works <ArrowDown size={16} /></a>
                </Button>
              </div>
              <p className="mt-6 max-w-xl text-xs leading-5 text-muted-foreground">
                The Next.js app is replaceable. It does not define or constrain the backend architecture.
              </p>
            </div>
            <ProductPreview />
          </div>
        </section>

        <section id="features" className="border-y bg-card/70 px-[clamp(1.25rem,4vw,4rem)] py-20 lg:py-24">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Platform capabilities</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">Designed around the agreement lifecycle</h2>
              <p className="mt-4 text-base leading-7 text-muted-foreground">
                These workflows are backed by server APIs. Availability in this sample depends on the configured services and authorization.
              </p>
            </div>
          </Reveal>
          <div className="mx-auto mt-11 grid max-w-7xl gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {capabilities.map((feature, index) => {
              const Icon = feature.icon;
              return (
                <Reveal key={feature.title} delay={index * 0.035}>
                  <article className="h-full rounded-2xl border bg-background p-6 transition hover:border-primary/30 hover:shadow-md">
                    <span className="grid size-10 place-items-center rounded-xl bg-accent text-primary">
                      <Icon size={19} />
                    </span>
                    <h3 className="mt-4 text-base font-semibold">{feature.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{feature.description}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="how-it-works" className="px-[clamp(1.25rem,4vw,4rem)] py-20 lg:py-24">
          <Reveal>
            <div className="mx-auto max-w-3xl text-center">
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">How it works</p>
              <h2 className="mt-4 text-3xl font-semibold tracking-tight sm:text-4xl">From source PDF to completed revision</h2>
            </div>
          </Reveal>
          <div className="mx-auto mt-11 grid max-w-7xl gap-4 md:grid-cols-2 xl:grid-cols-4">
            {workflows.map((step, index) => {
              const Icon = step.icon;
              return (
                <Reveal key={step.number} delay={index * 0.04}>
                  <article className="h-full rounded-2xl border bg-card p-6">
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-bold text-primary">{step.number}</span>
                      <Icon size={19} className="text-muted-foreground" />
                    </div>
                    <h3 className="mt-7 text-lg font-semibold">{step.title}</h3>
                    <p className="mt-2 text-sm leading-6 text-muted-foreground">{step.description}</p>
                  </article>
                </Reveal>
              );
            })}
          </div>
        </section>

        <section id="security" className="border-y bg-muted/40 px-[clamp(1.25rem,4vw,4rem)] py-16">
          <div className="mx-auto grid max-w-7xl gap-8 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">Evidence and access</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Transparent workflow, accurate claims</h2>
              <p className="mt-3 max-w-3xl text-sm leading-6 text-muted-foreground">
                Zep Docx provides electronic-signature workflow evidence and downloadable artifacts. The audit certificate is an evidence summary, not an X.509 certificate, CMS/PAdES signature, or compliance certification.
              </p>
            </div>
            <Button variant="outline" asChild>
              <Link href="/login">Sign in to your workspace <ArrowRight size={16} /></Link>
            </Button>
          </div>
        </section>

        <section id="developer" className="px-[clamp(1.25rem,4vw,4rem)] py-20 lg:py-24">
          <div className="mx-auto grid max-w-7xl gap-8 rounded-[1.75rem] border bg-card p-7 sm:p-10 lg:grid-cols-[1fr_auto] lg:items-center">
            <div>
              <p className="text-sm font-semibold uppercase tracking-[0.16em] text-primary">For developers</p>
              <h2 className="mt-3 text-2xl font-semibold tracking-tight sm:text-3xl">Use the backend from any client</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-muted-foreground">
                The server exposes framework-independent GraphQL and REST APIs. This frontend demonstrates the contracts without making the backend dependent on Next.js.
              </p>
            </div>
            <Button asChild>
              <Link href="/signup">Explore the workspace <ArrowRight size={16} /></Link>
            </Button>
          </div>
        </section>

        <section id="faq" className="border-t bg-card/50 px-[clamp(1.25rem,4vw,4rem)] py-20">
          <div className="mx-auto max-w-3xl">
            <h2 className="text-center text-3xl font-semibold tracking-tight">Frequently asked questions</h2>
            <div className="mt-9 divide-y rounded-2xl border bg-background px-5">
              {questions.map((item) => (
                <details key={item.question} className="group py-5">
                  <summary className="cursor-pointer list-none text-sm font-semibold focus-visible:outline-2 focus-visible:outline-ring">
                    <span className="flex items-center justify-between gap-4">
                      {item.question}
                      <ArrowDown size={16} className="shrink-0 text-muted-foreground transition group-open:rotate-180" />
                    </span>
                  </summary>
                  <p className="mt-3 pr-7 text-sm leading-6 text-muted-foreground">{item.answer}</p>
                </details>
              ))}
            </div>
          </div>
        </section>

        <section className="px-[clamp(1.25rem,4vw,4rem)] pb-20">
          <div className="mx-auto flex max-w-7xl flex-col gap-6 rounded-[1.75rem] bg-primary px-7 py-9 text-primary-foreground sm:flex-row sm:items-center sm:justify-between sm:px-10">
            <div>
              <h2 className="text-2xl font-semibold">Ready to explore the reference client?</h2>
              <p className="mt-2 max-w-xl text-sm leading-6 text-primary-foreground/80">
                Sign in to work with the APIs enabled for your environment.
              </p>
            </div>
            <Button variant="outline" className="border-primary-foreground/30 bg-transparent text-primary-foreground hover:bg-primary-foreground/10" asChild>
              <Link href="/signup">Get started <ArrowUpRight size={16} /></Link>
            </Button>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
