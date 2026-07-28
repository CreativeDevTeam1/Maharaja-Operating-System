"use client";

import * as React from "react";
import type { BranchRequestResponse, FefoPickListResponse } from "@maharaja/api/factory";
import { loadStoredBranchDispatch } from "./use-branch-dispatch-draft";

type BranchDispatchSnapshot = {
  requestId: string;
  pickList: FefoPickListResponse;
  result: BranchRequestResponse | null;
};

export function useBranchDispatchResult(requestId?: string): BranchDispatchSnapshot | null {
  const [snapshot, setSnapshot] = React.useState<BranchDispatchSnapshot | null>(() => {
    const stored = loadStoredBranchDispatch();
    if (!stored) return null;
    if (requestId && stored.requestId !== requestId) return null;
    return stored;
  });

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      const stored = loadStoredBranchDispatch();
      if (!active || !stored) return;
      if (requestId && stored.requestId !== requestId) return;
      setSnapshot(stored);
    });
    return () => {
      active = false;
    };
  }, [requestId]);

  return snapshot;
}
