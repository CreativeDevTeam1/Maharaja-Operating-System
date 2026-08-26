"use client";

import { useQuery } from "@tanstack/react-query";
import { inventoryApi } from "@/lib/api";

export function useStockBatches(skuId?: string, locationId?: string) {
  const query = useQuery({
    queryKey: ["stock-batches", { skuId, locationId }],
    queryFn: () => inventoryApi.batches({ skuId: skuId as string, locationId: locationId as string }),
    enabled: Boolean(skuId && locationId),
  });

  if (!skuId || !locationId) {
    return { status: "idle" as const, batches: [], error: null };
  }
  if (query.isLoading) return { status: "loading" as const, batches: [], error: null };
  if (query.isError) {
    return {
      status: "error" as const,
      batches: [],
      error: query.error instanceof Error ? query.error.message : "Unable to load batch cost breakdown.",
    };
  }
  return { status: "ready" as const, batches: query.data ?? [], error: null };
}
