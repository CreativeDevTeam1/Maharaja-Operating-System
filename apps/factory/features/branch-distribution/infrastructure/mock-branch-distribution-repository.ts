import type {
  BranchDistributionRepository,
  ConfirmBranchDispatchInput,
} from "../application/branch-distribution-service";
import type {
  BranchDispatchRequest,
  BranchDispatchResult,
  BranchLine,
  DistributionBatch,
} from "../domain/types";

const STORAGE_KEY = "maharaja_last_branch_dispatch";

const allLines: BranchLine[] = [
  {
    branchRequestId: "BR-1817",
    branchName: "Jeddah Corniche",
    sku: "Retail Saffron Pack",
    classification: "DIRECT_DISTRIBUTION",
    sourceLocation: "Main Inventory",
    gmApproved: true,
    dispatchOwner: "Inventory Manager",
    approvedQuantityGrams: 12_000,
    dispatchedQuantityGrams: 0,
    status: "GM_APPROVED",
    priority: "High",
    slaHours: 24,
    waitingHours: 6,
    lastUpdate: "18 min ago",
    branchConfirmationStatus: "PENDING",
    transferVoucherId: "TV-1844",
    deliveryRecordId: "BD-7731",
  },
  {
    branchRequestId: "BR-1816",
    branchName: "Riyadh Olaya",
    sku: "Premium Spice Box",
    classification: "DIRECT_DISTRIBUTION",
    sourceLocation: "Main Inventory",
    gmApproved: true,
    dispatchOwner: "Inventory Manager",
    approvedQuantityGrams: 36_000,
    dispatchedQuantityGrams: 24_000,
    status: "PARTIALLY_DISPATCHED",
    priority: "Critical",
    slaHours: 24,
    waitingHours: 31,
    lastUpdate: "42 min ago",
    branchConfirmationStatus: "DELAYED",
    transferVoucherId: "TV-1841",
    deliveryRecordId: "BD-7728",
  },
  {
    branchRequestId: "BR-1814",
    branchName: "Dammam Centre",
    sku: "Gift Tin 500g",
    classification: "DIRECT_DISTRIBUTION",
    sourceLocation: "Main Inventory",
    gmApproved: true,
    dispatchOwner: "Inventory Manager",
    approvedQuantityGrams: 18_000,
    dispatchedQuantityGrams: 18_000,
    status: "DISPATCHED",
    priority: "Normal",
    slaHours: 48,
    waitingHours: 14,
    lastUpdate: "1 h ago",
    branchConfirmationStatus: "CONFIRMED",
    transferVoucherId: "TV-1836",
    deliveryRecordId: "BD-7719",
  },
  {
    branchRequestId: "BR-1811",
    branchName: "Khobar Mall",
    sku: "Dry Fruit Mix",
    classification: "DIRECT_DISTRIBUTION",
    sourceLocation: "Main Inventory",
    gmApproved: true,
    dispatchOwner: "Inventory Manager",
    approvedQuantityGrams: 22_000,
    dispatchedQuantityGrams: 16_000,
    status: "DISCREPANCY",
    priority: "High",
    slaHours: 24,
    waitingHours: 53,
    lastUpdate: "2 h ago",
    branchConfirmationStatus: "DISCREPANCY",
    transferVoucherId: "TV-1830",
    deliveryRecordId: "BD-7708",
  },
  {
    branchRequestId: "KR-FOOD-19",
    branchName: "Jeddah Corniche",
    sku: "Finished Kunafa Tray",
    classification: "FINISHED_FOOD",
    sourceLocation: "Kitchen",
    gmApproved: true,
    dispatchOwner: "Kitchen Manager",
    approvedQuantityGrams: 12_000,
    dispatchedQuantityGrams: 0,
    status: "GM_APPROVED",
    priority: "Normal",
    slaHours: 12,
    waitingHours: 1,
    lastUpdate: "5 min ago",
    branchConfirmationStatus: "PENDING",
    transferVoucherId: "TV-K-118",
    deliveryRecordId: "KD-118",
  },
];

const mockRequest: BranchDispatchRequest = {
  branchRequestId: "BR-1816",
  branchName: "Riyadh Olaya",
  sku: "Premium Spice Box",
  classification: "DIRECT_DISTRIBUTION",
  sourceLocation: "Main Inventory",
  gmApproved: true,
  approvedQuantityGrams: 36_000,
  alreadyDispatchedGrams: 24_000,
  status: "PARTIALLY_DISPATCHED",
  currentStockGrams: 184_000,
  currentWac: 0.142,
  transferVoucherReference: "TV-1841",
};

const mockBatches: DistributionBatch[] = [
  { id: "B-DD-4401", expiryDate: "2026-08-12", availableQuantityGrams: 18_000 },
  { id: "B-DD-4470", expiryDate: "2026-10-04", availableQuantityGrams: 42_000 },
];

export class MockBranchDistributionRepository implements BranchDistributionRepository {
  async listQueue(_locale?: string) {
    return allLines;
  }

  async getRequest(_id: string) {
    return { request: mockRequest, batches: mockBatches };
  }

  async confirmDispatch({ draft, request, remainingQuantity, qty, packages }: ConfirmBranchDispatchInput): Promise<BranchDispatchResult> {
    const remainingAfter = Math.max(remainingQuantity - qty, 0);
    const timestamp = `${draft.dispatchDate} ${draft.dispatchTime}`;

    const result: BranchDispatchResult = {
      status: "DISPATCHED",
      branchRequestId: request.branchRequestId,
      branchName: request.branchName,
      sku: request.sku,
      dispatchedQuantityGrams: qty,
      dispatchedBy: "Khalifa",
      dispatchedAt: timestamp,
      packageCourierNote: draft.handoffNote || "-",
      packageCount: Number.isFinite(packages) ? packages : 0,
      branchConfirmationStatus: "Waiting confirmation",
      receivedQuantityGrams: null,
      discrepancyQuantityGrams: null,
      deliveryStatus: "Waiting confirmation",
      lastUpdatedTime: timestamp,
      systemRecords: {
        branchDeliveryRecord: `BD-${request.branchRequestId}-${Date.now().toString().slice(-5)}`,
        requestLineStatus: remainingAfter > 0 ? "PARTIALLY_DISPATCHED" : "DISPATCHED",
        transferVoucherLinked: request.transferVoucherReference,
        realtimeTrackingUpdate: "Sent to branch tracking channel",
      },
      warnings: {
        waitingBranchConfirmation: true,
        partialDispatch: remainingAfter > 0,
        mismatchDiscrepancy: false,
      },
    };

    try {
      if (typeof window !== "undefined") {
        sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
      }
    } catch {
      // sessionStorage unavailable
    }

    return result;
  }

  loadLastResult(): BranchDispatchResult | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as BranchDispatchResult;
    } catch {
      return null;
    }
  }
}
