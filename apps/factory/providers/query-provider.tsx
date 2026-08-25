"use client";

import * as React from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { PersistQueryClientProvider } from "@tanstack/react-query-persist-client";
import { createSyncStoragePersister } from "@tanstack/query-sync-storage-persister";

/**
 * Data that's already been fetched once should still be visible — read-only —
 * if the connection drops mid-session. React Query's in-memory cache already
 * gives us "show the last good response while refetching"; the persister below
 * additionally survives a full page reload/navigation while offline, which a
 * plain in-memory cache would lose.
 *
 * Kept out of `factory-providers.tsx` (which wires auth) since this has no
 * dependency on the session — it just needs to sit above whatever reads it.
 */
const MAX_CACHE_AGE_MS = 24 * 60 * 60 * 1000; // stale data older than this is dropped, not shown

function createQueryClient() {
  return new QueryClient({
    defaultOptions: {
      queries: {
        // Data is "fresh enough to show without a spinner" for 60s, then React
        // Query quietly refetches in the background on the next mount/focus —
        // the UI keeps showing the last good value throughout, it never blanks
        // out to a loading state just because a refetch kicked off.
        staleTime: 60_000,
        // How long an unused query stays in the cache (and therefore
        // persisted) before eviction. Matches MAX_CACHE_AGE_MS below.
        gcTime: MAX_CACHE_AGE_MS,
        // A network error while offline shouldn't spin through retries —
        // the cached value (if any) should show immediately instead.
        retry: (failureCount, error) => {
          if (typeof navigator !== "undefined" && !navigator.onLine) return false;
          return failureCount < 2;
        },
      },
    },
  });
}

export function QueryProvider({ children }: { children: React.ReactNode }) {
  const [queryClient] = React.useState(createQueryClient);
  const [persister] = React.useState(() =>
    typeof window === "undefined"
      ? undefined
      : createSyncStoragePersister({ storage: window.localStorage, key: "maharaja_query_cache" }),
  );

  // No storage during SSR/build — still provide the QueryClient itself (every
  // useQuery call needs one in context, SSR pass included), just without the
  // persister, which touches `window` and only exists once hydrated client-side.
  if (!persister) {
    return <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>;
  }

  return (
    <PersistQueryClientProvider
      client={queryClient}
      persistOptions={{ persister, maxAge: MAX_CACHE_AGE_MS }}
    >
      {children}
    </PersistQueryClientProvider>
  );
}
