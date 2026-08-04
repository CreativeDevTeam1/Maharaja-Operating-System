"use client";

import * as React from "react";
import type { BranchDiscrepancyReportLineResponse } from "@maharaja/api/factory";
import { branchRequestsApi } from "@/lib/api";

type ReportState =
  | { status: "loading"; rows: BranchDiscrepancyReportLineResponse[]; error: null }
  | { status: "ready"; rows: BranchDiscrepancyReportLineResponse[]; error: null }
  | { status: "error"; rows: BranchDiscrepancyReportLineResponse[]; error: string };

export function useBranchDiscrepancyReport() {
  const [state, setState] = React.useState<ReportState>({ status: "loading", rows: [], error: null });

  const load = React.useCallback(() => {
    setState((current) => ({ status: "loading", rows: current.rows, error: null }));
    branchRequestsApi
      .discrepancyReport()
      .then((rows) => setState({ status: "ready", rows, error: null }))
      .catch((cause) => {
        setState({ status: "error", rows: [], error: cause instanceof Error ? cause.message : "Failed to load discrepancy report." });
      });
  }, []);

  React.useEffect(() => {
    load();
  }, [load]);

  return { ...state, reload: load };
}
