"use client";

import * as React from "react";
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

export function useKitchenManagerWorkspace(): KitchenManagerWorkspaceController {
  const [state, setState] = React.useState<KitchenManagerWorkspaceState>({
    status: "loading",
    data: null,
    error: null,
  });
  const [confirming, setConfirming] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [receivedQtyByLineId, setReceivedQtyByLineId] = React.useState<Record<string, string>>({});

  const syncReceivedDefaults = React.useCallback((data: KitchenManagerWorkspace) => {
    setReceivedQtyByLineId((current) => {
      const next = { ...current };
      for (const delivery of data.deliveries) {
        for (const line of delivery.lines ?? []) {
          if (next[line.id] === undefined) next[line.id] = String(line.approvedQtyG);
        }
      }
      return next;
    });
  }, []);

  const load = React.useCallback(async () => {
    try {
      const data = await kitchenManagerService.getWorkspace();
      setState({ status: "ready", data, error: null });
      syncReceivedDefaults(data);
    } catch (cause) {
      setState({
        status: "error",
        data: null,
        error: cause instanceof Error ? cause.message : "Failed to load kitchen workspace",
      });
    }
  }, [syncReceivedDefaults]);

  React.useEffect(() => {
    let cancelled = false;
    kitchenManagerService
      .getWorkspace()
      .then((data) => {
        if (cancelled) return;
        setState({ status: "ready", data, error: null });
        syncReceivedDefaults(data);
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({
          status: "error",
          data: null,
          error: cause instanceof Error ? cause.message : "Failed to load kitchen workspace",
        });
      });
    return () => {
      cancelled = true;
    };
  }, [syncReceivedDefaults]);

  React.useEffect(() => {
    // ponytail: poll until a real push channel exists; swap to SignalR when the backend supports it.
    // A workspace load is now 7 API calls (requests, locations, SKUs, batches, exceptions), so this
    // only has to catch *other* users' changes — every local mutation calls load() directly.
    const interval = window.setInterval(() => {
      void load();
    }, 15000);
    return () => window.clearInterval(interval);
  }, [load]);

  const updateReceivedQty = React.useCallback((lineId: string, value: string) => {
    setReceivedQtyByLineId((current) => ({ ...current, [lineId]: value }));
  }, []);

  const confirmDelivery = React.useCallback(async (requestId: string, discrepancyNote?: DiscrepancyNoteInput) => {
    const delivery = state.status === "ready" ? state.data.deliveries.find((item) => item.requestId === requestId) : undefined;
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
  }, [load, receivedQtyByLineId, state]);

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

  return { ...state, confirming, actionError, receivedQtyByLineId, updateReceivedQty, confirmDelivery, approveRequest, rejectRequest, submitDiscrepancyReport, reload: load };
}
