import { QueryClient } from "@tanstack/react-query";
import { GraphQLRequestError } from "@/lib/graphql-client";

export function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        gcTime: 5 * 60_000,
        refetchOnWindowFocus: false,
        retry: (failureCount, error) =>
          failureCount < 1 &&
          !(error instanceof GraphQLRequestError && error.isAuthenticationError),
      },
      mutations: {
        retry: false,
      },
    },
  });
}
