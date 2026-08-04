"use client";

import * as React from "react";
import type { KitchenDiscrepancyReportLineResponse } from "@maharaja/api/factory";
import { kitchenRequestsApi } from "@/lib/api";

type ReportState =
  | { status: "loading"; rows: KitchenDiscrepancyReportLineResponse[]; error: null }
  | { status: "ready"; rows: KitchenDiscrepancyReportLineResponse[]; error: null }
  | { status: "error"; rows: KitchenDiscrepancyReportLineResponse[]; error: string };

export function useKitchenDiscrepancyReport() {
  const [state, setState] = React.useState<ReportState>({ status: "loading", rows: [], error: null });

  const load = React.useCallback(() => {
    setState((current) => ({ status: "loading", rows: current.rows, error: null }));
    kitchenRequestsApi
      .discrepancyHistory()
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
