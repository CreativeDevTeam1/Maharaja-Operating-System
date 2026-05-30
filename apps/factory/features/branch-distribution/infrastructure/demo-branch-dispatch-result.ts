import type { BranchDispatchResult } from "../domain/types";

export const demoBranchDispatchResult: BranchDispatchResult = {
  status: "DISPATCHED",
  branchRequestId: "BR-1816",
  branchName: "Riyadh Olaya",
  sku: "Premium Spice Box",
  dispatchedQuantityGrams: 12_000,
  dispatchedBy: "Khalifa",
  dispatchedAt: "2026-05-25 13:14",
  packageCourierNote: "Courier: internal fleet / handoff to branch receiver",
  packageCount: 4,
  branchConfirmationStatus: "Waiting confirmation",
  receivedQuantityGrams: null,
  discrepancyQuantityGrams: null,
  deliveryStatus: "Waiting confirmation",
  lastUpdatedTime: "2026-05-25 13:14",
  systemRecords: {
    branchDeliveryRecord: "BD-BR-1816-DEMO",
    requestLineStatus: "DISPATCHED",
    transferVoucherLinked: "TV-1841",
    realtimeTrackingUpdate: "Sent to branch tracking channel",
  },
  warnings: {
    waitingBranchConfirmation: true,
    partialDispatch: false,
    mismatchDiscrepancy: false,
  },
};
