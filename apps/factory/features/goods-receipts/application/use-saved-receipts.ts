"use client";

import { useQuery } from "@tanstack/react-query";
import { goodsReceiptService } from "../infrastructure";

export function useSavedReceipts(status?: string) {
  const query = useQuery({
    queryKey: ["saved-receipts", { status }],
    queryFn: () => goodsReceiptService.listSaved(status),
  });

  if (query.isLoading) return { status: "loading" as const, receipts: [], error: null };
  if (query.isError) {
    return {
      status: "error" as const,
      receipts: [],
      error: query.error instanceof Error ? query.error.message : "Unable to load saved receipts.",
    };
  }
  return { status: "ready" as const, receipts: query.data ?? [], error: null };
}
