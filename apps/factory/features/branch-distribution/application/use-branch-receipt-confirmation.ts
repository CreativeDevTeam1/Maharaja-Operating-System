"use client";

import * as React from "react";
import type { BranchRequestResponse } from "@maharaja/api/factory";
import { branchRequestDispatchService } from "../infrastructure";

type BranchReceiptState =
  | { status: "loading"; rows: BranchRequestResponse[]; error: null }
  | { status: "ready"; rows: BranchRequestResponse[]; error: null }
  | { status: "error"; rows: BranchRequestResponse[]; error: string };

export function useBranchReceiptConfirmation() {
  const [state, setState] = React.useState<BranchReceiptState>({ status: "loading", rows: [], error: null });
  const [confirming, setConfirming] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [receivedQtyByLineId, setReceivedQtyByLineId] = React.useState<Record<string, string>>({});

  const load = React.useCallback(async () => {
    try {
      const rows = await branchRequestDispatchService.listReceiptQueue();
      setState({ status: "ready", rows, error: null });
      setReceivedQtyByLineId((current) => {
        const next = { ...current };
        for (const request of rows) {
          for (const line of request.lines) {
            if (next[line.id] === undefined) next[line.id] = String(line.dispatchedQtyG ?? line.approvedQtyG ?? 0);
          }
        }
        return next;
      });
    } catch (cause) {
      setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load branch receipt queue." });
    }
  }, []);

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      if (active) void load();
    });
    return () => {
      active = false;
    };
  }, [load]);

  const updateReceivedQty = React.useCallback((lineId: string, value: string) => {
    setReceivedQtyByLineId((current) => ({ ...current, [lineId]: value }));
  }, []);

  const confirm = React.useCallback(async (request: BranchRequestResponse) => {
    setConfirming(request.id);
    setActionError(null);
    try {
      const payload = Object.fromEntries(
        request.lines.map((line) => {
          const fallback = line.dispatchedQtyG ?? line.approvedQtyG ?? 0;
          const value = Number(receivedQtyByLineId[line.id] ?? fallback);
          return [line.id, Number.isFinite(value) ? value : fallback];
        }),
      ) as Record<string, number>;
      await branchRequestDispatchService.confirmReceipt(request.id, payload);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to confirm branch receipt.");
    } finally {
      setConfirming(null);
    }
  }, [load, receivedQtyByLineId]);

  return { ...state, confirming, actionError, receivedQtyByLineId, updateReceivedQty, confirm, reload: load };
}
