"use client";

import * as React from "react";
import type { DispatchQueueRow } from "../domain/types";
import { kitchenRequestDispatchService } from "../infrastructure";

type QueueState =
  | { status: "loading"; rows: DispatchQueueRow[]; error: null }
  | { status: "ready"; rows: DispatchQueueRow[]; error: null }
  | { status: "error"; rows: DispatchQueueRow[]; error: string };

export function useDispatchQueue() {
  const [state, setState] = React.useState<QueueState>({ status: "loading", rows: [], error: null });

  React.useEffect(() => {
    let cancelled = false;
    kitchenRequestDispatchService
      .listQueue()
      .then((rows) => {
        if (cancelled) return;
        setState({ status: "ready", rows, error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load queue" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
