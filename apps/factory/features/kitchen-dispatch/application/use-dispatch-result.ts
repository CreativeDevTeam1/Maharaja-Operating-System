"use client";

import * as React from "react";
import type { FefoPickListResponse, KitchenRequestResponse } from "@maharaja/api/factory";
import { loadStoredDispatch } from "./use-kitchen-dispatch";

type DispatchSnapshot = {
  requestId: string;
  pickList: FefoPickListResponse;
  result: KitchenRequestResponse | null;
};

export function useDispatchResult(requestId?: string): DispatchSnapshot | null {
  const [snapshot, setSnapshot] = React.useState<DispatchSnapshot | null>(() => {
    const stored = loadStoredDispatch();
    if (!stored) return null;
    if (requestId && stored.requestId !== requestId) return null;
    return stored;
  });

  React.useEffect(() => {
    let active = true;
    queueMicrotask(() => {
      const stored = loadStoredDispatch();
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
