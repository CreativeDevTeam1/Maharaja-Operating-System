"use client";

import * as React from "react";
import type { Sku } from "@maharaja/api/factory";
import { kitchenRequestsApi, skusApi } from "@/lib/api";

export function useNewKitchenRequest() {
  const [skus, setSkus] = React.useState<Sku[]>([]);
  const [itemId, setItemId] = React.useState("");
  const [requestedQtyG, setRequestedQtyG] = React.useState("24000");
  const [needByDate, setNeedByDate] = React.useState("");
  const [status, setStatus] = React.useState<"loading" | "ready" | "saving" | "saved" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [createdId, setCreatedId] = React.useState<string | null>(null);

  React.useEffect(() => {
    skusApi.list({ includeInactive: false })
      .then((rows) => {
        setSkus(rows);
        setItemId((current) => current || rows[0]?.id || "");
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
        lines: [{ itemId, requestedQtyG: Number(requestedQtyG), needByDate: new Date(needByDate).toISOString() }],
      });
      setCreatedId(response.id);
      setStatus("saved");
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit kitchen request.");
      setStatus("ready");
    }
  }, [itemId, needByDate, requestedQtyG]);

  return {
    skus,
    itemId,
    requestedQtyG,
    needByDate,
    status,
    error,
    createdId,
    canSubmit: Boolean(itemId && needByDate && Number(requestedQtyG) > 0),
    setItemId,
    setRequestedQtyG,
    setNeedByDate,
    submit,
  };
}
