/** Selectable when submitting a new adjustment. "Count variance" was retired — an ordinary
 * counting or pricing mistake goes through invoice editing now, not a stock-loss adjustment. */
export type AdjustmentReasonCode = "SPOILAGE" | "EXPIRY" | "OTHER";
export type SubmittableReasonCode = AdjustmentReasonCode | "THEFT";
/** Historical records may still carry the retired "COUNT_VARIANCE" reason — kept readable here,
 * just no longer offered when creating a new adjustment. */
export type ReturnedReasonCode = SubmittableReasonCode | "COUNT_VARIANCE";
export type AdjustmentReasonCode = "SPOILAGE" | "EXPIRY";
export type ReturnedReasonCode = AdjustmentReasonCode | "COUNT_VARIANCE" | "OTHER" | "THEFT";
/** Selectable when submitting a new adjustment. "Count variance" was retired — an ordinary
 * counting or pricing mistake goes through invoice editing now, not a stock-loss adjustment. */
export type AdjustmentReasonCode = "SPOILAGE" | "EXPIRY" | "OTHER";
export type SubmittableReasonCode = AdjustmentReasonCode | "THEFT";
/** Historical records may still carry the retired "COUNT_VARIANCE" reason — kept readable here,
 * just no longer offered when creating a new adjustment. */
export type ReturnedReasonCode = SubmittableReasonCode | "COUNT_VARIANCE";

export type AdjustmentStatus = "Pending GM Approval" | "Approved" | "Rejected";

export type AdjustmentBatchLocation = "Main Inventory" | "Branch";

export type AdjustmentBatch = {
  id: string;
  sourceLocationId?: string;
  remainingGrams: number;
  location: AdjustmentBatchLocation;
  batchCost: number;
};

export type AdjustmentSkuOption = {
  id: string;
  name: string;
  nameEn?: string;
  nameAr?: string;
  currentWac: number;
  batches: AdjustmentBatch[];
};

export type AdjustmentDraft = {
  skuId: string;
  batchId: string;
  quantityGrams: string;
  reasonCode: SubmittableReasonCode;
  notes: string;
};

export type AdjustmentResult = {
  adjustmentId: string;
  status: AdjustmentStatus;
  submittedBy: string;
  submittedAt: string;
  decidedBy: string | null;
  decisionTime: string | null;
  rejectionReason: string | null;
  location: string;
  sku: string;
  batchId: string | null;
  quantityGrams: number;
  reasonCode: ReturnedReasonCode;
  notes: string;
  currentWac: number;
  batchCost: number | null;
  estimatedCostImpact: number;
  stockMovementType: "ADJUSTMENT";
  transferVoucherId: string | null;
  financialPushStatus: string;
  auditLogId: string | null;
};

export const ADJUSTMENT_REASON_CODES: AdjustmentReasonCode[] = ["SPOILAGE", "EXPIRY"];
export const GM_ADJUSTMENT_REASON_CODES: ReturnedReasonCode[] = [...ADJUSTMENT_REASON_CODES, "THEFT"];
export const ADJUSTMENT_REASON_CODES: AdjustmentReasonCode[] = ["SPOILAGE", "EXPIRY", "OTHER"];
export const GM_ADJUSTMENT_REASON_CODES: SubmittableReasonCode[] = [...ADJUSTMENT_REASON_CODES, "THEFT"];
export const ADJUSTMENT_REASON_CODES: AdjustmentReasonCode[] = ["SPOILAGE", "EXPIRY", "OTHER"];
export const GM_ADJUSTMENT_REASON_CODES: SubmittableReasonCode[] = [...ADJUSTMENT_REASON_CODES, "THEFT"];
