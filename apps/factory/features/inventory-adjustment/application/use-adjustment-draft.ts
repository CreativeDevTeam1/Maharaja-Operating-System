"use client";

import * as React from "react";
import { selectBatch, selectSku, validateAdjustment, type AdjustmentValidation } from "../domain/validation";
import type {
  AdjustmentBatch,
  AdjustmentDraft,
  AdjustmentResult,
  AdjustmentSkuOption,
  SubmittableReasonCode,
} from "../domain/types";
import { inventoryAdjustmentService } from "../infrastructure";

const INITIAL_DRAFT: AdjustmentDraft = {
  skuId: "",
  batchId: "",
  quantityGrams: "1200",
  reasonCode: "SPOILAGE",
  notes: "",
};

export type AdjustmentDraftController = {
  loading: boolean;
  skus: AdjustmentSkuOption[];
  selectedSku: AdjustmentSkuOption | undefined;
  selectedBatch: AdjustmentBatch | undefined;
  hasDraft: boolean;
  draft: AdjustmentDraft;
  validation: AdjustmentValidation;
  submitting: boolean;
  draftSaved: boolean;
  submitted: boolean;
  error: string | null;
  commitDraft(draft: AdjustmentDraft): void;
  removeDraft(): void;
  saveDraft(): void;
  setSku(skuId: string): void;
  setBatch(batchId: string): void;
  setQuantity(value: string): void;
  setReason(value: SubmittableReasonCode): void;
  setNotes(value: string): void;
  submit(): Promise<AdjustmentResult | null>;
};

export function useAdjustmentDraft(allowTheft = false): AdjustmentDraftController {
  const [loading, setLoading] = React.useState(true);
  const [skus, setSkus] = React.useState<AdjustmentSkuOption[]>([]);
  const [draft, setDraft] = React.useState<AdjustmentDraft>(INITIAL_DRAFT);
  const [hasDraft, setHasDraft] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [draftSaved, setDraftSaved] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    inventoryAdjustmentService
      .listSkus()
      .then((next) => {
        if (cancelled) return;
        setSkus(next);
        const firstSku = next[0];
        const firstBatch = firstSku?.batches.find((b) => b.location === "Main Inventory") ?? firstSku?.batches[0];
        setDraft((current) => ({
          ...current,
          skuId: firstSku?.id ?? "",
          batchId: firstBatch?.id ?? "",
        }));
        setLoading(false);
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Failed to load inventory adjustment lookups.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSku = React.useMemo(() => selectSku(draft.skuId, skus), [draft.skuId, skus]);
  const selectedBatch = React.useMemo(() => selectBatch(draft.batchId, selectedSku), [draft.batchId, selectedSku]);

  const validation = React.useMemo(
    () => validateAdjustment(draft, selectedSku, selectedBatch, allowTheft),
    [allowTheft, draft, selectedSku, selectedBatch],
  );

  const setSku = React.useCallback(
    (skuId: string) => {
      const nextSku = selectSku(skuId, skus);
      const firstBatch = nextSku?.batches.find((b) => b.location === "Main Inventory") ?? nextSku?.batches[0];
      setDraft((current) => ({ ...current, skuId, batchId: firstBatch?.id ?? "" }));
      setSubmitted(false);
    },
    [skus],
  );

  const setBatch = React.useCallback((batchId: string) => {
    setDraft((current) => ({ ...current, batchId }));
    setSubmitted(false);
  }, []);

  const setQuantity = React.useCallback((value: string) => {
    setDraft((current) => ({ ...current, quantityGrams: value }));
    setSubmitted(false);
  }, []);

  const setReason = React.useCallback((value: SubmittableReasonCode) => {
    setDraft((current) => ({ ...current, reasonCode: value }));
    setSubmitted(false);
  }, []);

  const setNotes = React.useCallback((value: string) => {
    setDraft((current) => ({ ...current, notes: value }));
    setSubmitted(false);
  }, []);

  const commitDraft = React.useCallback((nextDraft: AdjustmentDraft) => {
    setDraft(nextDraft);
    setHasDraft(true);
    setDraftSaved(false);
    setSubmitted(false);
  }, []);

  const removeDraft = React.useCallback(() => {
    setHasDraft(false);
    setDraftSaved(false);
    setSubmitted(false);
  }, []);

  const saveDraft = React.useCallback(() => setDraftSaved(true), []);

  const submit = React.useCallback(async () => {
    if (!hasDraft || !selectedSku || validation.hasErrors) return null;
    setSubmitting(true);
    setError(null);
    try {
      const result = await inventoryAdjustmentService.submit({
        draft,
        sku: selectedSku,
        batch: selectedBatch,
        quantity: validation.quantity,
        estimatedCostImpact: validation.estimatedCostImpact,
      });
      setSubmitted(true);
      return result;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to submit inventory adjustment.");
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [
    draft,
    hasDraft,
    selectedBatch,
    selectedSku,
    validation.estimatedCostImpact,
    validation.hasErrors,
    validation.quantity,
  ]);

  return {
    loading,
    skus,
    selectedSku,
    selectedBatch,
    hasDraft,
    draft,
    validation,
    submitting,
    draftSaved,
    submitted,
    error,
    setSku,
    setBatch,
    setQuantity,
    setReason,
    setNotes,
    commitDraft,
    removeDraft,
    saveDraft,
    submit,
  };
}
