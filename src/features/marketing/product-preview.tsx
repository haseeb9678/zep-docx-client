import { BadgeCheck, Check, FileText, Layers3, PenLine } from "lucide-react";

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
  return <figure className="hero-preview">
    <figcaption className="mb-3 flex flex-wrap items-center justify-between gap-2 px-1 text-xs font-semibold text-muted-foreground sm:mb-4 sm:px-0">
      <span className="flex items-center gap-2"><FileText size={15} aria-hidden="true" /> Agreement preview</span>
      <span>Sample document</span>
    </figcaption>
    <div className="hero-agreement-grid">
      <div className="hero-document min-w-0 overflow-hidden rounded-2xl border bg-card">
        <div className="flex items-center justify-between gap-2 border-b px-3 py-3 sm:px-5">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="preview-icon grid size-9 shrink-0 place-items-center rounded-xl"><FileText size={17} aria-hidden="true" /></span>
            <div className="min-w-0"><p className="truncate text-sm font-semibold">Consulting agreement</p><p className="text-xs text-muted-foreground">Completed PDF · 1 page</p></div>
          </div>
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-success/10 px-2 py-1 text-xs font-semibold text-success"><Check size={13} aria-hidden="true" /> Signed</span>
        </div>
        <div className="hero-paper-tray">
          <SamplePaper title="Consulting agreement" signature="Maya Chen" />
        </div>
      </div>
      <aside aria-label="Sample signing record" className="hero-activity rounded-2xl border bg-card p-4 sm:p-5">
        <h2 className="text-sm font-semibold">Signing activity</h2>
        <ul className="mt-4 grid gap-3">
          {[["MC", "Maya Chen"], ["EM", "Eli Morgan"]].map(([initials, name]) => <li key={name} className="flex items-center gap-2.5 text-sm font-medium">
            <span className="grid size-8 shrink-0 place-items-center rounded-full bg-accent text-[.65rem] font-semibold text-primary" aria-hidden="true">{initials}</span>
            <span className="min-w-0 flex-1 break-words">{name}</span><Check aria-label="Signed" size={15} className="shrink-0 text-success" />
          </li>)}
        </ul>
        <div className="mt-4 flex items-center gap-2.5 border-t pt-4">
          <span className="grid size-8 shrink-0 place-items-center rounded-lg bg-success/10 text-success"><BadgeCheck size={18} aria-hidden="true" /></span>
          <div><p className="text-xs font-semibold">Audit certificate</p><p className="mt-0.5 text-xs text-muted-foreground">Available with the signed PDF</p></div>
        </div>
      </aside>
    </div>
  </figure>;
}

