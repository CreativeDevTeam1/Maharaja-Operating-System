"use client";

import * as React from "react";
import type { CurrentStockResponse, LocationResponse, Sku } from "@maharaja/api/factory";
import { inventoryApi, kitchenRequestsApi, locationsApi, skusApi } from "@/lib/api";

const MAIN_INVENTORY_CODE = "FACTORY-MAIN";
const DRAFT_KEY = "factory.kitchen.new-request.draft";

type Draft = {
  itemId: string;
  destinationLocationId: string;
  requestedQtyG: string;
  needByDate: string;
  area: string;
  station: string;
  priority: string;
  reason: string;
};

function readDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function useNewKitchenRequest() {
  const [skus, setSkus] = React.useState<Sku[]>([]);
  const [kitchenLocations, setKitchenLocations] = React.useState<LocationResponse[]>([]);
  const [itemId, setItemId] = React.useState("");
  const [destinationLocationId, setDestinationLocationId] = React.useState("");
  const [requestedQtyG, setRequestedQtyG] = React.useState("24000");
  const [needByDate, setNeedByDate] = React.useState("");
  const [area, setArea] = React.useState("main");
  const [station, setStation] = React.useState("");
  const [priority, setPriority] = React.useState("high");
  const [reason, setReason] = React.useState("");
  const [status, setStatus] = React.useState<"loading" | "ready" | "saving" | "saved" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [createdId, setCreatedId] = React.useState<string | null>(null);
  const [draftRestored, setDraftRestored] = React.useState(false);
  // Live Main Inventory feedback for the selected SKU.
  const [mainStock, setMainStock] = React.useState<CurrentStockResponse | null>(null);
  const [stockStatus, setStockStatus] = React.useState<"idle" | "loading" | "ready" | "error">("idle");

  React.useEffect(() => {
    const draft = readDraft();
    if (draft) {
      setItemId(draft.itemId ?? "");
      setDestinationLocationId(draft.destinationLocationId ?? "");
      setRequestedQtyG(draft.requestedQtyG ?? "24000");
      setNeedByDate(draft.needByDate ?? "");
      setArea(draft.area ?? "main");
      setStation(draft.station ?? "");
      setPriority(draft.priority ?? "high");
      setReason(draft.reason ?? "");
      setDraftRestored(true);
    }

    Promise.all([
      skusApi.list({ includeInactive: false }),
      locationsApi.list({ type: "Kitchen", isActive: true }).catch(() => [] as LocationResponse[]),
    ])
      .then(([skuRows, locationRows]) => {
        setSkus(skuRows);
        setKitchenLocations(locationRows);
        setItemId((current) => current || skuRows[0]?.id || "");
        setStatus("ready");
      })
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : "Failed to load SKUs.");
        setStatus("error");
      });
  }, []);

  // Persist the in-progress draft so a session interruption can be recovered.
  React.useEffect(() => {
    if (status === "loading" || status === "saved") return;
    const draft: Draft = { itemId, destinationLocationId, requestedQtyG, needByDate, area, station, priority, reason };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Storage unavailable (private mode/quota) — draft recovery silently degrades.
    }
  }, [area, destinationLocationId, itemId, needByDate, priority, reason, requestedQtyG, station, status]);

  // Real-time Main Inventory availability + earliest expiry for the selected SKU.
  React.useEffect(() => {
    if (!itemId) {
      setMainStock(null);
      setStockStatus("idle");
      return;
    }
    let cancelled = false;
    setStockStatus("loading");
    inventoryApi
      .currentStock({ skuId: itemId })
      .then((rows) => {
        if (cancelled) return;
        setMainStock(rows.find((row) => row.locationCode === MAIN_INVENTORY_CODE) ?? null);
        setStockStatus("ready");
      })
      .catch(() => {
        if (cancelled) return;
        setMainStock(null);
        setStockStatus("error");
      });
    return () => {
      cancelled = true;
    };
  }, [itemId]);

  const submit = React.useCallback(async () => {
    setStatus("saving");
    setError(null);
    try {
      const response = await kitchenRequestsApi.create({
        destinationLocationId: destinationLocationId || null,
        lines: [{ itemId, requestedQtyG: Number(requestedQtyG), needByDate: new Date(needByDate).toISOString() }],
      });
      setCreatedId(response.id);
      setStatus("saved");
      setDraftRestored(false);
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit kitchen request.");
      setStatus("ready");
    }
  }, [destinationLocationId, itemId, needByDate, requestedQtyG]);

  const discardDraft = React.useCallback(() => {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setDraftRestored(false);
    setItemId(skus[0]?.id ?? "");
    setDestinationLocationId("");
    setRequestedQtyG("24000");
    setNeedByDate("");
    setArea("main");
    setStation("");
    setPriority("high");
    setReason("");
  }, [skus]);

  return {
    skus,
    kitchenLocations,
    itemId,
    destinationLocationId,
    requestedQtyG,
    needByDate,
    area,
    station,
    priority,
    reason,
    status,
    error,
    createdId,
    draftRestored,
    mainStock,
    stockStatus,
    canSubmit: Boolean(itemId && needByDate && Number(requestedQtyG) > 0),
    setItemId,
    setDestinationLocationId,
    setRequestedQtyG,
    setNeedByDate,
    setArea,
    setStation,
    setPriority,
    setReason,
    submit,
    discardDraft,
  };
}
