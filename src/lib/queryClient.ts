import { QueryClient } from "@tanstack/react-query"

import { ApiError } from "@/api/bookingApi"

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Only this page changes the booking. No background refetch means nothing can
        // overwrite an optimistic update or turn a loaded page into an error page.
        staleTime: Infinity,
        // The mock needs no network, so being offline must not pause a request.
        networkMode: "always",
        retry: (failureCount, error) =>
          failureCount < 1 && error instanceof ApiError && error.status >= 500,
        retryDelay: 200,
      },
      mutations: {
        networkMode: "always",
        // The customer sees the failure and retries.
        retry: false,
      },
    },
  })
}
