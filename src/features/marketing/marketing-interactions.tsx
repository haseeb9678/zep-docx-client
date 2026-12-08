"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Check, FileCheck2, FileText, PenLine, Send, Upload, UsersRound } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useAuthStore } from "@/stores/auth-store";
import { SamplePaper } from "./product-preview";

const Demo = dynamic(() => import("./demo-workspace"), { loading: () => <p role="status" className="p-6 text-sm">Loading demo…</p> });
const workflow = [
  [Upload, "Upload", "Start with a source PDF."],
  [UsersRound, "Add recipients", "Choose signers, approvers and copies."],
  [PenLine, "Place fields", "Assign each field to the right person."],
  [Send, "Review and send", "Validate the draft and issue the agreement."],
  [Check, "Track progress", "See who has completed their step."],
  [FileCheck2, "Download", "Access the signed PDF and audit certificate."],
] as const;
const cases = [
  ["Human resources", "Internship agreement", "Route offers and onboarding paperwork to candidates and your hiring team."],
  ["Legal", "Non-disclosure agreement", "Use a repeatable signing workflow for confidentiality and service agreements."],
  ["Sales", "Service contract", "Send customer agreements and track who still needs to sign."],
  ["Operations", "Business agreement", "Coordinate approvals and signatures across a team."],
  ["Education", "Consent form", "Collect consent and preserve a record of the completed form."],
  ["Freelancers", "Service contract", "Reuse a scope-of-work template for new clients."],
  ["Small businesses", "Offer letter", "Keep hiring paperwork and completed agreements organized."],
  ["Developers", "Employment agreement", "Integrate envelope preparation and signing status with your application."],
] as const;
const samples = [
  ["Employment agreement", "Hiring"], ["Internship agreement", "Hiring"], ["Non-disclosure agreement", "Legal"],
  ["Service contract", "Client work"], ["Offer letter", "Hiring"], ["Business agreement", "Operations"], ["Consent form", "Consent"],
] as const;

export function WorkspaceCta() {
  const authorized = useAuthStore((state) => state.status === "authenticated");
  return <Button size="lg" className="gradient-action" asChild>
    <Link href={authorized ? "/dashboard" : "/signup"}>{authorized ? "Open workspace" : "Get started"}<ArrowRight size={17} /></Link>
  </Button>;
}

export function MarketingInteractions() {
  const [demo, setDemo] = useState(false);
  const [step, setStep] = useState(0);
  const [sample, setSample] = useState<string | null>(null);
  return <>
    <section id="demo" className="section-pad border-y">
      <div className="site-width">
        <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
          <div><p className="section-label">Interactive demo</p><h2 className="section-title">Try an agreement from start to finish.</h2>
            <p className="section-copy">Practice the workflow with a sample agreement and fictional recipients.</p></div>
        </div>
        {demo ? <Demo /> : <div className="demo-launch rounded-2xl border p-5 sm:p-8">
          <ol className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6" aria-label="Agreement workflow">
            {workflow.map(([Icon, label], index) => <li key={label}><button type="button" aria-pressed={step === index} onClick={() => setStep(index)} className="workflow-step">
              <Icon size={19} /><span>{label}</span></button></li>)}
          </ol>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-4 border-t pt-5">
            <p aria-live="polite" className="text-sm text-muted-foreground">{workflow[step][2]}</p>
            <Button className="gradient-action" onClick={() => setDemo(true)}>Launch demo <ArrowRight size={16} /></Button>
          </div>
        </div>}
      </div>
    </section>
    <section id="solutions" className="section-pad bg-card"><div className="landing-width text-center">
      <p className="section-label">Use cases</p><h2 className="section-title mx-auto max-w-3xl">A workflow for the documents you send.</h2>
      <Tabs defaultValue={cases[0][0]} className="mt-6">
        <TabsList aria-label="Workflows by team" className="mx-auto w-fit max-w-full justify-center rounded-2xl">{cases.map(([name]) => <TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}</TabsList>
        {cases.map(([name, label, copy]) => <TabsContent key={name} value={name} className="use-case-panel mx-auto mt-4 max-w-3xl rounded-2xl border px-5 py-7 sm:p-9">
          <span className="preview-icon mx-auto grid size-12 place-items-center rounded-2xl"><FileText size={23} aria-hidden="true" /></span>
          <h3 className="mt-4 text-xl font-semibold tracking-tight sm:text-2xl">{label}</h3>
          <p className="mx-auto mt-2 max-w-md text-sm leading-6 text-muted-foreground">{copy}</p>
          <Button className="mt-5" variant="outline" onClick={() => setSample(label)}>Preview sample <ArrowUpRight size={15} /></Button>
        </TabsContent>)}
      </Tabs>
    </div></section>
    <section id="templates" className="section-pad border-y"><div className="site-width">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="section-label">Sample templates</p><h2 className="section-title">Start with a familiar agreement.</h2></div><Button asChild variant="outline"><Link href="/templates">Your templates <ArrowRight size={15} /></Link></Button></div>
      <div className="showcase-viewport template-viewport mt-6" role="region" aria-label="Sample agreement templates"
        onBlur={(event) => {
          const viewport = event.currentTarget;
          if (viewport.contains(event.relatedTarget)) return;
          requestAnimationFrame(() => {
            if (getComputedStyle(viewport).overflowX === "hidden") viewport.scrollLeft = 0;
          });
        }}>
        <div className="showcase-track template-track">
          {[0, 1, 2].map((copy) => <ul key={copy} className="showcase-items" aria-hidden={copy > 0 ? true : undefined}>
            {samples.map(([title, category]) => <li key={title} className="w-56 shrink-0 sm:w-64 lg:w-72">
              <button type="button" tabIndex={copy > 0 ? -1 : undefined} onPointerDown={copy > 0 ? (event) => event.preventDefault() : undefined}
                onClick={() => setSample(title)} className="template-sample h-full w-full rounded-xl border bg-card p-3 text-left transition hover:border-primary/60 hover:shadow-md lg:p-4">
                <div className="template-thumbnail flex h-24 items-end overflow-hidden rounded-lg px-4 pt-3 lg:h-28" aria-hidden="true">
                  <div className="w-full max-w-40 rounded-t-lg border border-slate-200 bg-white p-2.5 shadow-sm lg:max-w-44"><FileText size={14} className="mb-2 text-blue-700" />
                    <div className="h-1 w-4/5 rounded bg-slate-300" /><div className="mt-1.5 h-1 w-3/5 rounded bg-slate-200" /></div>
                </div>
                <span className="mt-3 block text-xs text-muted-foreground">{category} · Sample</span>
                <span className="mt-1 flex items-center justify-between gap-2 text-sm font-semibold">{title}<ArrowUpRight size={14} className="shrink-0 text-primary" /></span>
              </button>
            </li>)}
          </ul>)}
        </div>
      </div>
    </div></section>
    <Dialog open={sample !== null} onOpenChange={(open) => { if (!open) setSample(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>{sample}</DialogTitle><DialogDescription>Illustrative preview. Your saved templates are available in the workspace.</DialogDescription>
        <SamplePaper title={sample || undefined} /><Button variant="outline" asChild><Link href="/templates">Open your templates <ArrowRight size={15} /></Link></Button>
      </DialogContent>
    </Dialog>
  </>;
}

