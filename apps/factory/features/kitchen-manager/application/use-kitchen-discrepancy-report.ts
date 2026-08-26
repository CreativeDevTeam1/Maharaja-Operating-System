"use client";

import { useQuery } from "@tanstack/react-query";
import { kitchenRequestsApi } from "@/lib/api";

export function useKitchenDiscrepancyReport() {
  const query = useQuery({
    queryKey: ["kitchen-discrepancy-report"],
    queryFn: () => kitchenRequestsApi.discrepancyHistory(),
  });

  const rows = query.data ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load discrepancy report."
    : null;

  return {
    status,
    rows,
    error,
    reload: async () => {
      await query.refetch();
    },
  };
}
