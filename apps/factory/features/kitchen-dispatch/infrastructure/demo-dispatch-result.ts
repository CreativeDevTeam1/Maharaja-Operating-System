import type { DispatchResult } from "../domain/types";

export const demoDispatchResult: DispatchResult = {
  dispatchStatus: "DISPATCHED",
  requestId: "KR-2031",
  kitchen: "Spices Kitchen",
  sku: "Saffron Strands",
  dispatchedQuantityGrams: 580,
  dispatchedBy: "Khalifa",
  dispatchedAt: "2026-05-25 12:24",
  remainingBalance: 0,
  deliveryLedger: {
    approvedQuantity: 900,
    cumulativeDispatched: 900,
    cumulativeReceived: 320,
    remainingBalance: 0,
    lastUpdatedTime: "2026-05-25 12:24",
    currentRequestStatus: "FULFILLED",
  },
  systemRecords: {
    kitchenDeliveryRecord: "KD-KR-2031-DEMO",
    deliveryLedgerUpdate: "DL-2208",
    requestStatusUpdate: "FULFILLED",
    realtimeNotification: "Sent to Kitchen Manager",
  },
  warnings: {
    partialDispatch: false,
    escalation48h: false,
  },
};
