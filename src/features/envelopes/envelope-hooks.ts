"use client";

import { useQuery } from "@tanstack/react-query";
import { envelopeService } from "./envelope-service";
import { envelopeDetailService } from "./envelope-detail-service";

export const envelopeQueryKeys = {
  all: ["envelopes"] as const,
  list: (filters: unknown) => ["envelopes", "list", filters] as const,
  detail: (id: string) => ["envelopes", "detail", id] as const,
};

export function useEnvelopeList(filters: Parameters<typeof envelopeService.list>[0] = {}, options?: { refetchOnWindowFocus?: boolean; refetchOnReconnect?: boolean }) {
  return useQuery({
    queryKey: envelopeQueryKeys.list(filters),
    queryFn: ({ signal }) => envelopeService.list(filters, signal),
    ...options,
  });
}

export function useEnvelopeDetail(id: string, pollWhileActive = false) {
  return useQuery({
    queryKey: envelopeQueryKeys.detail(id),
    queryFn: () => envelopeDetailService.get(id),
    enabled: Boolean(id),
    refetchInterval: pollWhileActive
      ? (query) => {
        const status = query.state.data?.status;
        return status === "SENT" || status === "IN_PROGRESS" || status === "FINALIZING"
          ? 5_000
          : false;
      }
      : false,
  });
}
