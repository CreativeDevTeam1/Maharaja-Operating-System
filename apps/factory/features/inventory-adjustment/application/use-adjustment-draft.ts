"use client";

import * as React from "react";
import { selectBatch, selectSku, validateAdjustment, type AdjustmentValidation } from "../domain/validation";
import type {
  AdjustmentBatch,
  AdjustmentDraft,
  AdjustmentResult,
  AdjustmentSkuOption,
  ReturnedReasonCode,
} from "../domain/types";
import { InventoryAdjustmentService } from "./inventory-adjustment-service";
import { MockInventoryAdjustmentRepository } from "../infrastructure/mock-inventory-adjustment-repository";

const service = new InventoryAdjustmentService(new MockInventoryAdjustmentRepository());

const INITIAL_DRAFT: AdjustmentDraft = {
  skuId: "",
  batchId: "",
  quantityGrams: "1200",
  reasonCode: "SPOILAGE",
  evidenceName: "",
  notes: "",
};

export type AdjustmentDraftController = {
  loading: boolean;
  skus: AdjustmentSkuOption[];
  selectedSku: AdjustmentSkuOption | undefined;
  selectedBatch: AdjustmentBatch | undefined;
  draft: AdjustmentDraft;
  validation: AdjustmentValidation;
  submitting: boolean;
  submitted: boolean;
  setSku(skuId: string): void;
  setBatch(batchId: string): void;
  setQuantity(value: string): void;
  setReason(value: ReturnedReasonCode): void;
  setEvidence(name: string): void;
  setNotes(value: string): void;
  submit(): Promise<AdjustmentResult | null>;
};

export function useAdjustmentDraft(): AdjustmentDraftController {
  const [loading, setLoading] = React.useState(true);
  const [skus, setSkus] = React.useState<AdjustmentSkuOption[]>([]);
  const [draft, setDraft] = React.useState<AdjustmentDraft>(INITIAL_DRAFT);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitted, setSubmitted] = React.useState(false);

  React.useEffect(() => {
    let cancelled = false;
    service.listSkus().then((next) => {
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
    });
    return () => {
      cancelled = true;
    };
  }, []);

  const selectedSku = React.useMemo(() => selectSku(draft.skuId, skus), [draft.skuId, skus]);
  const selectedBatch = React.useMemo(() => selectBatch(draft.batchId, selectedSku), [draft.batchId, selectedSku]);

  const validation = React.useMemo(
    () => validateAdjustment(draft, selectedSku, selectedBatch),
    [draft, selectedSku, selectedBatch],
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

  const setReason = React.useCallback((value: ReturnedReasonCode) => {
    setDraft((current) => ({ ...current, reasonCode: value }));
    setSubmitted(false);
  }, []);

  const setEvidence = React.useCallback((name: string) => {
    setDraft((current) => ({ ...current, evidenceName: name }));
    setSubmitted(false);
  }, []);

  const setNotes = React.useCallback((value: string) => {
    setDraft((current) => ({ ...current, notes: value }));
    setSubmitted(false);
  }, []);

  const submit = React.useCallback(async () => {
    if (!selectedSku || validation.hasErrors) return null;
    setSubmitting(true);
    try {
      const result = await service.submit({
        draft,
        sku: selectedSku,
        batch: selectedBatch,
        quantity: validation.quantity,
        estimatedCostImpact: validation.estimatedCostImpact,
      });
      setSubmitted(true);
      return result;
    } finally {
      setSubmitting(false);
    }
  }, [draft, selectedBatch, selectedSku, validation.estimatedCostImpact, validation.hasErrors, validation.quantity]);

  return {
    loading,
    skus,
    selectedSku,
    selectedBatch,
    draft,
    validation,
    submitting,
    submitted,
    setSku,
    setBatch,
    setQuantity,
    setReason,
    setEvidence,
    setNotes,
    submit,
  };
}
