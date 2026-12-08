"use client";

import { useQuery } from "@tanstack/react-query";
import { templateService } from "./template-service";

export const templateQueryKeys = {
  all: ["templates"] as const,
  list: (filters: unknown) => ["templates", "list", filters] as const,
};

export function useTemplateList(
  filters: Parameters<typeof templateService.list>[0] = {},
  enabled = true,
) {
  return useQuery({
    queryKey: templateQueryKeys.list(filters),
    queryFn: ({ signal }) => templateService.list(filters, signal),
    enabled,
  });
}
