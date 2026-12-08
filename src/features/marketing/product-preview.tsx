import { BadgeCheck, Check, ChevronDown, FileText, Layers3, Maximize2, PanelTop, PenLine, Plus, ShieldCheck } from "lucide-react";

export function SamplePaper({ title = "Internship agreement", signature, children }: {
  title?: string; signature?: string; children?: React.ReactNode;
}) {
  return <article className="sample-paper">
    <div className="flex items-center justify-between gap-2">
      <span className="sample-paper-brand"><Layers3 size={12} /> NORTHSTAR STUDIO</span>
      <span className="text-[.6rem] text-slate-500">AGREEMENT</span>
    </div>
    <h3 className="mt-5 break-words text-[clamp(.9rem,1.9vw,1.35rem)] font-bold tracking-tight text-slate-900">{title}</h3>
    <p className="mt-1 text-[.65rem] leading-4 text-slate-500">Effective 14 December 2026</p>
    <div className="mt-4 border-t border-slate-200 pt-3">
      <p className="text-[.7rem] font-bold text-slate-700">Agreement overview</p>
      <p className="mt-1 text-[.65rem] leading-4 text-slate-600">This agreement outlines the terms, responsibilities and expectations for both parties.</p>
    </div>
    <div className="mt-3 space-y-1.5" aria-hidden="true">
      {[96, 92, 81].map((w) => <div key={w} className="h-[3px] rounded-full bg-slate-200" style={{ width: w + "%" }} />)}
    </div>
    {children ?? <div className="mt-5 border-t border-slate-200 pt-2.5">
      <p className="text-[.65rem] font-semibold text-slate-600">Authorized signature</p>
      <span className="mt-1.5 flex min-h-9 items-center gap-2 rounded-md border border-dashed border-indigo-300 bg-indigo-50 px-2 text-[.65rem] font-semibold text-indigo-700">
        <PenLine size={12} /> {signature ? <span className="sample-signature text-lg leading-tight">{signature}</span> : "Signature field"}
      </span>
    </div>}
  </article>;
}

export function ProductPreview() {
  return <figure className="hero-preview mx-auto w-full max-w-[650px]">
    <figcaption className="sr-only">Example workspace showing an internship agreement, two recipients and a signature field. All data is fictional.</figcaption>
    <div className="preview-window overflow-hidden rounded-2xl border bg-card shadow-2xl">
      <div className="flex items-center justify-between gap-2 border-b px-3 py-3 sm:px-4">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="preview-icon grid size-8 shrink-0 place-items-center rounded-lg"><FileText size={15} /></span>
          <span className="min-w-0"><span className="block truncate text-xs font-bold sm:text-sm">Internship agreement</span><span className="block text-[.62rem] text-muted-foreground sm:text-xs">Demo workspace</span></span>
        </div>
        <span className="demo-pill"><span className="size-1.5 rounded-full bg-current" /> In progress</span>
      </div>
      <div className="preview-toolbar flex items-center justify-between border-b px-3 py-2 text-[.65rem] text-muted-foreground sm:px-4">
        <span className="flex items-center gap-2"><PanelTop size={13} /> Prepare <ChevronDown size={10} /></span>
        <span className="flex items-center gap-2">Page 1 of 1 <Maximize2 size={12} /></span>
      </div>
      <div className="preview-stage grid min-w-0 gap-3 p-3 sm:grid-cols-[minmax(0,1fr)_9.2rem] sm:p-4">
        <SamplePaper signature="Maya Chen" />
        <div className="preview-aside space-y-3 rounded-xl border bg-card p-2.5 sm:p-3">
          <p className="text-[.7rem] font-semibold">Recipients</p>
          {[["MC", "Maya Chen", true], ["EM", "Eli Morgan", false]].map(([initials, label, done]) => <div key={String(label)} className="flex items-center gap-1.5">
            <span className={`grid size-6 shrink-0 place-items-center rounded-full text-[.55rem] font-bold ${done ? "bg-emerald-100 text-emerald-800" : "bg-indigo-100 text-indigo-800"}`}>{initials}</span>
            <span className="min-w-0 flex-1 truncate text-[.65rem] font-medium">{label}</span>
            {done && <Check size={12} className="shrink-0 text-success" />}
          </div>)}
          <div className="border-t pt-2">
            <div className="flex justify-between gap-1 text-[.62rem]"><span className="text-muted-foreground">Signed</span><span className="font-semibold">1 of 2</span></div>
            <div aria-hidden="true" className="mt-2 h-1.5 rounded-full bg-muted"><div className="h-full w-1/2 rounded-full bg-primary" /></div>
          </div>
          <div className="hidden items-center gap-1.5 rounded-md border border-dashed p-2 text-[.63rem] font-semibold text-primary sm:flex"><Plus size={12} /> Signature</div>
        </div>
      </div>
      <div className="flex items-center justify-between gap-2 border-t px-3 py-2.5 text-[.65rem] text-muted-foreground sm:px-4">
        <span className="flex items-center gap-1.5"><ShieldCheck size={13} className="text-success" /> Revision 1 preserved</span><span>Sample data</span>
      </div>
    </div>
    <div aria-hidden="true" className="preview-float hidden items-center gap-2 rounded-xl border bg-card px-3 py-2 shadow-lg sm:flex">
      <BadgeCheck size={19} className="text-success" /><div><p className="text-xs font-semibold">Audit certificate</p><p className="text-[.65rem] text-muted-foreground">Available after signing</p></div>
    </div>
  </figure>;
}

