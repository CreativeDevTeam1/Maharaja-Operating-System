"use client";

import * as React from "react";
import type { LocationResponse, Sku } from "@maharaja/api/factory";
import { kitchenRequestsApi, locationsApi, skusApi } from "@/lib/api";

export function useNewKitchenRequest() {
  const [skus, setSkus] = React.useState<Sku[]>([]);
  const [kitchenLocations, setKitchenLocations] = React.useState<LocationResponse[]>([]);
  const [itemId, setItemId] = React.useState("");
  const [destinationLocationId, setDestinationLocationId] = React.useState("");
  const [requestedQtyG, setRequestedQtyG] = React.useState("24000");
  const [needByDate, setNeedByDate] = React.useState("");
  const [status, setStatus] = React.useState<"loading" | "ready" | "saving" | "saved" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [createdId, setCreatedId] = React.useState<string | null>(null);

  React.useEffect(() => {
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
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit kitchen request.");
      setStatus("ready");
    }
  }, [destinationLocationId, itemId, needByDate, requestedQtyG]);

  return {
    skus,
    kitchenLocations,
    itemId,
    destinationLocationId,
    requestedQtyG,
    needByDate,
    status,
    error,
    createdId,
    canSubmit: Boolean(itemId && needByDate && Number(requestedQtyG) > 0),
    setItemId,
    setDestinationLocationId,
    setRequestedQtyG,
    setNeedByDate,
    submit,
  };
}
