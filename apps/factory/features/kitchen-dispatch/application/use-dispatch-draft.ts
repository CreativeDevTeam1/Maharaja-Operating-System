"use client";

import * as React from "react";
import { formatDateValue } from "../domain/formatting";
import { validateDispatch, type DispatchValidation } from "../domain/validation";
import type { DispatchDraft, DispatchRequest, DispatchResult, FefoBatch } from "../domain/types";
import { KitchenDispatchService } from "./kitchen-dispatch-service";
import { MockKitchenDispatchRepository } from "../infrastructure/mock-kitchen-dispatch-repository";

const kitchenDispatchService = new KitchenDispatchService(new MockKitchenDispatchRepository());

export type DispatchDraftController = {
  loading: boolean;
  request: DispatchRequest | null;
  batches: FefoBatch[];
  availableBatches: FefoBatch[];
  selectedBatch: FefoBatch | undefined;
  draft: DispatchDraft;
  validation: DispatchValidation;
  confirming: boolean;
  idempotencyReference: string;
  setDraft<K extends keyof DispatchDraft>(key: K, value: DispatchDraft[K]): void;
  setAttachment(file: File | null): void;
  confirm(): Promise<DispatchResult | null>;
};

const initialDraft: DispatchDraft = {
  selectedBatchId: "",
  dispatchedQuantity: "",
  handoffNotes: "",
  dispatchDate: "",
  dispatchTime: "",
  attachment: null,
};

function defaultTime(): string {
  return new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

export function useDispatchDraft(requestId: string): DispatchDraftController {
  const [loading, setLoading] = React.useState(true);
  const [request, setRequest] = React.useState<DispatchRequest | null>(null);
  const [batches, setBatches] = React.useState<FefoBatch[]>([]);
  const [draft, setDraftState] = React.useState<DispatchDraft>(initialDraft);
  const [confirming, setConfirming] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    kitchenDispatchService
      .getRequest(requestId)
      .then(({ request: req, batches: bts }) => {
        if (cancelled) return;
        const remaining = req.approvedQuantityGrams - req.alreadyDispatchedGrams;
        const available = bts.filter((batch) => !batch.expired);
        setRequest(req);
        setBatches(bts);
        setDraftState({
          selectedBatchId: available[0]?.id ?? "",
          dispatchedQuantity: String(remaining),
          handoffNotes: "",
          dispatchDate: formatDateValue(new Date()),
          dispatchTime: defaultTime(),
          attachment: null,
        });
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [requestId]);

  const availableBatches = React.useMemo(() => batches.filter((batch) => !batch.expired), [batches]);
  const selectedBatch = React.useMemo(
    () => batches.find((batch) => batch.id === draft.selectedBatchId),
    [batches, draft.selectedBatchId],
  );

  const validation = React.useMemo(() => {
    if (!request) {
      return {
        invalidState: false,
        overRemaining: false,
        zeroOrNegative: true,
        overBatch: true,
        willBePartial: false,
        canConfirm: false,
        remainingQuantity: 0,
        dispatchQty: 0,
      };
    }
    return validateDispatch(draft, request, selectedBatch);
  }, [draft, request, selectedBatch]);

  const idempotencyReference = React.useMemo(
    () => (request ? `IDEMP-${request.requestId}-${Date.now().toString().slice(-6)}` : ""),
    [request],
  );

  const setDraft = React.useCallback(<K extends keyof DispatchDraft>(key: K, value: DispatchDraft[K]) => {
    setDraftState((current) => ({ ...current, [key]: value }));
  }, []);

  const setAttachment = React.useCallback((file: File | null) => {
    setDraftState((current) => ({
      ...current,
      attachment: file ? { name: file.name, size: file.size } : null,
    }));
  }, []);

  const confirm = React.useCallback(async () => {
    if (!request || !validation.canConfirm) return null;
    setConfirming(true);
    try {
      return await kitchenDispatchService.confirmDispatch({
        draft,
        request,
        remainingQuantity: validation.remainingQuantity,
        dispatchQty: validation.dispatchQty,
      });
    } finally {
      setConfirming(false);
    }
  }, [draft, request, validation.canConfirm, validation.dispatchQty, validation.remainingQuantity]);

  return {
    loading,
    request,
    batches,
    availableBatches,
    selectedBatch,
    draft,
    validation,
    confirming,
    idempotencyReference,
    setDraft,
    setAttachment,
    confirm,
  };
}
