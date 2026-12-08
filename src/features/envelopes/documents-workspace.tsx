"use client";

import { format } from "date-fns";
import { ArrowDownUp, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, FileText, ListFilter, MoreHorizontal, Plus, Search } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { useEnvelopeList } from "@/features/envelopes/envelope-hooks";
import type { EnvelopeListResult } from "@/features/envelopes/envelope-service";
import { EnvelopeStatusBadge, envelopeStatusLabels } from "@/features/envelopes/envelope-status-badge";
import { useCurrentUser } from "@/features/users/user-hooks";
import type { EnvelopeStatus } from "@/types/api";

const PAGE_SIZE = 12;
type DocumentStatus = EnvelopeStatus | "awaiting" | "";

function parseDay(day: string | null) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day)) return null;
  const parsed = new Date(`${day}T00:00:00Z`);
  return Number.isFinite(parsed.getTime()) && parsed.toISOString().slice(0, 10) === day ? parsed : null;
}
const selectClass = "h-10 w-full appearance-none rounded-lg border bg-card pl-9 pr-3 text-sm font-medium focus-visible:outline-2 focus-visible:outline-ring";

export function NewDocumentButton() {
  return <Button size="sm" asChild><Link href="/envelopes/new" prefetch={false}><Plus size={17} /> New document</Link></Button>;
}

export function DocumentRows({ items }: { items: EnvelopeListResult["items"] }) {
  const { data: owner } = useCurrentUser();
  return (
    <div className="@container overflow-hidden rounded-xl border bg-card">
      <div aria-hidden="true" className="hidden grid-cols-[minmax(0,1fr)_7.25rem_3rem_7rem_2.25rem] gap-4 border-b bg-muted/45 px-4 py-3 text-xs font-medium text-muted-foreground @min-[620px]:grid @min-[850px]:grid-cols-[minmax(0,1fr)_8rem_4rem_8rem_2.25rem]">
        <span>Document</span><span>Status</span><span>Owner</span><span>Created</span><span />
      </div>
      <ul aria-label="Documents" className="divide-y">
        {items.map((document) => {
          const href = `/envelopes/${document.id}`;
          const created = new Date(document.createdAt);
          const recipients = document.recipients.map((recipient) => recipient.name).join(", ");
          return (
            <li key={document.id} className="grid grid-cols-[minmax(0,1fr)_auto_2.25rem] items-center gap-x-3 gap-y-2 px-4 py-3.5 hover:bg-muted/35 @min-[620px]:grid-cols-[minmax(0,1fr)_7.25rem_3rem_7rem_2.25rem] @min-[620px]:gap-x-4 @min-[850px]:grid-cols-[minmax(0,1fr)_8rem_4rem_8rem_2.25rem]">
              <Link href={href} prefetch={false} className="col-span-2 flex min-w-0 items-center gap-3 rounded-sm @min-[620px]:col-span-1">
                <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary"><FileText size={19} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold">{document.title}</span>
                  <span className="mt-0.5 block truncate text-xs text-muted-foreground" title={recipients}>{recipients || "No recipients yet"}</span>
                </span>
              </Link>
              <div className="col-start-1 row-start-2 @min-[620px]:col-start-auto @min-[620px]:row-start-auto"><EnvelopeStatusBadge status={document.status} /></div>
              <span className="hidden @min-[620px]:block" title={owner ? [owner.firstName, owner.lastName].filter(Boolean).join(" ") : "Document owner"}>
                <UserAvatar firstName={owner?.firstName} lastName={owner?.lastName} avatarUrl={owner?.avatarUrl} className="size-7" />
              </span>
              <time dateTime={document.createdAt} className="col-start-2 row-start-2 whitespace-nowrap text-right text-xs text-muted-foreground @min-[620px]:col-start-auto @min-[620px]:row-start-auto @min-[620px]:text-left">
                {Number.isNaN(created.getTime()) ? "Unknown date" : format(created, "MMM d, yyyy")}
              </time>
              <div className="col-start-3 row-span-2 row-start-1 @min-[620px]:col-start-auto @min-[620px]:row-span-1 @min-[620px]:row-start-auto">
                <DropdownMenu>
                  <DropdownMenuTrigger asChild>
                    <Button size="icon" variant="ghost" className="size-9" aria-label={`Actions for ${document.title}`}><MoreHorizontal size={18} /></Button>
                  </DropdownMenuTrigger>
                  <DropdownMenuContent align="end">
                    <DropdownMenuItem asChild><Link href={href} prefetch={false}><ArrowUpRight size={15} /> Open document</Link></DropdownMenuItem>
                    {document.status === "DRAFT" && <DropdownMenuItem asChild><Link href={href + "/setup"} prefetch={false}>Continue setup</Link></DropdownMenuItem>}
                    {(document.status === "SENT" || document.status === "IN_PROGRESS") && (
                      <DropdownMenuItem asChild><Link href={href + "/prepare?view=live"} prefetch={false}>View signing progress</Link></DropdownMenuItem>
                    )}
                  </DropdownMenuContent>
                </DropdownMenu>
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

export function DocumentsWorkspace() {
  return <Suspense fallback={<Skeleton className="h-64" />}><DocumentsFromUrl /></Suspense>;
}

function DocumentsFromUrl() {
  const params = useSearchParams();
  const requestedStatus = params.get("status");
  const status = requestedStatus === "awaiting" ? requestedStatus : envelopeStatusLabels.find(({ value }) => value === requestedStatus)?.value ?? "";
  return <DocumentList key={params.toString()} initialSearch={(params.get("search") ?? "").slice(0, 100)} initialStatus={status} from={parseDay(params.get("from"))} through={parseDay(params.get("through"))} />;
}

function DocumentList({ initialSearch, initialStatus, from, through }: { initialSearch: string; initialStatus: DocumentStatus; from: Date | null; through: Date | null }) {
  const [search, setSearch] = useState(initialSearch);
  const [debouncedSearch, setDebouncedSearch] = useState(initialSearch.trim());
  const [status, setStatus] = useState<DocumentStatus>(initialStatus);
  const [sort, setSort] = useState<"NEWEST" | "OLDEST">("NEWEST");
  const [createdOn, setCreatedOn] = useState("");
  const [useRange, setUseRange] = useState(Boolean(from && through && from <= through));
  const [paging, setPaging] = useState<{ key: string; cursors: (string | undefined)[] }>({ key: "", cursors: [undefined] });

  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const filterKey = JSON.stringify([debouncedSearch, status, sort, createdOn, useRange]);
  const cursors = paging.key === filterKey ? paging.cursors : [undefined];
  const selectedDay = parseDay(createdOn);
  const startDate = selectedDay ?? (useRange ? from : null);
  const endDate = selectedDay ?? (useRange ? through : null);
  const nextDate = endDate ? new Date(endDate.getTime() + 86_400_000) : null;
  const query = useEnvelopeList({
    first: PAGE_SIZE,
    after: cursors.at(-1),
    status: status === "awaiting" ? undefined : status || undefined,
    statuses: status === "awaiting" ? ["SENT", "IN_PROGRESS"] : undefined,
    search: debouncedSearch || undefined,
    sort,
    createdFrom: startDate?.toISOString(),
    createdBefore: nextDate?.toISOString(),
    includeTotal: true,
  });
  const filtered = Boolean(search || status || createdOn || useRange);

  return (
    <>
      <PageHeading title="Documents" description="Prepare agreements, track signatures, and access completed PDFs." action={<NewDocumentButton />} />
      <div className="mb-4 flex flex-wrap items-center gap-2">
        <label className="relative min-w-[min(100%,240px)] flex-1">
          <span className="sr-only">Search by document title</span>
          <Search size={17} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <input type="search" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} placeholder="Search documents" className="h-10 w-full rounded-lg border bg-card pl-9 pr-3 text-sm focus-visible:outline-2 focus-visible:outline-ring sm:max-w-sm" />
        </label>
        <label className="relative">
          <span className="sr-only">Document status</span>
          <ListFilter size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <select value={status} onChange={(event) => setStatus(event.target.value as DocumentStatus)} className={selectClass}>
            <option value="">All statuses</option>
            <option value="awaiting">Awaiting signatures</option>
            {envelopeStatusLabels.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
        <label className="relative">
          <span className="sr-only">Created on</span>
          <CalendarDays size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <input type="date" value={createdOn} onChange={(event) => { setUseRange(false); setCreatedOn(event.target.value); }} className={selectClass} />
        </label>
        <label className="relative">
          <span className="sr-only">Sort documents by date</span>
          <ArrowDownUp size={16} className="pointer-events-none absolute left-3 top-3 text-muted-foreground" />
          <select value={sort} onChange={(event) => setSort(event.target.value as "NEWEST" | "OLDEST")} className={selectClass}>
            <option value="NEWEST">Newest first</option><option value="OLDEST">Oldest first</option>
          </select>
        </label>
      </div>
      {useRange && from && through && <div className="mb-4 flex flex-wrap items-center gap-2 text-sm text-muted-foreground"><span>Created {from.toISOString().slice(0, 10)} through {through.toISOString().slice(0, 10)} (UTC)</span><Button size="sm" variant="ghost" onClick={() => setUseRange(false)}>Clear date range</Button></div>}
      {query.isPending ? (
        <div className="space-y-2" role="status" aria-label="Loading documents">{Array.from({ length: 5 }, (_, index) => <Skeleton key={index} className="h-[69px] rounded-xl" />)}</div>
      ) : query.isError ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-card p-5">
          <p role="alert" className="text-sm text-destructive">Could not load your documents.</p>
          <Button size="sm" variant="outline" onClick={() => void query.refetch()}>Retry</Button>
        </div>
      ) : query.data.items.length === 0 ? (
        <div className="rounded-xl border bg-card p-6">
          <EmptyState icon={FileText} title="No documents found" description={filtered ? "Try a different search or clear your filters." : "Upload a PDF or start from a saved template."}
            action={filtered ? <Button size="sm" variant="outline" onClick={() => { setSearch(""); setDebouncedSearch(""); setStatus(""); setCreatedOn(""); setUseRange(false); }}>Clear filters</Button> : <NewDocumentButton />} />
        </div>
      ) : <DocumentRows items={query.data.items} />}
      {query.data && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {query.data.totalCount === null ? `Page ${cursors.length}` : `${query.data.totalCount} ${query.data.totalCount === 1 ? "document" : "documents"}`}
          </p>
          <div className="flex items-center gap-2">
            <Button size="icon" variant="outline" aria-label="Previous page" disabled={cursors.length === 1 || query.isFetching}
              onClick={() => setPaging({ key: filterKey, cursors: cursors.slice(0, -1) })}><ChevronLeft size={17} /></Button>
            <span className="px-2 text-xs font-medium">Page {cursors.length}</span>
            <Button size="icon" variant="outline" aria-label="Next page" disabled={!query.data.pageInfo.hasNextPage || query.isFetching}
              onClick={() => { const cursor = query.data.pageInfo.endCursor; if (cursor) setPaging({ key: filterKey, cursors: [...cursors, cursor] }); }}><ChevronRight size={17} /></Button>
          </div>
        </div>
      )}
    </>
  );
}

