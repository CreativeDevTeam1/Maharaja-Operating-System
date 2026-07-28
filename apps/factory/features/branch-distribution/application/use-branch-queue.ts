"use client";

import * as React from "react";
import type { BranchLine } from "../domain/types";
import { filterDirectDistribution } from "../domain/filters";
import { branchRequestDispatchService } from "../infrastructure";

type QueueState =
  | { status: "loading"; rows: BranchLine[]; error: null }
  | { status: "ready"; rows: BranchLine[]; error: null }
  | { status: "error"; rows: BranchLine[]; error: string };

export function useBranchQueue() {
  const [state, setState] = React.useState<QueueState>({ status: "loading", rows: [], error: null });
  const [closingDiscrepancy, setClosingDiscrepancy] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);

  const load = React.useCallback((options?: { keepRows?: boolean }) => {
    if (!options?.keepRows) setState({ status: "loading", rows: [], error: null });
    branchRequestDispatchService
      .listQueue()
      .then((rows) => {
        setState({ status: "ready", rows: filterDirectDistribution(rows), error: null });
      })
      .catch((cause) => {
        setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load branch queue" });
      });
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const closeDiscrepancy = React.useCallback(async (requestId: string) => {
    setClosingDiscrepancy(requestId);
    setActionError(null);
    try {
      await branchRequestDispatchService.closeDiscrepancy(requestId);
      load({ keepRows: true });
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to close discrepancy.");
    } finally {
      setClosingDiscrepancy(null);
    }
  }, [load]);

  return { ...state, closingDiscrepancy, actionError, closeDiscrepancy, reload: load };
}
