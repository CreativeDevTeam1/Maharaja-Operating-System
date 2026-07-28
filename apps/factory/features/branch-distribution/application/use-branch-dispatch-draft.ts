"use client";

import * as React from "react";
import type { BranchRequestResponse, FefoPickListResponse } from "@maharaja/api/factory";
import { branchRequestDispatchService } from "../infrastructure";

export type BranchDispatchController = {
  requestId: string;
  pickList: FefoPickListResponse | null;
  result: BranchRequestResponse | null;
  loading: boolean;
  dispatching: boolean;
  error: string | null;
  setRequestId(value: string): void;
  load(requestId?: string): Promise<FefoPickListResponse | null>;
  dispatch(): Promise<BranchRequestResponse | null>;
};

export function useBranchDispatchDraft(initialRequestId = ""): BranchDispatchController {
  const [requestId, setRequestId] = React.useState(initialRequestId);
  const [pickList, setPickList] = React.useState<FefoPickListResponse | null>(null);
  const [result, setResult] = React.useState<BranchRequestResponse | null>(null);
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
        const nextPickList = await branchRequestDispatchService.loadPickList(id);
        setPickList(nextPickList);
        branchRequestDispatchService.saveDispatchSnapshot({ requestId: id, pickList: nextPickList, result: null });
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
      setError("Branch request ID is required.");
      return null;
    }
    if (!pickList) {
      setError("Load the pick list before dispatching.");
      return null;
    }

    setDispatching(true);
    setError(null);

    try {
      const nextResult = await branchRequestDispatchService.dispatch(id);
      setResult(nextResult);
      branchRequestDispatchService.saveDispatchSnapshot({ requestId: id, pickList, result: nextResult });
      return nextResult;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to dispatch branch request.");
      return null;
    } finally {
      setDispatching(false);
    }
  }, [pickList, requestId]);

  return { requestId, pickList, result, loading, dispatching, error, setRequestId, load, dispatch };
}

export function loadStoredBranchDispatch() {
  return branchRequestDispatchService.loadDispatchSnapshot();
}
