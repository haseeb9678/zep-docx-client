"use client";

import * as Popover from "@radix-ui/react-popover";
import { useInfiniteQuery } from "@tanstack/react-query";
import { Command } from "cmdk";
import { Check, ChevronsUpDown, FileText, Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useId, useState } from "react";
import { RequiredMark } from "@/components/shared/required-mark";
import { Button } from "@/components/ui/button";
import type { TemplateSummary } from "@/types/api";
import { templateQueryKeys } from "./template-hooks";
import { templateService } from "./template-service";

export function TemplatePicker({ template, onSelect, disabled }: {
  template: TemplateSummary | null;
  onSelect: (template: TemplateSummary) => void;
  disabled?: boolean;
}) {
  const labelId = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const waiting = search.trim() !== debouncedSearch;
  useEffect(() => {
    const timer = window.setTimeout(() => setDebouncedSearch(search.trim()), 250);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useInfiniteQuery({
    queryKey: [...templateQueryKeys.all, "picker", debouncedSearch],
    initialPageParam: undefined as string | undefined,
    queryFn: ({ pageParam, signal }) => templateService.list({
      first: 20, after: pageParam, status: "ACTIVE", search: debouncedSearch || undefined,
    }, signal),
    getNextPageParam: (page) => page.pageInfo.endCursor ?? undefined,
    enabled: open && !waiting,
  });

  const items = waiting ? [] : query.data?.pages.flatMap(({ items }) => items) ?? [];
  const templates = [...new Map(items.map((item) => [item.id, item])).values()];

  const changeOpen = (next: boolean) => {
    setOpen(next);
    if (!next) {
      setSearch("");
      setDebouncedSearch("");
    }
  };

  return (
    <div className="grid min-w-0 gap-2 text-sm font-medium">
      <span id={labelId}>Template<RequiredMark /></span>
      <Popover.Root open={open && !disabled} onOpenChange={changeOpen}>
        <Popover.Trigger asChild>
          <Button type="button" variant="outline" aria-labelledby={labelId} aria-describedby={template ? `${labelId}-selection` : undefined}
            disabled={disabled} title={template?.name} className="h-11 w-full min-w-0 justify-between gap-3">
            <FileText size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
            <span id={`${labelId}-selection`} className="min-w-0 flex-1 truncate text-left">
              {template?.name ?? "Select a template"}
            </span>
            <ChevronsUpDown size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
          </Button>
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Content align="start" sideOffset={6}
            className="select-menu z-50 w-(--radix-popover-trigger-width) max-w-(--radix-popover-content-available-width) overflow-hidden rounded-xl border bg-popover text-popover-foreground shadow-lg">
            <Command label="Search active templates" shouldFilter={false} className="flex max-h-[min(21rem,var(--radix-popover-content-available-height))] min-w-0 flex-col">
              <div className="flex shrink-0 items-center gap-2 border-b px-3">
                <Search size={16} aria-hidden="true" className="shrink-0 text-muted-foreground" />
                <Command.Input autoFocus maxLength={100} value={search} onValueChange={setSearch}
                  placeholder="Search templates…" className="h-11 min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-muted-foreground" />
              </div>
              <Command.List aria-busy={waiting || query.isFetching} className="min-h-0 overflow-y-auto p-1">
                {waiting || query.isPending ? (
                  <Command.Loading className="px-3 py-4 text-sm text-muted-foreground">Searching templates…</Command.Loading>
                ) : (
                  <>
                    {query.isError && templates.length === 0 && <p role="alert" className="px-3 py-4 text-sm text-destructive">Could not load templates.</p>}
                    {query.isSuccess && templates.length === 0 && (
                      <Command.Empty className="px-3 py-4 text-sm text-muted-foreground">
                        {debouncedSearch ? "No matching templates." : "No active templates."}
                      </Command.Empty>
                    )}
                    {templates.map((item) => (
                      <Command.Item key={item.id} value={item.id} onSelect={() => {
                        onSelect(item);
                        changeOpen(false);
                      }} className="flex min-w-0 cursor-default items-start gap-2 rounded-lg px-3 py-2 text-sm data-[selected=true]:bg-accent">
                        <span className="min-w-0 flex-1 wrap-anywhere">{item.name}</span>
                        {template?.id === item.id && <Check size={16} aria-label="Current template" className="mt-0.5 shrink-0 text-primary" />}
                      </Command.Item>
                    ))}
                  </>
                )}
              </Command.List>
              {!waiting && !debouncedSearch && query.isSuccess && templates.length === 0 && (
                <Link href="/templates" className="shrink-0 border-t px-3 py-2 text-sm text-primary hover:underline">Manage templates</Link>
              )}
              {!waiting && (query.isError || query.hasNextPage) && (
                <div className="shrink-0 border-t p-1">
                  <Button type="button" variant="ghost" size="sm" className="w-full" disabled={query.isFetching}
                    onClick={() => void (query.isError && !query.isFetchNextPageError ? query.refetch() : query.fetchNextPage())}>
                    {query.isFetchingNextPage ? "Loading…" : query.isError ? "Retry" : "Load more templates"}
                  </Button>
                </div>
              )}
            </Command>
          </Popover.Content>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
