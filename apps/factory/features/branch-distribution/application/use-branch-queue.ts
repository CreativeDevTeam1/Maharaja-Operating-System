"use client";

import * as React from "react";
import type { BranchLine } from "../domain/types";
import { filterDirectDistribution } from "../domain/filters";
import { BranchDistributionService } from "./branch-distribution-service";
import { MockBranchDistributionRepository } from "../infrastructure/mock-branch-distribution-repository";

const service = new BranchDistributionService(new MockBranchDistributionRepository());

type QueueState =
  | { status: "loading"; rows: BranchLine[]; error: null }
  | { status: "ready"; rows: BranchLine[]; error: null }
  | { status: "error"; rows: BranchLine[]; error: string };

export function useBranchQueue() {
  const [state, setState] = React.useState<QueueState>({ status: "loading", rows: [], error: null });

  React.useEffect(() => {
    let cancelled = false;
    service
      .listQueue()
      .then((rows) => {
        if (cancelled) return;
        setState({ status: "ready", rows: filterDirectDistribution(rows), error: null });
      })
      .catch((cause) => {
        if (cancelled) return;
        setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load branch queue" });
      });
    return () => {
      cancelled = true;
    };
  }, []);

  return state;
}
