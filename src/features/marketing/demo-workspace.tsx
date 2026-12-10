"use client";

import { useState } from "react";
import { ArrowDownToLine, ArrowRight, Check, FileText, FileUp, Move, PenLine, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { SamplePaper } from "./product-preview";

const steps = ["Upload", "Recipients", "Fields", "Review", "Signing", "Downloads"];
const names = ["Maya Chen", "Eli Morgan"];

function downloadSample(certificate: boolean) {
  const heading = certificate ? "Sample audit certificate" : "Sample signed internship agreement";
  const stream = `BT /F1 18 Tf 55 735 Td (${heading}) Tj /F1 11 Tf 0 -32 Td (Zep docx demonstration - no legal effect) Tj 0 -25 Td (Example participants: Maya Chen and Eli Morgan) Tj ET`;
  const objects = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R] /Count 1 >>",
    "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 4 0 R >> >> /Contents 5 0 R >>",
    "<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>", `<< /Length ${stream.length} >>\nstream\n${stream}\nendstream`];
  let pdf = "%PDF-1.4\n";
  const offsets = objects.map((object, index) => { const offset = pdf.length; pdf += `${index + 1} 0 obj\n${object}\nendobj\n`; return offset; });
  const xref = pdf.length;
  pdf += `xref\n0 6\n0000000000 65535 f \n${offsets.map((offset) => String(offset).padStart(10, "0") + " 00000 n \n").join("")}trailer\n<< /Size 6 /Root 1 0 R >>\nstartxref\n${xref}\n%%EOF`;
  const url = URL.createObjectURL(new Blob([pdf], { type: "application/pdf" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = certificate ? "sample-audit-certificate.pdf" : "sample-agreement.pdf";
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export default function DemoWorkspace() {
  const [step, setStep] = useState(0);
  const [file, setFile] = useState("");
  const [recipients, setRecipients] = useState<string[]>([]);
  const [field, setField] = useState<number | null>(null);
  const [mode, setMode] = useState<"Sequential" | "Parallel">("Sequential");
  const [sent, setSent] = useState(false);
  const [signed, setSigned] = useState<string[]>([]);
  const complete = signed.length === 2;
  const next = () => setStep((value) => Math.min(value + 1, 5));
  const reset = () => { setStep(0); setFile(""); setRecipients([]); setField(null); setMode("Sequential"); setSent(false); setSigned([]); };
  return <div className="rounded-2xl border bg-card shadow-sm">
    <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 sm:px-5">
      <span className="flex items-center gap-2 text-sm font-semibold"><FileText size={16} className="text-primary" /> Internship agreement demo</span>
      <Button size="sm" variant="ghost" onClick={reset}><RotateCcw size={14} /> Reset demo</Button>
    </div>
    <Tabs value={String(step)} onValueChange={(value) => setStep(Number(value))} className="p-3 sm:p-5">
      <TabsList aria-label="Demo steps">{steps.map((name, index) => <TabsTrigger key={name} value={String(index)}>{name}</TabsTrigger>)}</TabsList>
      <div className="mt-4 grid min-w-0 gap-4 lg:grid-cols-[1.1fr_.9fr]">
        <div className="preview-stage rounded-xl p-3 sm:p-5">
          <SamplePaper title={file || "Internship agreement"} signature={signed[0]}>
            {step === 2 ? <div className="mt-4 flex flex-col gap-1 rounded-lg border border-dashed border-indigo-300 p-2"
              onDragOver={(event) => event.preventDefault()} onDrop={(event) => {
                event.preventDefault();
                if (event.dataTransfer.getData("text/plain") === "demo-signature") setField(1);
              }}>
              {["Above name", "Below name"].map((place, index) => <button key={place} type="button" aria-pressed={field === index}
                className="min-h-9 rounded-md bg-indigo-50 px-2 text-left text-xs font-semibold text-indigo-800" onClick={() => setField(index)}>
                {field === index ? "Signature placed" : place}</button>)}
            </div> : undefined}
          </SamplePaper>
        </div>
        <div className="flex min-h-56 min-w-0 flex-col justify-center rounded-xl border p-4 sm:p-6">
          <TabsContent value="0" className="space-y-3"><h3 className="text-xl font-semibold">Start with a PDF</h3><p className="text-sm text-muted-foreground">Use the sample or select a local PDF to try the upload step. The demo reads its name only and sends no data.</p>
            <div className="flex flex-wrap gap-2"><Button onClick={() => { setFile("Internship agreement"); next(); }}>Use sample PDF <ArrowRight size={15} /></Button>
            <label className="inline-flex min-h-9 cursor-pointer items-center rounded-lg border px-3 text-sm font-medium focus-within:ring-2 focus-within:ring-ring">
              <FileUp aria-hidden="true" className="me-2 size-4 text-muted-foreground" /> Choose a PDF
              <input type="file" className="sr-only" accept="application/pdf,.pdf" onChange={(event) => { const selected = event.target.files?.[0]; if (selected && /\.pdf$/i.test(selected.name)) { setFile(selected.name); next(); } }} />
            </label></div></TabsContent>
          <TabsContent value="1" className="space-y-3"><h3 className="text-xl font-semibold">Add two signers</h3>
            <div className="flex flex-wrap gap-2">{names.map((name) => <Button key={name} variant="outline" disabled={recipients.includes(name) || sent} onClick={() => setRecipients((list) => [...list, name])}>{recipients.includes(name) ? <Check size={14} /> : null}{name}</Button>)}</div>
            <Button onClick={next} disabled={recipients.length !== 2}>Continue <ArrowRight size={15} /></Button></TabsContent>
          <TabsContent value="2" className="space-y-3"><h3 className="text-xl font-semibold">Place a signature field</h3><p className="text-sm text-muted-foreground">Drag the field onto the sample page or select a position on the page.</p>
            <Button draggable variant="outline" onDragStart={(event) => event.dataTransfer.setData("text/plain", "demo-signature")} onClick={() => setField(1)}><Move size={15} /> Signature field</Button>
            <div><Button onClick={next} disabled={field === null}>Review <ArrowRight size={15} /></Button></div></TabsContent>
          <TabsContent value="3" className="space-y-3"><h3 className="text-xl font-semibold">Choose signing order</h3>
            <div className="flex flex-wrap gap-2">{(["Sequential", "Parallel"] as const).map((choice) => <Button key={choice} variant={mode === choice ? "default" : "outline"} disabled={sent} aria-pressed={mode === choice} onClick={() => setMode(choice)}>{choice}</Button>)}</div>
            <p className="text-sm text-muted-foreground">{mode === "Sequential" ? "Maya signs first, then Eli can sign." : "Both signers receive the agreement at the same time."}</p>
            <Button onClick={() => { setSent(true); next(); }} disabled={!file || recipients.length !== 2 || field === null}>{sent ? "View progress" : "Send demo agreement"}</Button></TabsContent>
          <TabsContent value="4" className="space-y-3"><h3 className="text-xl font-semibold">Track signatures</h3><p className="text-sm text-muted-foreground" aria-live="polite">{signed.length} of 2 signed</p>
            <progress className="signing-progress block h-2 w-full overflow-hidden rounded-full" value={signed.length} max={2} aria-label="Demo signing progress" />
            {names.map((name, index) => <Button key={name} variant="outline" className="mr-2" disabled={!sent || signed.includes(name) || (mode === "Sequential" && index === 1 && !signed.includes(names[0]))} onClick={() => setSigned((list) => [...list, name])}><PenLine size={14} />{signed.includes(name) ? name + " signed" : "Sign as " + name}</Button>)}
            <div><Button onClick={next} disabled={!complete}>View downloads <ArrowRight size={15} /></Button></div></TabsContent>
          <TabsContent value="5" className="space-y-3"><h3 className="text-xl font-semibold">Get the sample files</h3><p className="text-sm text-muted-foreground">{complete ? "Both demo signers have finished. The sample PDFs are ready." : "Complete both signatures to unlock the sample downloads."}</p>
            <div className="flex flex-wrap gap-2"><Button disabled={!complete} onClick={() => downloadSample(false)}><ArrowDownToLine size={15} /> Signed PDF</Button><Button variant="outline" disabled={!complete} onClick={() => downloadSample(true)}>Audit certificate</Button></div></TabsContent>
        </div>
      </div>
    </Tabs>
  </div>;
}

