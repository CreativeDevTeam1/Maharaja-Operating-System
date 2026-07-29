import type { AdjustmentResult } from "../domain/types";

export const demoAdjustmentResult: AdjustmentResult = {
  adjustmentId: "ADJ-20260525-DEMO",
  status: "Pending GM Approval",
  submittedBy: "Inventory Manager",
  submittedAt: "25/05/2026, 13:56",
  decidedBy: null,
  decisionTime: null,
  rejectionReason: null,
  location: "Main Inventory",
  sku: "Heavy Cream",
  batchId: "IB-CR-3398",
  quantityGrams: 1200,
  reasonCode: "SPOILAGE",
  notes: "Inventory Manager stock adjustment submitted for GM review",
  currentWac: 0.096,
  batchCost: 0.094,
  estimatedCostImpact: 112.8,
  stockMovementType: "ADJUSTMENT",
  transferVoucherId: "ADJ-TV-SKU-CREAM-PENDING",
  financialPushStatus: "Not triggered until approval",
  auditLogId: null,
};
