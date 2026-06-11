import type {
  ConfirmDispatchInput,
  KitchenDispatchRepository,
} from "../application/kitchen-dispatch-service";
import type {
  DeliveryLedgerStatus,
  DispatchQueueRow,
  DispatchRequest,
  DispatchResult,
  FefoBatch,
} from "../domain/types";

const STORAGE_KEY = "maharaja_last_kitchen_dispatch";

const queueRows: DispatchQueueRow[] = [
  {
    requestId: "KR-2034",
    kitchen: "Main Kitchen",
    destinationLocationId: null,
    requester: "Pastry Lead",
    approvedBy: "General Manager",
    approvedAt: "2026-05-25T10:12:00Z",
    submittedAt: "2026-05-25T09:40:00Z",
    dispatchedAt: null,
    receivedAt: null,
    status: "APPROVED",
    approvedQuantityGrams: 48_000,
    dispatchedQuantityGrams: 0,
    classification: "Dairy",
    sku: "Heavy Cream",
    fefoBatchHint: "B-3402 / expires 2026-06-02",
    earliestExpiry: "2026-06-02",
    waitingHours: 2,
    priority: "High",
    lastUpdateTime: "12 min ago",
    deliveryLedgerId: "DL-2204",
    transferVoucherId: "TV-1831",
  },
  {
    requestId: "KR-2031",
    kitchen: "Spices Kitchen",
    destinationLocationId: "Spices Kitchen",
    requester: "Spice Prep",
    approvedBy: "General Manager",
    approvedAt: "2026-05-23T09:08:00Z",
    submittedAt: "2026-05-23T08:44:00Z",
    dispatchedAt: null,
    receivedAt: null,
    status: "PARTIALLY_FULFILLED",
    approvedQuantityGrams: 900,
    dispatchedQuantityGrams: 320,
    classification: "Spices",
    sku: "Saffron Strands",
    fefoBatchHint: "B-1190 / expires 2027-01-18",
    earliestExpiry: "2027-01-18",
    waitingHours: 51,
    priority: "Critical",
    lastUpdateTime: "8 min ago",
    deliveryLedgerId: "DL-2208",
    transferVoucherId: "TV-1828",
  },
  {
    requestId: "KR-2029",
    kitchen: "Main Kitchen",
    destinationLocationId: null,
    requester: "Bakery Lead",
    approvedBy: "General Manager",
    approvedAt: "2026-05-24T08:36:00Z",
    submittedAt: "2026-05-24T08:01:00Z",
    dispatchedAt: null,
    receivedAt: null,
    status: "APPROVED",
    approvedQuantityGrams: 125_000,
    dispatchedQuantityGrams: 0,
    classification: "Dry Goods",
    sku: "Flour Type 55",
    fefoBatchHint: "B-4475 / expires 2026-09-01",
    earliestExpiry: "2026-09-01",
    waitingHours: 26,
    priority: "Normal",
    lastUpdateTime: "36 min ago",
    deliveryLedgerId: "DL-2201",
    transferVoucherId: "TV-1824",
  },
  {
    requestId: "KR-2025",
    kitchen: "Main Kitchen",
    destinationLocationId: null,
    requester: "Cold Kitchen",
    approvedBy: "General Manager",
    approvedAt: "2026-05-23T05:30:00Z",
    submittedAt: "2026-05-23T04:52:00Z",
    dispatchedAt: null,
    receivedAt: null,
    status: "PARTIALLY_FULFILLED",
    approvedQuantityGrams: 56_000,
    dispatchedQuantityGrams: 42_000,
    classification: "Dairy",
    sku: "Mozzarella",
    fefoBatchHint: "B-3406 / expires 2026-05-31",
    earliestExpiry: "2026-05-31",
    waitingHours: 55,
    priority: "High",
    lastUpdateTime: "1 h ago",
    deliveryLedgerId: "DL-2203",
    transferVoucherId: "TV-1819",
  },
  {
    requestId: "KR-2023",
    kitchen: "Spices Kitchen",
    destinationLocationId: "Spices Kitchen",
    requester: "Hot Kitchen",
    approvedBy: "General Manager",
    approvedAt: "2026-05-25T04:10:00Z",
    submittedAt: "2026-05-25T03:45:00Z",
    dispatchedAt: null,
    receivedAt: null,
    status: "APPROVED",
    approvedQuantityGrams: 18_000,
    dispatchedQuantityGrams: 0,
    classification: "Oils",
    sku: "Olive Oil Extra Virgin",
    fefoBatchHint: "B-2510 / expires 2026-12-12",
    earliestExpiry: "2026-12-12",
    waitingHours: 8,
    priority: "Normal",
    lastUpdateTime: "2 h ago",
    deliveryLedgerId: "DL-2210",
    transferVoucherId: "TV-1817",
  },
];

const mockRequest: DispatchRequest = {
  requestId: "KR-2031",
  kitchenName: "Spices Kitchen",
  requestStatus: "PARTIALLY_FULFILLED",
  approvedQuantityGrams: 900,
  alreadyDispatchedGrams: 320,
  requester: "Spice Prep",
  classification: "Spices",
  sku: "Saffron Strands",
  transferVoucherReference: "TV-1828",
  deliveryLedgerReference: "DL-2208",
  perishable: false,
};

const mockBatches: FefoBatch[] = [
  { id: "B-1190", expiryDate: "2027-01-18", availableQuantityGrams: 410, expired: false },
  { id: "B-1184", expiryDate: "2027-04-02", availableQuantityGrams: 380, expired: false },
  { id: "B-1101", expiryDate: "2026-02-10", availableQuantityGrams: 50, expired: true },
];

export class MockKitchenDispatchRepository implements KitchenDispatchRepository {
  async listQueue() {
    return queueRows;
  }

  async getRequest(_requestId: string) {
    return { request: mockRequest, batches: mockBatches };
  }

  async confirmDispatch({ draft, request, remainingQuantity, dispatchQty }: ConfirmDispatchInput): Promise<DispatchResult> {
    const remainingAfter = Math.max(remainingQuantity - dispatchQty, 0);
    const currentRequestStatus: DeliveryLedgerStatus =
      remainingAfter === 0
        ? "FULFILLED"
        : request.requestStatus === "PARTIALLY_FULFILLED" || dispatchQty < remainingQuantity
        ? "PARTIALLY_FULFILLED"
        : "APPROVED";

    const timestamp = `${draft.dispatchDate} ${draft.dispatchTime}`;

    const result: DispatchResult = {
      dispatchStatus: "DISPATCHED",
      requestId: request.requestId,
      kitchen: request.kitchenName,
      sku: request.sku,
      dispatchedQuantityGrams: dispatchQty,
      dispatchedBy: "Khalifa",
      dispatchedAt: timestamp,
      remainingBalance: remainingAfter,
      deliveryLedger: {
        approvedQuantity: request.approvedQuantityGrams,
        cumulativeDispatched: request.alreadyDispatchedGrams + dispatchQty,
        cumulativeReceived: request.alreadyDispatchedGrams,
        remainingBalance: remainingAfter,
        lastUpdatedTime: timestamp,
        currentRequestStatus,
      },
      systemRecords: {
        kitchenDeliveryRecord: `KD-${request.requestId}-${Date.now().toString().slice(-5)}`,
        deliveryLedgerUpdate: request.deliveryLedgerReference,
        requestStatusUpdate: currentRequestStatus,
        realtimeNotification: "Sent to Kitchen Manager",
      },
      warnings: {
        partialDispatch: dispatchQty < remainingQuantity,
        escalation48h: dispatchQty < remainingQuantity && request.requestStatus === "PARTIALLY_FULFILLED",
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

  loadLastResult(): DispatchResult | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as DispatchResult;
    } catch {
      return null;
    }
  }
}
