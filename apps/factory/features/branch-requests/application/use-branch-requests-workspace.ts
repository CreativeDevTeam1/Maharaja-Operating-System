"use client";

import * as React from "react";
import type { BranchAvailabilityResponse, BranchCostReportResponse, BranchRequestResponse, LocationResponse, Sku } from "@maharaja/api/factory";
import { branchRequestsApi, locationsApi, skusApi } from "@/lib/api";

type BranchRequestsState =
  | { status: "loading"; rows: BranchRequestResponse[]; availability: BranchAvailabilityResponse[]; cost: BranchCostReportResponse | null; skus: Sku[]; branches: LocationResponse[]; error: null }
  | { status: "ready"; rows: BranchRequestResponse[]; availability: BranchAvailabilityResponse[]; cost: BranchCostReportResponse | null; skus: Sku[]; branches: LocationResponse[]; error: null }
  | { status: "error"; rows: BranchRequestResponse[]; availability: BranchAvailabilityResponse[]; cost: BranchCostReportResponse | null; skus: Sku[]; branches: LocationResponse[]; error: string };

export function useBranchRequestsWorkspace() {
  const [state, setState] = React.useState<BranchRequestsState>({ status: "loading", rows: [], availability: [], cost: null, skus: [], branches: [], error: null });
  const [draft, setDraft] = React.useState({ branchLocationId: "", externalRequestNumber: "", skuId: "", requestedQtyG: "1000", needByDate: "" });
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [partialQty, setPartialQty] = React.useState<Record<string, string>>({});

  const load = React.useCallback(async () => {
    try {
      const [rows, skus, branches] = await Promise.all([
        branchRequestsApi.list({ limit: 100, offset: 0 }),
        skusApi.list({ includeInactive: false }).catch(() => [] as Sku[]),
        locationsApi.list({ type: "Branch", isActive: true }).catch(() => [] as LocationResponse[]),
      ]);
      setState((current) => ({ ...current, status: "ready", rows, skus, branches, error: null }));
      setDraft((current) => ({
        ...current,
        branchLocationId: current.branchLocationId || branches[0]?.id || "",
        skuId: current.skuId || skus[0]?.id || "",
      }));
    } catch (cause) {
      setState((current) => ({ ...current, status: "error", error: cause instanceof Error ? cause.message : "Failed to load branch requests." }));
    }
  }, []);

  React.useEffect(() => {
    void load();
  }, [load]);

  async function run(action: () => Promise<void>) {
    setActionError(null);
    try {
      await action();
      await load();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Branch request action failed.");
    }
  }

  const create = () => run(async () => {
    await branchRequestsApi.create({
      branchLocationId: draft.branchLocationId,
      externalRequestNumber: draft.externalRequestNumber || null,
      lines: [{ skuId: draft.skuId, requestedQtyG: Number(draft.requestedQtyG), needByDate: new Date(draft.needByDate).toISOString() }],
    });
  });

  const loadAvailability = async (id: string) => {
    const availability = await branchRequestsApi.availability(id);
    const cost = await branchRequestsApi.costReport(id).catch(() => null);
    setState((current) => ({ ...current, availability, cost }));
  };

  const approvePartial = (request: BranchRequestResponse) => run(async () => {
    await branchRequestsApi.approvePartial(request.id, {
      approvedQtyByLineId: Object.fromEntries(request.lines.map((line) => [line.id, Number(partialQty[line.id] ?? line.requestedQtyG)])),
    });
  });

  return {
    ...state,
    draft,
    partialQty,
    actionError,
    canCreate: Boolean(draft.branchLocationId && draft.skuId && draft.needByDate && Number(draft.requestedQtyG) > 0),
    setDraft: (patch: Partial<typeof draft>) => setDraft((current) => ({ ...current, ...patch })),
    setPartialQty: (lineId: string, value: string) => setPartialQty((current) => ({ ...current, [lineId]: value })),
    create,
    loadAvailability,
    approveFull: (id: string) => run(async () => {
      await branchRequestsApi.approveFull(id);
    }),
    approvePartial,
    reject: (id: string, reason: string) => run(async () => {
      await branchRequestsApi.reject(id, { reason });
    }),
    reload: load,
  };
}
