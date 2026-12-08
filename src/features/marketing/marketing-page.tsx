import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, Braces, FileCheck2, FileStack, Fingerprint, Layers3, LockKeyhole, Send, ShieldCheck, UsersRound } from "lucide-react";
import Link from "next/link";
import { MarketingFooter, MarketingHeader } from "@/components/layouts/marketing-shell";
import { Button } from "@/components/ui/button";
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from "@/components/ui/accordion";
import { ProductPreview } from "./product-preview";
import { MarketingInteractions, WorkspaceCta } from "./marketing-interactions";
import { ApiShowcase } from "./api-showcase";

const capabilities = [
  { icon: Layers3, title: "Place every field with precision", copy: "Add signatures, initials, dates and other fields where they belong on your PDF.", span: "md:col-span-2", illustration: "fields" },
  { icon: UsersRound, title: "Route signatures your way", copy: "Send to everyone at once or let each person sign in order.", span: "", illustration: "routing" },
  { icon: FileStack, title: "Reuse a proven setup", copy: "Save your document, fields and recipient roles as a template.", span: "", illustration: "templates" },
  { icon: FileCheck2, title: "Keep a clear record", copy: "Track recipient activity, preserve issued revisions and download the signed PDF with its audit certificate.", span: "md:col-span-2", illustration: "audit" },
] as const;

const security = [
  [LockKeyhole, "Protected access", "Account sessions and recipient-specific signing links restrict who can view or act."],
  [Fingerprint, "Document integrity", "Compare the SHA-256 checksum of a downloaded artifact with the issued record."],
  [ShieldCheck, "Preserved evidence", "Issued revisions and submitted signatures stay scoped to the agreement and its recipients."],
] as const;

const questions = [
  ["What can I upload?", "Each envelope uses one verified PDF source. You can prepare multiple pages and assign fields to multiple recipients."],
  ["Can signers complete an agreement on a phone?", "Yes. Invite recipients to a browser-based signing session where they can type, draw or upload their signature."],
  ["How does signing order work?", "Sequential routing invites required recipients in order. Parallel routing lets eligible recipients act at the same time."],
  ["What do I receive when signing finishes?", "Once finalization completes, authorized users can access the signed PDF and audit certificate for the issued revision."],
  ["Can I integrate my own application?", "Yes. The REST and GraphQL APIs expose envelope, recipient and document operations. Use a creator access token for protected calls."],
] as const;

function FeatureVisual({ name }: { name: string }) {
  if (name === "fields") return <div className="feature-mini flex flex-wrap items-center gap-2">
    {["Signature", "Initials", "Date signed", "Name"].map((label) => <span key={label} className="rounded-md border border-dashed border-primary/35 bg-accent px-2.5 py-2 text-xs font-medium text-primary">{label}</span>)}</div>;
  if (name === "routing") return <div className="feature-mini flex items-center gap-2">
    <span className="rounded-full bg-accent px-2.5 py-1.5 text-xs font-semibold text-primary">Maya</span><ArrowRight size={14} className="text-muted-foreground" /><span className="rounded-full border bg-card px-2.5 py-1.5 text-xs">Eli</span></div>;
  if (name === "templates") return <div className="feature-mini flex items-center gap-2 text-xs text-muted-foreground"><FileStack size={16} className="text-primary" /><span>Internship agreement</span><span className="ml-auto text-success">Ready</span></div>;
  return <div className="feature-mini flex flex-wrap items-center gap-2 text-xs"><BadgeCheck size={17} className="text-success" /><span className="font-semibold">Audit certificate</span><span className="rounded-full bg-success/10 px-2 py-1 font-medium text-success">Evidence recorded</span></div>;
}

export function MarketingPage() {
  return <>
    <MarketingHeader />
    <main id="main-content">
      <section id="product" className="hero-surface">
        <div className="site-width relative grid items-center gap-10 py-12 sm:py-16 lg:grid-cols-[.9fr_1.1fr] lg:gap-11 lg:py-22">
          <div className="min-w-0">
            <p className="hero-label"><span /> Electronic signatures, made clear</p>
            <h1 className="hero-title">Create, send and sign <span>with confidence.</span></h1>
            <p className="mt-5 max-w-[31rem] text-base leading-7 text-muted-foreground sm:text-lg sm:leading-8">Prepare PDFs, route signatures and track every agreement through completion in one workspace.</p>
            <div className="mt-7 flex flex-wrap gap-3">
              <WorkspaceCta />
              <Button variant="outline" size="lg" asChild><a href="#demo">Explore demo <ArrowDown size={16} /></a></Button>
            </div>
            <div className="mt-7 flex flex-wrap gap-x-5 gap-y-2 text-xs text-muted-foreground">
              <span className="flex items-center gap-1.5"><ShieldCheck size={15} className="text-success" /> Protected signing links</span>
              <span className="flex items-center gap-1.5"><BadgeCheck size={15} className="text-success" /> Downloadable audit evidence</span>
            </div>
          </div>
          <ProductPreview />
        </div>
      </section>
      <section id="features" className="section-pad bg-card">
        <div className="site-width">
          <header className="mb-7 max-w-2xl">
            <p className="section-label">The workspace</p>
            <h2 className="section-title">A clear path from PDF to signed.</h2>
            <p className="section-copy">Everything you need to prepare an agreement, collect signatures and find the completed record.</p>
          </header>
          <div className="grid gap-3 md:grid-cols-3">
            {capabilities.map(({ icon: Icon, title, copy, span, illustration }) => <article key={title} className={`feature-card ${span}`}>
              <span className="preview-icon grid size-10 place-items-center rounded-xl"><Icon size={20} /></span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight">{title}</h3><p className="mt-1.5 max-w-lg text-sm leading-6 text-muted-foreground">{copy}</p>
              <FeatureVisual name={illustration} />
            </article>)}
          </div>
        </div>
      </section>
      <MarketingInteractions />
      <section id="security" className="section-pad border-y bg-card">
        <div className="site-width">
          <p className="section-label">Security and evidence</p><h2 className="section-title">Know who signed and what they signed.</h2>
          <div className="mt-7 grid gap-3 md:grid-cols-3">{security.map(([Icon, title, copy]) => <article key={title} className="feature-card">
            <span className="preview-icon grid size-10 place-items-center rounded-xl"><Icon size={19} /></span>
            <h3 className="mt-4 text-lg font-semibold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted-foreground">{copy}</p>
          </article>)}</div>
        </div>
      </section>
      <section id="developers" className="section-pad">
        <div className="site-width grid min-w-0 items-center gap-7 xl:grid-cols-[.6fr_1.4fr]">
          <div className="min-w-0"><span className="preview-icon grid size-11 place-items-center rounded-xl"><Braces size={20} /></span>
            <h2 className="section-title mt-4">Build signing into your product.</h2>
            <p className="section-copy">Create envelopes, configure recipients and read signing status through the same REST and GraphQL APIs as the workspace.</p>
            <Button variant="outline" asChild className="mt-4"><Link href="/developers">API documentation <ArrowUpRight size={15} /></Link></Button>
          </div><ApiShowcase />
        </div>
      </section>
      <section id="faq" className="section-pad border-t bg-card">
        <div className="site-width grid gap-6 lg:grid-cols-[.65fr_1.35fr]">
          <div><p className="section-label">FAQ</p><h2 className="section-title">Before you send.</h2></div>
          <Accordion type="single" collapsible className="divide-y rounded-xl border bg-background">
            {questions.map(([question, answer]) => <AccordionItem key={question} value={question}><AccordionTrigger>{question}</AccordionTrigger><AccordionContent>{answer}</AccordionContent></AccordionItem>)}
          </Accordion>
        </div>
      </section>
      <section className="site-width py-12 sm:py-16">
        <div className="site-cta flex flex-wrap items-center justify-between gap-5 rounded-2xl px-5 py-8 text-white sm:px-9 sm:py-10">
          <div><Send size={22} className="mb-3 text-indigo-200" /><h2 className="text-2xl font-semibold tracking-tight sm:text-3xl">Send your next agreement.</h2><p className="mt-2 text-sm text-slate-300">Start with a PDF or reuse a template from your workspace.</p></div>
          <WorkspaceCta />
        </div>
      </section>
    </main>
    <MarketingFooter />
  </>;
}

