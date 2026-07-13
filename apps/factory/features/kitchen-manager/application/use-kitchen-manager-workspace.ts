"use client";

import * as React from "react";
import type { KitchenManagerWorkspace } from "../domain/types";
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
  confirmDelivery(requestId: string): Promise<void>;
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
    // ponytail: poll every 2s until a real push channel exists; swap to SignalR when backend supports it.
    const interval = window.setInterval(() => {
      void load();
    }, 2000);
    return () => window.clearInterval(interval);
  }, [load]);

  const updateReceivedQty = React.useCallback((lineId: string, value: string) => {
    setReceivedQtyByLineId((current) => ({ ...current, [lineId]: value }));
  }, []);

  const confirmDelivery = React.useCallback(async (requestId: string) => {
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
      await kitchenManagerService.confirmDelivery(requestId, payload);
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Failed to confirm delivery.");
    } finally {
      setConfirming(null);
    }
  }, [load, receivedQtyByLineId, state]);

  return { ...state, confirming, actionError, receivedQtyByLineId, updateReceivedQty, confirmDelivery, reload: load };
}
