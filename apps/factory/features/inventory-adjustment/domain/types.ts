export type AdjustmentReasonCode = "SPOILAGE" | "COUNT_VARIANCE" | "EXPIRY" | "OTHER";
export type ReturnedReasonCode = AdjustmentReasonCode | "THEFT";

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
  reasonCode: ReturnedReasonCode;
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

export const ADJUSTMENT_REASON_CODES: AdjustmentReasonCode[] = ["SPOILAGE", "COUNT_VARIANCE", "EXPIRY", "OTHER"];
export const GM_ADJUSTMENT_REASON_CODES: ReturnedReasonCode[] = [...ADJUSTMENT_REASON_CODES, "THEFT"];
