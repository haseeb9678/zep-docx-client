"use client";

import { useQuery } from "@tanstack/react-query";
import dynamic from "next/dynamic";
import { ArrowRight, ArrowUpRight, CalendarDays, FileCheck2, FileStack, FileText, MailCheck, Send, Shapes } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { Skeleton } from "@/components/shared/skeleton";
import { Button } from "@/components/ui/button";
import { RequiredMark } from "@/components/shared/required-mark";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { DocumentRows, NewDocumentButton } from "@/features/envelopes/documents-workspace";
import { envelopeQueryKeys, useEnvelopeList } from "@/features/envelopes/envelope-hooks";
import { getOverview, type OverviewRange } from "@/features/envelopes/dashboard-service";
import { envelopeStatusLabels } from "@/features/envelopes/envelope-status-badge";
import { useTemplateList } from "@/features/templates/template-hooks";
import { useCurrentUser } from "@/features/users/user-hooks";
import { useConnectivityStore } from "@/stores/connectivity-store";
import type { EnvelopeStatus } from "@/types/api";

const ActivityChart = dynamic(() => import("@/features/envelopes/dashboard-charts"), {
  loading: () => <Skeleton className="h-56 rounded-xl" />,
});
const statuses: EnvelopeStatus[] = ["DRAFT", "SENT", "IN_PROGRESS", "FINALIZING", "COMPLETED", "DECLINED", "VOIDED", "EXPIRED"];
const day = 86_400_000;

function presetRange(preset: string): OverviewRange {
  const through = new Date().toISOString().slice(0, 10);
  const from = preset === "year" ? through.slice(0, 4) + "-01-01"
    : new Date(Date.parse(through) - (Number(preset) - 1) * day).toISOString().slice(0, 10);
  return { from, through };
}

export default function DashboardPage() {
  const { data: user } = useCurrentUser();
  const [preset, setPreset] = useState("30");
  const [range, setRange] = useState(() => presetRange("30"));
  const [custom, setCustom] = useState(range);
  const online = useConnectivityStore((state) => state.browserOnline && state.backendReachable !== false);
  const overview = useQuery({
    queryKey: [...envelopeQueryKeys.all, "overview", range],
    queryFn: ({ signal }) => getOverview(range, signal),
    staleTime: 20_000,
    refetchOnWindowFocus: true,
    refetchOnReconnect: true,
    refetchIntervalInBackground: false,
    refetchInterval: ({ state }) => {
      if (!online || !state.data) return false;
      const live = state.data.statuses;
      if (live.some(({ status, count }) => status === "FINALIZING" && count)) return 8_000;
      if (live.some(({ status, count }) => ["SENT", "IN_PROGRESS"].includes(status) && count)) return 30_000;
      return false;
    },
  });
  const recent = useEnvelopeList({ first: 6, createdFrom: range.from + "T00:00:00.000Z",
    createdBefore: new Date(Date.parse(range.through) + day).toISOString() }, {
    refetchOnWindowFocus: true, refetchOnReconnect: true,
  });
  const templates = useTemplateList({ first: 4 });
  const metrics = overview.data;
  const counts = new Map(metrics?.statuses.map(({ status, count }) => [status, count]));
  const href = (status?: EnvelopeStatus) => "/envelopes?" + new URLSearchParams({ from: range.from, through: range.through, ...(status && { status }) });
  const tiles = [
    { label: "Total envelopes", value: metrics?.total, icon: FileStack, href: href(), color: "primary", detail: "Created in this period" },
    { label: "Drafts", value: metrics ? counts.get("DRAFT") ?? 0 : undefined, icon: FileText, href: href("DRAFT"), color: "violet", detail: "Ready to prepare" },
    { label: "Awaiting signatures", value: metrics ? (counts.get("SENT") ?? 0) + (counts.get("IN_PROGRESS") ?? 0) : undefined, icon: Send, href: href() + "&status=awaiting", color: "warning", detail: "Sent or in progress" },
    { label: "Completed", value: metrics ? counts.get("COMPLETED") ?? 0 : undefined, icon: FileCheck2, href: href("COMPLETED"), color: "success", detail: "Final artifacts published" },
  ];
  const customValid = custom.from && custom.through && Date.parse(custom.through) >= Date.parse(custom.from) && (Date.parse(custom.through) - Date.parse(custom.from)) / day < 366;
  return <div className="space-y-6">
    <section className="workspace-hero relative isolate flex flex-wrap items-end justify-between gap-5 overflow-hidden rounded-2xl border p-5 sm:p-7">
      <div className="min-w-0">
        <p className="section-label">Workspace overview</p>
        <h1 className="mt-1 text-[clamp(1.55rem,4vw,2.5rem)] font-semibold leading-tight tracking-[-.045em]">{user?.firstName ? `Welcome, ${user.firstName}` : "Welcome to your workspace"}</h1>
        <p className="mt-2 max-w-md text-sm leading-6 text-muted-foreground">See what needs a signature, what’s finalizing and what’s ready to download.</p>
      </div>
      <div className="flex flex-wrap items-center gap-2 ">
        <Button asChild variant="outline"><Link href="/templates?create=1"><Shapes size={16} /> Create template</Link></Button>
        <NewDocumentButton /></div>
    </section>
    {user && !user.emailVerifiedAt && <section className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/25 bg-warning/5 p-3">
      <p className="flex min-w-0 items-center gap-2 break-all text-sm"><MailCheck size={17} className="shrink-0 text-warning" /> Email not verified: {user.email}</p>
      <Button size="sm" variant="outline" asChild><Link href="/verify-email">Verify email</Link></Button>
    </section>}
    <section aria-label="Envelope metrics">
      <div className="mb-3 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-lg font-semibold tracking-tight">Envelope activity</h2><p className="text-xs text-muted-foreground">By envelope creation date · UTC</p></div>
        <Select value={preset} onValueChange={(value) => {
          setPreset(value);
          if (value === "custom") setCustom(range);
          else setRange(presetRange(value));
        }}>
          <SelectTrigger aria-label="Period" className="w-48 justify-start"><CalendarDays size={16} className="shrink-0 text-primary" aria-hidden="true" /><span className="flex-1 text-left"><SelectValue /></span></SelectTrigger>
          <SelectContent><SelectItem value="7">Last 7 days</SelectItem><SelectItem value="30">Last 30 days</SelectItem><SelectItem value="90">Last 90 days</SelectItem><SelectItem value="year">This year</SelectItem><SelectItem value="custom">Custom range</SelectItem></SelectContent>
        </Select>
      </div>
      {preset === "custom" && <form className="filter-panel surface-enter mb-3" aria-label="Custom date range" onSubmit={(event) => {
        event.preventDefault(); if (customValid) setRange(custom);
      }}>
        <p className="mb-3 flex items-center gap-2 text-sm font-semibold"><CalendarDays size={16} className="text-primary" aria-hidden="true" />Custom date range</p>
        <div className="grid items-end gap-3 sm:grid-cols-[minmax(8rem,12rem)_minmax(8rem,12rem)_auto] sm:justify-start">
          {(["from", "through"] as const).map((key) => <label key={key} className="filter-field"><span>{key === "from" ? "From" : "Through"}<RequiredMark /></span>
            <Input type="date" required className="h-11 min-w-0 text-sm" value={custom[key]} onChange={(event) => setCustom({ ...custom, [key]: event.target.value })} /></label>)}
          <Button className="gradient-action h-11" type="submit" disabled={!customValid}>Apply range</Button>
        </div>
        <p className="mt-2 text-xs text-muted-foreground">{customValid ? "Both dates are included. Dates use UTC." : "Choose a date range of up to 366 days."}</p>
      </form>}
      {overview.isError ? <div role="alert" className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border bg-card p-4 text-sm">
        <span>Could not load envelope metrics.</span><Button size="sm" variant="outline" onClick={() => void overview.refetch()}>Retry</Button>
      </div> : null}
      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        {tiles.map(({ label, value, icon: Icon, href: path, color, detail }) => <Link key={label} href={path} className="metric-card" data-color={color}>
          <div className="flex items-center justify-between gap-2"><span className="metric-icon"><Icon size={18} /></span><ArrowUpRight size={16} className="text-muted-foreground" /></div>
          <div className="mt-3 text-sm font-medium text-muted-foreground">{label}</div>
          {overview.isPending ? <Skeleton className="my-1 h-8 w-12" /> : <p className="text-3xl font-semibold tracking-tight tabular-nums">{value?.toLocaleString() ?? "—"}</p>}
          <p className="mt-1 text-xs text-muted-foreground">{detail}</p>
        </Link>)}
      </div>
    </section>
    <div className="grid min-w-0 gap-3 lg:grid-cols-[1.6fr_1fr]">
      <section className="dashboard-panel min-w-0">
        <h2 className="font-semibold">Created, sent and completed</h2>
        <p className="mb-4 mt-1 text-xs leading-5 text-muted-foreground">Sent and completed counts are grouped by creation date.</p>
        {metrics ? <ActivityChart metrics={metrics} /> : overview.isPending ? <Skeleton className="h-56" /> : <p className="py-8 text-sm text-muted-foreground">Activity unavailable.</p>}
      </section>
      <section className="dashboard-panel min-w-0">
        <h2 className="font-semibold">Current status</h2>
        <p className="mt-1 text-xs text-muted-foreground">For envelopes created during this period</p>
        {metrics ? <>
          <ul className="my-4 space-y-1.5">{statuses.map((status) => <li key={status}>
            <Link href={href(status)} className="grid min-h-8 grid-cols-[minmax(0,1fr)_minmax(20px,1fr)_2rem] items-center gap-2 rounded px-1.5 text-xs hover:bg-muted">
              <span className="break-words">{envelopeStatusLabels.find(({ value }) => value === status)?.label}</span>
              <span className="h-1.5 rounded-full bg-muted"><span className="block h-full rounded-full bg-primary" style={{ width: (counts.get(status) ?? 0) / Math.max(1, metrics.total) * 100 + "%" }} /></span>
              <span className="text-right tabular-nums">{counts.get(status) ?? 0}</span>
            </Link></li>)}</ul>
          <dl className="grid grid-cols-2 gap-2 border-t pt-3 text-xs">
            <div><dt className="text-muted-foreground">Completion rate</dt><dd className="mt-1 font-semibold">{metrics.issued ? Math.round(metrics.completed / metrics.issued * 100) + "% of issued" : "No issued envelopes"}</dd></div>
            <div><dt className="text-muted-foreground">Average time to complete</dt><dd className="mt-1 font-semibold">{metrics.averageCompletionHours === null ? "Insufficient data" : new Intl.NumberFormat(undefined, { maximumFractionDigits: 1 }).format(metrics.averageCompletionHours) + " hours"}</dd></div>
          </dl></> : overview.isPending ? <Skeleton className="mt-4 h-52" /> : <p className="mt-4 text-sm text-muted-foreground">Status breakdown unavailable.</p>}
      </section>
    </div>
    <div className="grid min-w-0 gap-4 xl:grid-cols-[1.7fr_1fr]">
      <section aria-labelledby="recent-documents">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="recent-documents" className="text-lg font-semibold">Recent envelopes</h2>
          <Button size="sm" variant="ghost" asChild><Link href={href()}>View all <ArrowRight size={15} /></Link></Button>
        </div>
        {recent.isPending ? <Skeleton className="h-40" /> : recent.isError ? <div className="dashboard-panel flex flex-wrap items-center justify-between gap-2"><p role="alert" className="text-sm">Could not load envelopes.</p><Button size="sm" variant="outline" onClick={() => void recent.refetch()}>Retry</Button></div>
          : recent.data?.items.length ? <DocumentRows items={recent.data.items} /> : <div className="dashboard-panel"><EmptyState icon={FileText} title="No envelopes in this period" description="Choose a different period or start a new agreement." action={<NewDocumentButton />} /></div>}
      </section>
      <section aria-labelledby="recent-templates">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2"><h2 id="recent-templates" className="text-lg font-semibold">Templates {metrics && <span className="ml-1 text-sm font-normal text-muted-foreground">· {metrics.templateCount}</span>}</h2>
          <Button size="sm" variant="ghost" asChild><Link href="/templates">View all <ArrowRight size={15} /></Link></Button></div>
        <div className="dashboard-panel">{templates.isPending ? <Skeleton className="h-20" /> : templates.isError ? <p className="text-sm">Could not load templates. <button className="text-primary underline" onClick={() => void templates.refetch()}>Retry</button></p>
          : templates.data?.items.length ? <ul className="divide-y">{templates.data.items.map((template) => <li key={template.id}><Link href={`/templates?${new URLSearchParams({ search: template.name })}`} className="flex min-h-11 items-center gap-2 py-2 text-sm hover:text-primary"><Shapes size={15} className="shrink-0 text-primary" /><span className="min-w-0 flex-1 break-words">{template.name}</span><ArrowRight size={14} className="shrink-0" /></Link></li>)}</ul>
          : <p className="text-sm text-muted-foreground">No templates yet. <Link href="/templates?create=1" className="font-medium text-primary underline">Create one</Link>.</p>}</div>
      </section>
    </div>
  </div>;
}

