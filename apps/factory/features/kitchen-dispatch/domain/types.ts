export type RequestStatus =
  | "APPROVED"
  | "PARTIALLY_FULFILLED"
  | "AWAITING_STOCK"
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
  // A part request still waiting for stock has nothing approved to send. It is blocked for
  // a different reason from the terminal statuses above — it will become dispatchable once
  // goods arrive and someone approves it — but it is equally undispatchable today.
  "AWAITING_STOCK",
];
