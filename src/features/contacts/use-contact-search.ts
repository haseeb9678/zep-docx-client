"use client";

import { useEffect, useState } from "react";
import { useInfiniteQuery } from "@tanstack/react-query";
import { contactQueryKey, contactService, type ContactSort } from "./contact-service";

export function useContactSearch(search: string, sort: ContactSort, first: number, enabled = true) {
  const [debounced, setDebounced] = useState(search.trim());
  useEffect(() => {
    const timer = window.setTimeout(() => setDebounced(search.trim()), 300);
    return () => window.clearTimeout(timer);
  }, [search]);

  const query = useInfiniteQuery({
    queryKey: [...contactQueryKey, debounced, sort, first],
    queryFn: ({ pageParam, signal }) => contactService.list(debounced, sort, first, pageParam, signal),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (page) => page.pageInfo.endCursor ?? undefined,
    enabled: enabled && search.trim() === debounced,
    staleTime: 30_000,
  });

  const items = new Map(query.data?.pages.flatMap(({ items }) => items.map((item) => [item.id, item] as const)));
  return { ...query, items: [...items.values()], isDebouncing: search.trim() !== debounced };
}
