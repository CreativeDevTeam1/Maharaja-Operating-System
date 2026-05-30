import type { ConsumptionResult } from "../domain/types";

export const demoConsumptionResult: ConsumptionResult = {
  recordId: "EC-20260525-DEMO",
  status: "Pending GM Approval",
  submittedBy: "Inventory Manager",
  submittedAt: "25/05/2026, 13:42",
  decidedBy: null,
  decisionTime: null,
  rejectionReason: null,
  date: "2026-05-25",
  totalQuantity: 1000,
  totalEstimatedCost: 4,
  transferVoucherId: "EC-TV-20260525-PENDING",
  financialPushStatus: "Not triggered until approval",
  stockMovementId: null,
  lines: [
    {
      employeeGroup: "Production Shift A",
      sku: "Staff Water 500ml",
      quantityGrams: 1000,
      classification: "EMPLOYEE_CONSUMPTION",
      wacCost: 4,
      notes: "Daily authorized staff consumption",
      fefoBatch: "EC-B-1021 / expires 2026-08-01",
    },
  ],
};
