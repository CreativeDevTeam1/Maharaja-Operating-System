import { ADJUSTMENT_REASON_CODES, type AdjustmentBatch, type AdjustmentDraft, type AdjustmentSkuOption } from "./types";

export type AdjustmentValidation = {
  batchExists: boolean;
  locationOwnsStock: boolean;
  quantityValid: boolean;
  quantityWithinRemaining: boolean;
  explanationProvided: boolean;
  reasonAllowed: boolean;
  theftBlocked: boolean;
  hasErrors: boolean;
  remainingQuantity: number;
  unitCost: number;
  estimatedCostImpact: number;
  quantity: number;
};

export const ADJUSTMENT_ERROR_KEYS = [
  "Selected batch must exist",
  "Stock must belong to Main Inventory",
  "Quantity must be greater than zero",
  "Quantity must not exceed available stock",
  "Evidence attachment is required",
  "Reason code must be allowed",
] as const;

export type AdjustmentErrorKey = (typeof ADJUSTMENT_ERROR_KEYS)[number];

export function getAdjustmentErrors(validation: AdjustmentValidation): AdjustmentErrorKey[] {
  const errors: AdjustmentErrorKey[] = [];
  if (!validation.batchExists) errors.push("Selected batch must exist");
  if (!validation.locationOwnsStock) errors.push("Stock must belong to Main Inventory");
  if (!validation.quantityValid) errors.push("Quantity must be greater than zero");
  if (validation.quantityValid && !validation.quantityWithinRemaining) {
    errors.push("Quantity must not exceed available stock");
  }
  if (!validation.evidenceAttached) errors.push("Evidence attachment is required");
  if (!validation.reasonAllowed) errors.push("Reason code must be allowed");
  return errors;
}

export function selectSku(skuId: string, options: AdjustmentSkuOption[]): AdjustmentSkuOption | undefined {
  return options.find((sku) => sku.id === skuId);
}

export function selectBatch(batchId: string, sku: AdjustmentSkuOption | undefined): AdjustmentBatch | undefined {
  if (!sku) return undefined;
  return sku.batches.find((batch) => batch.id === batchId);
}

export function validateAdjustment(
  draft: AdjustmentDraft,
  sku: AdjustmentSkuOption | undefined,
  batch: AdjustmentBatch | undefined,
  allowTheft = false,
): AdjustmentValidation {
  const quantity = Number(draft.quantityGrams);
  const quantityValid = Number.isFinite(quantity) && quantity > 0;
  const remainingQuantity = batch
    ? batch.remainingGrams
    : (sku?.batches.filter((b) => b.location === "Main Inventory").reduce((sum, b) => sum + b.remainingGrams, 0) ?? 0);
  const batchExists = !draft.batchId || Boolean(batch);
  const locationOwnsStock = !batch || batch.location === "Main Inventory";
  const quantityWithinRemaining = quantityValid && quantity <= remainingQuantity;
  const theftBlocked = draft.reasonCode === "THEFT" && !allowTheft;
  const reasonAllowed = ADJUSTMENT_REASON_CODES.includes(draft.reasonCode as (typeof ADJUSTMENT_REASON_CODES)[number])
    || (allowTheft && draft.reasonCode === "THEFT");
  const explanationProvided = draft.reasonCode !== "THEFT" || Boolean(draft.notes.trim());
  const unitCost = batch?.batchCost ?? sku?.currentWac ?? 0;
  const estimatedCostImpact = quantityValid ? quantity * unitCost : 0;
  const hasErrors = !batchExists || !locationOwnsStock || !quantityWithinRemaining || !reasonAllowed || !explanationProvided;

  return {
    batchExists,
    locationOwnsStock,
    quantityValid,
    quantityWithinRemaining,
    explanationProvided,
    reasonAllowed,
    theftBlocked,
    hasErrors,
    remainingQuantity,
    unitCost,
    estimatedCostImpact,
    quantity,
  };
}
