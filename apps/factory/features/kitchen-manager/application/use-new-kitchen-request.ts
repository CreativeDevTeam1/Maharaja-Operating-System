"use client";

import * as React from "react";
import type { CurrentStockResponse, LocationResponse, Sku } from "@maharaja/api/factory";
import { inventoryApi, kitchenRequestsApi, locationsApi, skusApi } from "@/lib/api";
import { isMainInventoryClassification } from "../../skus/domain/types";

const MAIN_INVENTORY_CODE = "FACTORY-MAIN";
const DRAFT_KEY = "factory.kitchen.new-request.draft";

export type KitchenRequestLine = {
  id: string;
  itemId: string;
  requestedQtyG: string;
};

type Draft = {
  destinationLocationId: string;
  requestedQtyG: string;
  needByDate: string;
  lines?: { itemId: string; requestedQtyG: string }[];
};

function newLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

function newLine(itemId: string): KitchenRequestLine {
  return { id: newLineId(), itemId, requestedQtyG: "24000" };
}

function readDraft(): Draft | null {
  try {
    const raw = window.localStorage.getItem(DRAFT_KEY);
    return raw ? (JSON.parse(raw) as Draft) : null;
  } catch {
    return null;
  }
}

export function useNewKitchenRequest({ enabled = true, checkMainStock = true }: { enabled?: boolean; checkMainStock?: boolean } = {}) {
  const initialized = React.useRef(false);
  const [loadAttempt, setLoadAttempt] = React.useState(0);
  const [skus, setSkus] = React.useState<Sku[]>([]);
  const [kitchenLocations, setKitchenLocations] = React.useState<LocationResponse[]>([]);
  const [lines, setLines] = React.useState<KitchenRequestLine[]>([]);
  const [destinationLocationId, setDestinationLocationId] = React.useState("");
  const [needByDate, setNeedByDate] = React.useState("");
  const [status, setStatus] = React.useState<"loading" | "ready" | "saving" | "saved" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [createdId, setCreatedId] = React.useState<string | null>(null);
  const [draftRestored, setDraftRestored] = React.useState(false);
  // Live Main Inventory feedback, keyed by SKU so every line gets its own reading.
  const [stockByItemId, setStockByItemId] = React.useState<Record<string, CurrentStockResponse | null>>({});
  const [stockStatusByItemId, setStockStatusByItemId] = React.useState<Record<string, "loading" | "ready" | "error">>({});
  const fetchedStockIds = React.useRef(new Set<string>());

  React.useEffect(() => {
    if (!enabled || initialized.current) return;
    initialized.current = true;

    const draft = readDraft();

    Promise.all([
      skusApi.list({ includeInactive: false }),
      locationsApi.list({ type: "Kitchen", isActive: true }).catch(() => [] as LocationResponse[]),
    ])
      .then(([skuRows, locationRows]) => {
        const mainInventorySkus = skuRows.filter((sku) => isMainInventoryClassification(sku.classification));
        setSkus(mainInventorySkus);
        setKitchenLocations(locationRows);
        if (draft) {
          setDestinationLocationId(draft.destinationLocationId ?? "");
          setNeedByDate(draft.needByDate ?? "");
          const draftLines = draft.lines?.length
            ? draft.lines.map((line) => ({ id: newLineId(), itemId: line.itemId, requestedQtyG: line.requestedQtyG }))
            : [newLine(mainInventorySkus[0]?.id ?? "")];
          setLines(draftLines);
          setDraftRestored(true);
        } else {
          setLines([newLine(mainInventorySkus[0]?.id ?? "")]);
        }
        setStatus("ready");
      })
      .catch((cause) => {
        setError(cause instanceof Error ? cause.message : "Failed to load SKUs.");
        setStatus("error");
      });
  }, [enabled, loadAttempt]);

  // Persist the in-progress draft so a session interruption can be recovered.
  React.useEffect(() => {
    if (!enabled || status === "loading" || status === "saved") return;
    const draft: Draft = {
      destinationLocationId,
      requestedQtyG: "24000",
      needByDate,
      lines: lines.map((line) => ({ itemId: line.itemId, requestedQtyG: line.requestedQtyG })),
    };
    try {
      window.localStorage.setItem(DRAFT_KEY, JSON.stringify(draft));
    } catch {
      // Storage unavailable (private mode/quota) — draft recovery silently degrades.
    }
  }, [destinationLocationId, enabled, lines, needByDate, status]);

  // Real-time Main Inventory availability for every SKU currently on the form.
  // Fetched once per SKU id (tracked in a ref) rather than re-fetched on every
  // keystroke, since stock doesn't move within the lifetime of this dialog.
  React.useEffect(() => {
    if (!enabled || !checkMainStock) return;
    const missing = [...new Set(lines.map((line) => line.itemId).filter(Boolean))]
      .filter((id) => !fetchedStockIds.current.has(id));
    if (missing.length === 0) return;

    missing.forEach((itemId) => {
      fetchedStockIds.current.add(itemId);
      setStockStatusByItemId((current) => ({ ...current, [itemId]: "loading" }));
      inventoryApi
        .currentStock({ skuId: itemId })
        .then((rows) => {
          setStockByItemId((current) => ({
            ...current,
            [itemId]: rows.find((row) => row.locationCode === MAIN_INVENTORY_CODE) ?? null,
          }));
          setStockStatusByItemId((current) => ({ ...current, [itemId]: "ready" }));
        })
        .catch(() => {
          setStockByItemId((current) => ({ ...current, [itemId]: null }));
          setStockStatusByItemId((current) => ({ ...current, [itemId]: "error" }));
        });
    });
  }, [checkMainStock, enabled, lines]);

  const updateLine = React.useCallback((id: string, patch: Partial<Omit<KitchenRequestLine, "id">>) => {
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }, []);

  const addLine = React.useCallback(() => {
    setLines((current) => [...current, newLine(skus[0]?.id ?? "")]);
  }, [skus]);

  const removeLine = React.useCallback((id: string) => {
    // At least one line always stays on the form — the dialog has no separate
    // empty state, so dropping the last line would leave nothing to submit.
    setLines((current) => (current.length > 1 ? current.filter((line) => line.id !== id) : current));
  }, []);

  const submit = React.useCallback(async () => {
    setStatus("saving");
    setError(null);
    try {
      const needByIso = new Date(needByDate).toISOString();
      const response = await kitchenRequestsApi.create({
        destinationLocationId: destinationLocationId || null,
        lines: lines.map((line) => ({
          itemId: line.itemId,
          requestedQtyG: Number(line.requestedQtyG),
          needByDate: needByIso,
        })),
      });
      setCreatedId(response.id);
      setStatus("saved");
      setDraftRestored(false);
      try {
        window.localStorage.removeItem(DRAFT_KEY);
      } catch {
        // ignore
      }
      return response.id;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit kitchen request.");
      setStatus("ready");
      return null;
    }
  }, [destinationLocationId, lines, needByDate]);

  const discardDraft = React.useCallback(() => {
    try {
      window.localStorage.removeItem(DRAFT_KEY);
    } catch {
      // ignore
    }
    setDraftRestored(false);
    setLines([newLine(skus[0]?.id ?? "")]);
    setDestinationLocationId("");
    setNeedByDate("");
    setCreatedId(null);
    setError(null);
    setStatus("ready");
  }, [kitchenLocations, skus]);

  const retryLoad = React.useCallback(() => {
    initialized.current = false;
    setError(null);
    setStatus("loading");
    setLoadAttempt((attempt) => attempt + 1);
  }, []);

  return {
    skus,
    kitchenLocations,
    lines,
    destinationLocationId,
    needByDate,
    status,
    error,
    createdId,
    draftRestored,
    stockByItemId,
    stockStatusByItemId,
    canSubmit: Boolean(
      needByDate
      && lines.length > 0
      && lines.every((line) => line.itemId && Number(line.requestedQtyG) > 0),
    ),
    setDestinationLocationId,
    setNeedByDate,
    updateLine,
    addLine,
    removeLine,
    submit,
    discardDraft,
    retryLoad,
  };
}
