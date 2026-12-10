"use client";

import { useQuery } from "@tanstack/react-query";
import { templateService } from "./template-service";

export function useTemplateReadiness(id: string, version: number | undefined, enabled = true) {
  const canValidate = Boolean(id && version !== undefined && enabled);
  const query = useQuery({
    queryKey: ["templates", "readiness", id, version],
    queryFn: ({ signal }) => templateService.validate(id, signal),
    enabled: canValidate,
  });
  const result = query.data?.configurationVersion === version ? query.data : undefined;
  return {
    ...query,
    result,
    ready: canValidate && Boolean(result?.valid) && !query.isFetching && !query.isError,
  };
}
