"use client";

import * as React from "react";
import type { StockBatchResponse } from "@maharaja/api";
import { inventoryApi } from "@/lib/api";

type StockBatchesState =
  | { status: "idle"; batches: []; error: null }
  | { status: "loading"; batches: []; error: null }
  | { status: "error"; batches: []; error: string }
  | { status: "ready"; batches: StockBatchResponse[]; error: null };

const IDLE: StockBatchesState = { status: "idle", batches: [], error: null };

export function useStockBatches(skuId?: string, locationId?: string) {
  const [state, setState] = React.useState<StockBatchesState>(IDLE);

  React.useEffect(() => {
    if (!skuId || !locationId) {
      setState(IDLE);
      return;
    }
    let active = true;
    setState({ status: "loading", batches: [], error: null });

    inventoryApi
      .batches({ skuId, locationId })
      .then((batches) => {
        if (active) setState({ status: "ready", batches, error: null });
      })
      .catch((error) => {
        if (active) {
          setState({
            status: "error",
            batches: [],
            error: error instanceof Error ? error.message : "Unable to load batch cost breakdown.",
          });
        }
      });

    return () => {
      active = false;
    };
  }, [skuId, locationId]);

  return state;
}
