export type RequestStatus =
  | "APPROVED"
  | "PARTIALLY_FULFILLED"
  | "CANCELLED"
  | "FULFILLED"
  | "REJECTED"
  | "DISCREPANCY_TERMINAL";

export type Priority = "Critical" | "High" | "Normal" | "Low";

export type Kitchen = string;

export type DispatchQueueRow = {
  requestId: string;
  kitchen: Kitchen;
  destinationLocationId: string | null;
  requester: string;
  approvedBy: string | null;
  approvedAt: string | null;
  submittedAt: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  status: RequestStatus;
  approvedQuantityGrams: number;
  dispatchedQuantityGrams: number;
  classification: string;
  sku: string;
  fefoBatchHint: string;
  earliestExpiry: string;
  waitingHours: number;
  priority: Priority;
  lastUpdateTime: string;
  deliveryLedgerId: string;
  transferVoucherId: string;
};

export type DispatchRequest = {
  requestId: string;
  kitchenName: string;
  requestStatus: RequestStatus;
  approvedQuantityGrams: number;
  alreadyDispatchedGrams: number;
  requester: string;
  classification: string;
  sku: string;
  transferVoucherReference: string | null;
  deliveryLedgerReference: string;
  perishable: boolean;
};

export type FefoBatch = {
  id: string;
  expiryDate: string;
  availableQuantityGrams: number;
  expired: boolean;
};

export type DispatchAttachment = { name: string; size: number };

export type DispatchDraft = {
  selectedBatchId: string;
  dispatchedQuantity: string;
  handoffNotes: string;
  dispatchDate: string;
  dispatchTime: string;
  attachment: DispatchAttachment | null;
};

export type DeliveryLedgerStatus = "APPROVED" | "PARTIALLY_FULFILLED" | "FULFILLED";

export type DeliveryLedgerSummary = {
  approvedQuantity: number;
  cumulativeDispatched: number;
  cumulativeReceived: number;
  remainingBalance: number;
  lastUpdatedTime: string;
  currentRequestStatus: DeliveryLedgerStatus;
};

export type DispatchSystemRecords = {
  kitchenDeliveryRecord: string;
  deliveryLedgerUpdate: string;
  requestStatusUpdate: string;
  realtimeNotification: string;
};

export type DispatchResult = {
  dispatchStatus: "DISPATCHED";
  requestId: string;
  kitchen: string;
  sku: string;
  dispatchedQuantityGrams: number;
  dispatchedBy: string;
  dispatchedAt: string;
  remainingBalance: number;
  deliveryLedger: DeliveryLedgerSummary;
  systemRecords: DispatchSystemRecords;
  warnings: {
    partialDispatch: boolean;
    escalation48h: boolean;
  };
};

export type DispatchQueueFilters = {
  kitchen: Kitchen | "all";
  status: RequestStatus | "all";
  priority: Priority | "all";
  sku: string;
  partialOnly: boolean;
  over48Only: boolean;
};

export const BLOCKED_DISPATCH_STATUSES: RequestStatus[] = [
  "CANCELLED",
  "FULFILLED",
  "REJECTED",
  "DISCREPANCY_TERMINAL",
];
