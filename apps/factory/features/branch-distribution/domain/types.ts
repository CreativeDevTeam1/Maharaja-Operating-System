export type DirectLineStatus = "GM_APPROVED" | "PARTIALLY_DISPATCHED" | "DISPATCHED" | "DISCREPANCY";

export type ConfirmationStatus = "PENDING" | "CONFIRMED" | "DELAYED" | "DISCREPANCY";

export type Priority = "Critical" | "High" | "Normal" | "Low";

export type LineClassification = "DIRECT_DISTRIBUTION" | "FINISHED_FOOD" | "SPICE_LINE";

export type SourceLocation = "Main Inventory" | "Kitchen";

export type DispatchOwner = "Inventory Manager" | "Kitchen Manager";

export type BranchLine = {
  branchRequestId: string;
  branchName: string;
  sku: string;
  classification: LineClassification;
  sourceLocation: SourceLocation;
  gmApproved: boolean;
  dispatchOwner: DispatchOwner;
  approvedQuantityGrams: number;
  dispatchedQuantityGrams: number;
  status: DirectLineStatus;
  priority: Priority;
  slaHours: number;
  waitingHours: number;
  lastUpdate: string;
  branchConfirmationStatus: ConfirmationStatus;
  transferVoucherId: string;
  deliveryRecordId: string;
};

export type BranchDispatchRequest = {
  branchRequestId: string;
  branchName: string;
  sku: string;
  classification: "DIRECT_DISTRIBUTION";
  sourceLocation: "Main Inventory";
  gmApproved: boolean;
  approvedQuantityGrams: number;
  alreadyDispatchedGrams: number;
  status: "GM_APPROVED" | "PARTIALLY_DISPATCHED";
  currentStockGrams: number;
  currentWac: number;
  transferVoucherReference: string;
};

export type DistributionBatch = {
  id: string;
  expiryDate: string;
  availableQuantityGrams: number;
};

export type BranchDispatchAttachment = { name: string; size: number };

export type BranchDispatchDraft = {
  selectedBatchId: string;
  dispatchQuantity: string;
  packageCount: string;
  handoffNote: string;
  dispatchDate: string;
  dispatchTime: string;
  attachment: BranchDispatchAttachment | null;
};

export type BranchDispatchSystemRecords = {
  branchDeliveryRecord: string;
  requestLineStatus: "PARTIALLY_DISPATCHED" | "DISPATCHED";
  transferVoucherLinked: string;
  realtimeTrackingUpdate: string;
};

export type BranchDispatchResult = {
  status: "DISPATCHED";
  branchRequestId: string;
  branchName: string;
  sku: string;
  dispatchedQuantityGrams: number;
  dispatchedBy: string;
  dispatchedAt: string;
  packageCourierNote: string;
  packageCount: number;
  branchConfirmationStatus: "Waiting confirmation";
  receivedQuantityGrams: number | null;
  discrepancyQuantityGrams: number | null;
  deliveryStatus: "In transit" | "Waiting confirmation";
  lastUpdatedTime: string;
  systemRecords: BranchDispatchSystemRecords;
  warnings: {
    waitingBranchConfirmation: boolean;
    partialDispatch: boolean;
    mismatchDiscrepancy: boolean;
  };
};

export type BranchQueueFilters = {
  branch: string;
  sku: string;
  status: DirectLineStatus | "all";
  partialOnly: boolean;
  waitingConfirmation: boolean;
  discrepancyOnly: boolean;
};
