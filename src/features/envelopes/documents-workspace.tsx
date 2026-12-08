"use client";

import { format } from "date-fns";
import { ArrowDownUp, ArrowUpRight, CalendarDays, ChevronLeft, ChevronRight, FileText, ListFilter, MoreHorizontal, Plus, Search, X } from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Suspense, useEffect, useState } from "react";
import { EmptyState } from "@/components/shared/empty-state";
import { PageHeading } from "@/components/shared/page-heading";
import { Skeleton } from "@/components/shared/skeleton";
import { UserAvatar } from "@/components/shared/user-avatar";
import { Button } from "@/components/ui/button";
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from "@/components/ui/dropdown-menu";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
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

export function NewDocumentButton() {
  return <Button size="sm" asChild><Link href="/envelopes/new" prefetch={false}><Plus size={17} /> New document</Link></Button>;
}

export function DocumentRows({ items, scrollBody = false }: { items: EnvelopeListResult["items"]; scrollBody?: boolean }) {
  const { data: owner } = useCurrentUser();
  const ownerName = owner ? [owner.firstName, owner.lastName].filter(Boolean).join(" ") || owner.email : null;

  return <div className={`document-table-panel @container ${scrollBody ? "document-table-scroll" : ""}`}
    tabIndex={scrollBody ? 0 : undefined} role={scrollBody ? "region" : undefined} aria-label={scrollBody ? "Documents table scroll area" : undefined}>
    <table className="document-table" role="table">
      <caption className="sr-only">Documents and signing status</caption>
      <thead role="rowgroup"><tr role="row">
        <th scope="col" role="columnheader">Document</th>
        <th scope="col" role="columnheader">Status</th>
        <th scope="col" role="columnheader" className="document-owner">Owner</th>
        <th scope="col" role="columnheader" className="document-date">Created</th>
      </tr></thead>
      <tbody role="rowgroup">
        {items.map((document) => {
          const href = "/envelopes/" + document.id;
          const created = new Date(document.createdAt);
          const recipients = document.recipients.map((recipient) => recipient.name).join(", ");
          return <tr key={document.id} role="row">
            <th scope="row" role="rowheader" className="document-title-cell">
              <Link href={href} prefetch={false} className="group flex min-w-0 items-center gap-3 rounded-md">
                <span className="document-icon grid size-10 shrink-0 place-items-center rounded-xl bg-accent text-primary"><FileText size={18} aria-hidden="true" /></span>
                <span className="min-w-0">
                  <span className="block truncate text-sm font-semibold transition-colors group-hover:text-primary" title={document.title}>{document.title}</span>
                  <span className="mt-0.5 block truncate text-xs font-normal text-muted-foreground" title={recipients}>{recipients || "No recipients yet"}</span>
                </span>
              </Link>
            </th>
            <td role="cell" className="document-status"><EnvelopeStatusBadge status={document.status} /></td>
            <td role="cell" className="document-owner">
              <div className="flex min-w-0 items-center gap-2">
                <UserAvatar firstName={owner?.firstName} lastName={owner?.lastName} avatarUrl={owner?.avatarUrl} className="size-7 shrink-0" />
                {ownerName && <span className="hidden truncate text-xs text-muted-foreground @min-[760px]:inline" title={ownerName}>{ownerName}</span>}
              </div>
            </td>
            <td role="cell" className="document-date"><div className="flex items-center justify-between gap-2">
              <time dateTime={document.createdAt} className="whitespace-nowrap text-xs tabular-nums text-muted-foreground">
                {Number.isNaN(created.getTime()) ? "Unknown date" : format(created, "MMM d, yyyy")}
              </time>
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button size="icon" variant="ghost" className="size-9 hover:bg-card" aria-label={"Actions for " + document.title}><MoreHorizontal size={18} /></Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end">
                  <DropdownMenuItem asChild><Link href={href} prefetch={false}><ArrowUpRight size={15} /> Open document</Link></DropdownMenuItem>
                  {document.status === "DRAFT" && <DropdownMenuItem asChild><Link href={href + "/setup"} prefetch={false}>Continue setup</Link></DropdownMenuItem>}
                  {(document.status === "SENT" || document.status === "IN_PROGRESS") && (
                    <DropdownMenuItem asChild><Link href={href + "/prepare?view=live"} prefetch={false}>View signing progress</Link></DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div></td>
          </tr>;
        })}
      </tbody>
    </table>
  </div>;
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
  const clearFilters = () => { setSearch(""); setDebouncedSearch(""); setStatus(""); setCreatedOn(""); setUseRange(false); setSort("NEWEST"); };

  return (
    <div className="document-list">
      <PageHeading title="Documents" description="Prepare agreements, track signatures, and access completed PDFs." action={<NewDocumentButton />} />
      <section className="filter-panel mb-4" aria-label="Document filters">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
          <p className="flex items-center gap-2 text-sm font-semibold"><ListFilter size={16} className="text-primary" aria-hidden="true" />Filters</p>
          {(filtered || sort !== "NEWEST") && <Button size="sm" variant="ghost" onClick={clearFilters}><X size={14} /> Clear filters</Button>}
        </div>
        <div className="grid gap-3 min-[375px]:grid-cols-2 xl:grid-cols-[minmax(13rem,1fr)_minmax(10rem,.68fr)_minmax(10rem,.68fr)_minmax(10rem,.68fr)]">
          <label className="filter-field min-[375px]:max-sm:col-span-2">
            <span>Document title</span>
            <span className="relative"><Search size={17} aria-hidden="true" className="pointer-events-none absolute top-3.5 left-3 text-muted-foreground" />
              <Input className="h-11 pl-9 text-sm" type="search" value={search} onChange={(event) => setSearch(event.target.value)} maxLength={100} placeholder="Search documents" />
            </span>
          </label>
          <div className="filter-field">
            <span id="document-status-filter">Status</span>
            <Select value={status || "all"} onValueChange={(value) => setStatus(value === "all" ? "" : value as DocumentStatus)}>
              <SelectTrigger aria-labelledby="document-status-filter"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="all">All statuses</SelectItem><SelectItem value="awaiting">Awaiting signatures</SelectItem>
                {envelopeStatusLabels.map(({ value, label }) => <SelectItem key={value} value={value}>{label}</SelectItem>)}
              </SelectContent>
            </Select>
          </div>
          <label className="filter-field">
            <span className="flex items-center gap-1.5"><CalendarDays size={13} aria-hidden="true" /> Created on</span>
            <Input type="date" value={createdOn} onChange={(event) => { setUseRange(false); setCreatedOn(event.target.value); }} className="h-11 min-w-0 text-sm" />
          </label>
          <div className="filter-field min-[375px]:max-sm:col-span-2">
            <span id="document-sort-filter" className="flex items-center gap-1.5"><ArrowDownUp size={13} aria-hidden="true" /> Sort by date</span>
            <Select value={sort} onValueChange={(value) => setSort(value as typeof sort)}>
              <SelectTrigger aria-labelledby="document-sort-filter"><SelectValue /></SelectTrigger>
              <SelectContent><SelectItem value="NEWEST">Newest first</SelectItem><SelectItem value="OLDEST">Oldest first</SelectItem></SelectContent>
            </Select>
          </div>
        </div>
        {useRange && from && through && <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3 text-xs text-muted-foreground"><span>Created {from.toISOString().slice(0, 10)} through {through.toISOString().slice(0, 10)} (UTC)</span><Button size="sm" variant="ghost" onClick={() => setUseRange(false)}>Clear date range</Button></div>}
      </section>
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
            action={filtered ? undefined : <NewDocumentButton />} />
        </div>
      ) : <DocumentRows key={JSON.stringify([filterKey, cursors.at(-1)])} items={query.data.items} scrollBody />}
      {query.data && (
        <div className="mt-4 flex flex-wrap items-center justify-between gap-3 pr-12">
          <p className="text-xs text-muted-foreground" aria-live="polite">
            {query.data.totalCount === null ? `Page ${cursors.length}` : `${query.data.totalCount} ${query.data.totalCount === 1 ? "document" : "documents"}`}
          </p>
          {(cursors.length > 1 || query.data.pageInfo.hasNextPage) && <nav aria-label="Document pages" className="flex items-center gap-2">
            <Button size="icon" variant="outline" aria-label="Previous page" disabled={cursors.length === 1 || query.isFetching}
              onClick={() => setPaging({ key: filterKey, cursors: cursors.slice(0, -1) })}><ChevronLeft size={17} /></Button>
            <span className="px-2 text-xs font-medium">Page {cursors.length}</span>
            <Button size="icon" variant="outline" aria-label="Next page" disabled={!query.data.pageInfo.hasNextPage || query.isFetching}
              onClick={() => { const cursor = query.data.pageInfo.endCursor; if (cursor) setPaging({ key: filterKey, cursors: [...cursors, cursor] }); }}><ChevronRight size={17} /></Button>
          </nav>}
        </div>
      )}
    </div>
  );
}

