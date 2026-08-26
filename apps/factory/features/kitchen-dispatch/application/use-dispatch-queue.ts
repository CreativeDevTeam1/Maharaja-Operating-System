"use client";

import { useQuery } from "@tanstack/react-query";
import { kitchenRequestDispatchService } from "../infrastructure";

export function useDispatchQueue() {
  const query = useQuery({
    queryKey: ["kitchen-dispatch-queue"],
    queryFn: async () => {
      const [rows, dispatchedRows] = await Promise.all([
        kitchenRequestDispatchService.listQueue(),
        kitchenRequestDispatchService.listDispatchedAwaitingConfirmation(),
      ]);
      return { rows, dispatchedRows };
    },
  });

  if (query.isLoading) return { status: "loading" as const, rows: [], dispatchedRows: [], error: null };
  if (query.isError) {
    return {
      status: "error" as const,
      rows: [],
      dispatchedRows: [],
      error: query.error instanceof Error ? query.error.message : "Failed to load queue",
    };
  }
  return { status: "ready" as const, rows: query.data?.rows ?? [], dispatchedRows: query.data?.dispatchedRows ?? [], error: null };
}
