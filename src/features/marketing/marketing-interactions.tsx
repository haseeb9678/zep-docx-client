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

const competitors = [
  { name: "SignWell", docs: "https://developers.signwell.com/reference/createtemplate", evidence: [true, true, true, true, true, true, true, true, null, true, true, null, true, true] },
  { name: "DocuSign", docs: "https://developers.docusign.com/docs/esign-rest-api/esign101/rules-and-limits/", evidence: [true, true, null, null, null, null, true, null, true, null, true, null, null, true] },
  { name: "Adobe Acrobat Sign", docs: "https://helpx.adobe.com/sign/web/get-started/get-started-guide.html", evidence: [true, true, true, true, true, true, true, true, true, null, true, null, null, null] },
  { name: "PandaDoc", docs: "https://developers.pandadoc.com/reference/about", evidence: [true, true, true, null, true, null, true, true, "Plan-dependent", null, true, null, null, null] },
  { name: "Dropbox Sign", docs: "https://developers.hellosign.com/api/signature-request", evidence: [true, true, null, null, true, null, true, true, true, null, true, null, null, true] },
] as const;
const features = [
  "Electronic signatures", "Reusable templates", "Document editor", "Visual field placement", "Sequential signing",
  "Parallel signing", "Multiple recipients", "Recipient activity", "Audit certificate or trail", "Issued revision history",
  "REST API", "GraphQL API", "Mobile signing", "Signed PDF downloads",
];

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
  const [compare, setCompare] = useState("");
  const shown = competitors.filter(({ name }) => !compare || name === compare);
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
    <section id="solutions" className="section-pad bg-card"><div className="site-width">
      <p className="section-label">Use cases</p><h2 className="section-title">A workflow for the documents you send.</h2>
      <Tabs defaultValue={cases[0][0]} className="mt-5">
        <TabsList aria-label="Workflows by team" className="w-fit">{cases.map(([name]) => <TabsTrigger key={name} value={name}>{name}</TabsTrigger>)}</TabsList>
        {cases.map(([name, label, copy]) => <TabsContent key={name} value={name} className="mt-3 flex flex-wrap items-center gap-4 rounded-xl border bg-background p-4 sm:p-5">
          <FileText size={30} className="text-primary" /><div className="min-w-0 flex-1"><h3 className="font-semibold">{label}</h3><p className="mt-1 text-sm leading-6 text-muted-foreground">{copy}</p></div>
          <Button variant="outline" onClick={() => setSample(label)}>Preview sample <ArrowUpRight size={15} /></Button>
        </TabsContent>)}
      </Tabs>
    </div></section>
    <section id="templates" className="section-pad border-y"><div className="site-width">
      <div className="flex flex-wrap items-end justify-between gap-3"><div><p className="section-label">Sample templates</p><h2 className="section-title">Start with a familiar agreement.</h2></div><Button asChild variant="outline"><Link href="/templates">Your templates <ArrowRight size={15} /></Link></Button></div>
      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {samples.map(([title, category]) => <button type="button" key={title} onClick={() => setSample(title)} className="template-sample rounded-xl border bg-card p-3 text-left transition hover:border-primary/60 hover:shadow-md">
          <div className="template-thumbnail flex h-24 items-end overflow-hidden rounded-lg px-4 pt-3" aria-hidden="true">
            <div className="w-full max-w-40 rounded-t-lg border border-slate-200 bg-white p-2.5 shadow-sm"><FileText size={14} className="mb-2 text-blue-700" />
            <div className="h-1 w-4/5 rounded bg-slate-300" /><div className="mt-1.5 h-1 w-3/5 rounded bg-slate-200" /></div>
          </div><span className="mt-3 block text-xs text-muted-foreground">{category} · Sample</span><span className="mt-1 flex items-center justify-between gap-2 text-sm font-semibold">{title}<ArrowUpRight size={14} className="shrink-0 text-primary" /></span>
        </button>)}
      </div>
    </div></section>
    <section id="comparison" className="section-pad bg-card"><div className="site-width">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div><p className="section-label">Product comparison</p><h2 className="section-title">Why choose Zep docx?</h2><p className="section-copy">Compare documented capabilities. Availability can vary by plan. Checked December 8, 2026.</p></div>
        <label className="grid gap-1 text-xs font-semibold">Compare with
          <select value={compare} onChange={(event) => setCompare(event.target.value)} className="h-10 rounded-lg border bg-card px-3 text-sm font-medium">
            <option value="">All products</option>{competitors.map(({ name }) => <option key={name}>{name}</option>)}
          </select></label>
      </div>
      <div tabIndex={0} role="region" aria-label="Scrollable product comparison" className="comparison-region mt-5 overflow-auto rounded-xl border">
        <table className="w-full table-auto text-left text-sm">
          <thead><tr><th scope="col">Feature</th><th scope="col" className="zep-column">Zep docx</th>
            {shown.map(({ name, docs }) => <th scope="col" key={name}><a href={docs} className="hover:underline" title="Official capability documentation">{name} <ArrowUpRight className="inline" size={13} /></a></th>)}</tr></thead>
          <tbody>{features.map((feature, i) => <tr key={feature}><th scope="row">{feature}</th>
            <td className="zep-column"><span className="inline-flex items-center gap-1 text-success"><Check aria-hidden="true" size={15} /> Included</span></td>
            {shown.map(({ name, evidence }) => <td key={name}>{evidence[i] === true ? <span className="inline-flex items-center gap-1 text-success"><Check aria-hidden="true" size={15} /> Documented</span> : evidence[i] ? <span title="See official plan comparison">Plan-dependent</span> : <span className="text-muted-foreground" title="Availability was not confirmed from the sources reviewed">Unverified</span>}</td>)}</tr>)}</tbody>
        </table>
      </div>
      <p className="mt-3 text-xs leading-5 text-muted-foreground">Official references for <a href="https://www.signwell.com/resources/electronic-signature-audit-trail/" className="underline">SignWell audit and ordering</a>, <a className="underline" href="https://developer.adobe.com/acrobat-sign/docs/overview/developer_guide/apiusage">Adobe API</a>, <a className="underline" href="https://support.pandadoc.com/en/articles/17236207-compare-api-feature-access-by-plan">PandaDoc plans</a> and <a className="underline" href="https://help.dropbox.com/security/dropbox-sign-audit-trail-overview">Dropbox Sign audit trails</a>.</p>
    </div></section>
    <Dialog open={sample !== null} onOpenChange={(open) => { if (!open) setSample(null); }}>
      <DialogContent className="max-h-[90dvh] overflow-y-auto"><DialogTitle>{sample}</DialogTitle><DialogDescription>Illustrative preview. Your saved templates are available in the workspace.</DialogDescription>
        <SamplePaper title={sample || undefined} /><Button variant="outline" asChild><Link href="/templates">Open your templates <ArrowRight size={15} /></Link></Button>
      </DialogContent>
    </Dialog>
  </>;
}

