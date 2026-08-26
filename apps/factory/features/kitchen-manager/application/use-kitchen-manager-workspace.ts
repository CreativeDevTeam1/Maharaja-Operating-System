"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import type { DiscrepancyNoteInput, KitchenManagerWorkspace } from "../domain/types";
import { kitchenManagerService } from "../infrastructure";

export type KitchenManagerWorkspaceState =
  | { status: "loading"; data: null; error: null }
  | { status: "ready"; data: KitchenManagerWorkspace; error: null }
  | { status: "error"; data: null; error: string };

export type KitchenManagerWorkspaceController = KitchenManagerWorkspaceState & {
  confirming: string | null;
  actionError: string | null;
  receivedQtyByLineId: Record<string, string>;
  updateReceivedQty(lineId: string, value: string): void;
  confirmDelivery(requestId: string, discrepancyNote?: DiscrepancyNoteInput): Promise<void>;
  approveRequest(requestId: string): Promise<void>;
  rejectRequest(requestId: string, reason: string): Promise<void>;
  submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]): Promise<boolean>;
  reload(): Promise<void>;
};

const queryKey = ["kitchen-manager-workspace"] as const;

export function useKitchenManagerWorkspace(): KitchenManagerWorkspaceController {
  const [confirming, setConfirming] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [receivedQtyByLineId, setReceivedQtyByLineId] = React.useState<Record<string, string>>({});

  const query = useQuery({
    queryKey,
    queryFn: () => kitchenManagerService.getWorkspace(),
    // ponytail: poll until a real push channel exists; swap to SignalR when the backend supports it.
    // A workspace load is now 7 API calls (requests, locations, SKUs, batches, exceptions), so this
    // only has to catch *other* users' changes — every local mutation invalidates the query directly.
    refetchInterval: 15000,
  });

  React.useEffect(() => {
    if (!query.data) return;
    setReceivedQtyByLineId((current) => {
      const next = { ...current };
      for (const delivery of query.data.deliveries) {
        for (const line of delivery.lines ?? []) {
          if (next[line.id] === undefined) next[line.id] = String(line.approvedQtyG);
        }
      }
      return next;
    });
  }, [query.data]);

  const load = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  const updateReceivedQty = React.useCallback((lineId: string, value: string) => {
    setReceivedQtyByLineId((current) => ({ ...current, [lineId]: value }));
  }, []);

  const confirmDelivery = React.useCallback(async (requestId: string, discrepancyNote?: DiscrepancyNoteInput) => {
    const delivery = query.data?.deliveries.find((item) => item.requestId === requestId);
    const lines = delivery?.lines ?? [];
    setConfirming(requestId);
    setActionError(null);
    try {
      const payload = Object.fromEntries(
        lines.map((line) => {
          const value = Number(receivedQtyByLineId[line.id] ?? line.approvedQtyG);
          return [line.id, Number.isFinite(value) ? value : line.approvedQtyG];
        }),
      );
      await kitchenManagerService.confirmDelivery(requestId, payload, discrepancyNote);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to confirm delivery.");
    } finally {
      setConfirming(null);
    }
  }, [load, receivedQtyByLineId, query.data]);

  const approveRequest = React.useCallback(async (requestId: string) => {
    setConfirming(requestId);
    setActionError(null);
    try {
      await kitchenManagerService.approveRequest(requestId);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to approve kitchen request.");
    } finally {
      setConfirming(null);
    }
  }, [load]);

  const rejectRequest = React.useCallback(async (requestId: string, reason: string) => {
    setConfirming(requestId);
    setActionError(null);
    try {
      await kitchenManagerService.rejectRequest(requestId, reason);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to reject kitchen request.");
    } finally {
      setConfirming(null);
    }
  }, [load]);

  const submitDiscrepancyReport = React.useCallback(async (requestId: string, notes: string, costImpact: number | null, files: File[]) => {
    setConfirming(requestId);
    setActionError(null);
    try {
      await kitchenManagerService.submitDiscrepancyReport(requestId, notes, costImpact, files);
      await load();
      return true;
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to submit discrepancy report.");
      return false;
    } finally {
      setConfirming(null);
    }
  }, [load]);

  const state: KitchenManagerWorkspaceState = query.isLoading
    ? { status: "loading", data: null, error: null }
    : query.isError
      ? { status: "error", data: null, error: query.error instanceof Error ? query.error.message : "Failed to load kitchen workspace" }
      : { status: "ready", data: query.data!, error: null };

  return { ...state, confirming, actionError, receivedQtyByLineId, updateReceivedQty, confirmDelivery, approveRequest, rejectRequest, submitDiscrepancyReport, reload: load };
}
