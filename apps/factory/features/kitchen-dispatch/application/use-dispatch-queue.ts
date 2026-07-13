"use client";

import * as React from "react";
import type { DispatchQueueRow } from "../domain/types";
import { kitchenRequestDispatchService } from "../infrastructure";

type QueueState =
  | { status: "loading"; rows: DispatchQueueRow[]; dispatchedRows: DispatchQueueRow[]; error: null }
  | { status: "ready"; rows: DispatchQueueRow[]; dispatchedRows: DispatchQueueRow[]; error: null }
  | { status: "error"; rows: DispatchQueueRow[]; dispatchedRows: DispatchQueueRow[]; error: string };

export function useDispatchQueue() {
  const [state, setState] = React.useState<QueueState>({ status: "loading", rows: [], dispatchedRows: [], error: null });

  React.useEffect(() => {
    let cancelled = false;
    Promise.all([
      kitchenRequestDispatchService.listQueue(),
      kitchenRequestDispatchService.listDispatchedAwaitingConfirmation(),
    ])
      .then(([rows, dispatchedRows]) => {
        if (cancelled) return;
        setState({ status: "ready", rows, dispatchedRows, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({
          status: "error",
          rows: [],
          dispatchedRows: [],
          error: cause instanceof Error ? cause.message : "Failed to load queue",
        });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
