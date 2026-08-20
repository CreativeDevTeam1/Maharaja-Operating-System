export type ConsumptionStatus = "Pending GM Approval" | "Approved" | "Rejected";

export type ConsumptionSkuOption = {
  id: string;
  name: string;
  allowsEmployeeConsumption: boolean;
  availableUnexpiredGrams: number;
  currentWac: number;
  fefoBatch: string;
  expiredSkipped: number;
  /** A consumption record posts against one source location, so lines after the
   *  first are restricted to SKUs stocked at the same location as it. */
  locationId: string;
  locationCode: string;
};

export type ConsumptionLine = {
  id: string;
  skuId: string;
  quantityGrams: string;
  notes: string;
};

export type ConsumptionResultLine = {
  sku: string;
  quantityGrams: number;
  classification: "EMPLOYEE_CONSUMPTION";
  wacCost: number;
  notes: string;
  fefoBatch: string;
};

export type ConsumptionResult = {
  recordId: string;
  status: ConsumptionStatus;
  submittedBy: string;
  submittedAt: string;
  decidedBy: string | null;
  decisionTime: string | null;
  rejectionReason: string | null;
  date: string;
  totalQuantity: number;
  totalEstimatedCost: number;
  transferVoucherId: string | null;
  financialPushStatus: string;
  stockMovementId: string | null;
  lines: ConsumptionResultLine[];
};

export type ConsumptionLookups = {
  skus: ConsumptionSkuOption[];
};

export const LINE_ERROR_KEYS = [
  "SKU must allow EMPLOYEE_CONSUMPTION",
  "Quantity must be greater than zero",
  "Quantity must be in grams",
  "Enough unexpired stock must be available",
  "No negative stock",
] as const;
export type LineErrorKey = (typeof LINE_ERROR_KEYS)[number];
