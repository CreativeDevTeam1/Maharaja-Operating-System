"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { BranchLine } from "../domain/types";
import { filterDirectDistribution } from "../domain/filters";
import { branchRequestDispatchService } from "../infrastructure";
import { useFactoryTranslation } from "../../../lib";

export function useBranchQueue() {
  const { language } = useFactoryTranslation();
  const queryClient = useQueryClient();
  const [closingDiscrepancy, setClosingDiscrepancy] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const queryKey = React.useMemo(() => ["branch-queue", language] as const, [language]);

  const query = useQuery({
    queryKey,
    queryFn: async () => filterDirectDistribution(await branchRequestDispatchService.listQueue(language)),
  });

  const rows = query.data ?? [];
  const status = query.isLoading ? "loading" : query.isError ? "error" : "ready";
  const error = query.isError
    ? query.error instanceof Error
      ? query.error.message
      : "Failed to load branch queue"
    : null;

  const reload = React.useCallback(
    async (_options?: { keepRows?: boolean }) => {
      await query.refetch();
    },
    [query],
  );

  const closeDiscrepancy = React.useCallback(
    async (requestId: string, resolutionNote: string) => {
      setClosingDiscrepancy(requestId);
      setActionError(null);
      try {
        await branchRequestDispatchService.closeDiscrepancy(requestId, resolutionNote);
        await queryClient.invalidateQueries({ queryKey });
      } catch (cause) {
        setActionError(cause instanceof Error ? cause.message : "Failed to close discrepancy.");
      } finally {
        setClosingDiscrepancy(null);
      }
    },
    [queryClient, queryKey],
  );

  return { status, rows, error, closingDiscrepancy, actionError, closeDiscrepancy, reload };
}
