"use client";

import * as React from "react";
import type { FefoPickListResponse, KitchenRequestResponse } from "@maharaja/api/factory";
import { isConflict } from "@maharaja/api/errors";
import { kitchenRequestDispatchService } from "../infrastructure";

export type KitchenDispatchState = {
  requestId: string;
  pickList: FefoPickListResponse | null;
  result: KitchenRequestResponse | null;
  loading: boolean;
  dispatching: boolean;
  error: string | null;
  setRequestId(value: string): void;
  load(requestId?: string): Promise<FefoPickListResponse | null>;
  dispatch(): Promise<KitchenRequestResponse | null>;
};

export function useKitchenDispatch(initialRequestId = ""): KitchenDispatchState {
  const [requestId, setRequestId] = React.useState(initialRequestId);
  const [pickList, setPickList] = React.useState<FefoPickListResponse | null>(null);
  const [result, setResult] = React.useState<KitchenRequestResponse | null>(null);
  const [loading, setLoading] = React.useState(false);
  const [dispatching, setDispatching] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const load = React.useCallback(
    async (nextRequestId?: string) => {
      const id = (nextRequestId ?? requestId).trim();
      setRequestId(id);
      setError(null);
      setResult(null);

      if (!id) {
        setPickList(null);
        return null;
      }

      setLoading(true);
      try {
        const nextPickList = await kitchenRequestDispatchService.loadPickList(id);
        setPickList(nextPickList);
        kitchenRequestDispatchService.saveDispatchSnapshot({ requestId: id, pickList: nextPickList, result: null });
        return nextPickList;
      } catch (cause) {
        setPickList(null);
        setError(cause instanceof Error ? cause.message : "Failed to load FEFO pick list.");
        return null;
      } finally {
        setLoading(false);
      }
    },
    [requestId],
  );

  React.useEffect(() => {
    if (!initialRequestId.trim()) return;
    let active = true;
    queueMicrotask(() => {
      if (active) void load(initialRequestId);
    });
    return () => {
      active = false;
    };
  }, [initialRequestId, load]);

  const dispatch = React.useCallback(async () => {
    const id = requestId.trim();
    if (!id) {
      setError("Request ID is required.");
      return null;
    }
    if (!pickList) {
      setError("Load the pick list before dispatching.");
      return null;
    }

    setDispatching(true);
    setError(null);

    try {
      const nextResult = await kitchenRequestDispatchService.dispatch(id);
      setResult(nextResult);
      kitchenRequestDispatchService.saveDispatchSnapshot({ requestId: id, pickList, result: nextResult });
      return nextResult;
    } catch (cause) {
      if (isConflict(cause)) {
        try {
          const refreshedPickList = await kitchenRequestDispatchService.loadPickList(id);
          setPickList(refreshedPickList);
          kitchenRequestDispatchService.saveDispatchSnapshot({ requestId: id, pickList: refreshedPickList, result: null });
          setError(`${cause.message} Pick list refreshed. Review the updated batches and retry dispatch.`);
        } catch {
          setError(`${cause.message} Refresh the pick list and retry dispatch.`);
        }
        return null;
      }
      setError(cause instanceof Error ? cause.message : "Failed to dispatch request.");
      return null;
    } finally {
      setDispatching(false);
    }
  }, [pickList, requestId]);

  return { requestId, pickList, result, loading, dispatching, error, setRequestId, load, dispatch };
}

export function loadStoredDispatch() {
  return kitchenRequestDispatchService.loadDispatchSnapshot();
}
