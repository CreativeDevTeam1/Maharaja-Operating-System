"use client";

import * as React from "react";
import type { SavedReceiptSummary } from "../domain/types";
import { goodsReceiptService } from "../infrastructure";

type SavedReceiptsState =
  | { status: "loading"; receipts: SavedReceiptSummary[]; error: null }
  | { status: "ready"; receipts: SavedReceiptSummary[]; error: null }
  | { status: "error"; receipts: SavedReceiptSummary[]; error: string };

export function useSavedReceipts(status?: string): SavedReceiptsState {
  const [state, setState] = React.useState<SavedReceiptsState>({
    status: "loading",
    receipts: [],
    error: null,
  });

  React.useEffect(() => {
    let cancelled = false;

    goodsReceiptService
      .listSaved(status)
      .then((receipts) => {
        if (cancelled) return;
        setState({ status: "ready", receipts, error: null });
      })
      .catch((error) => {
        if (cancelled) return;
        setState({
          status: "error",
          receipts: [],
          error: error instanceof Error ? error.message : "Unable to load saved receipts.",
        });
      });

    return () => {
      cancelled = true;
    };
  }, [status]);

  return state;
}
