import type { KitchenRequestResponse } from "@maharaja/api/factory";
import { kitchenRequestsApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import { userName } from "../../../lib/user-names";
import type {
  KitchenRequestDispatchRepository,
  StoredKitchenDispatch,
} from "../application/kitchen-dispatch-service";
import type { DispatchQueueRow, RequestStatus } from "../domain/types";

const STORAGE_KEY = "maharaja_last_kitchen_dispatch";
export const MAIN_KITCHEN_KEY = "__MAIN_KITCHEN__";

/**
 * Backend KitchenRequest.Statuses → the dispatch queue's own status vocabulary.
 *
 * CLOSED and DISCREPANCY_REVIEW were previously unmapped and fell to CANCELLED, which
 * read as "someone called this off" on a delivery that had actually landed short.
 * DISCREPANCY_TERMINAL already existed in the union and in BLOCKED_DISPATCH_STATUSES —
 * nothing ever produced it until now.
 */
const API_STATUS_TO_UI: Record<string, RequestStatus> = {
  APPROVED_FULL: "APPROVED",
  APPROVED_PARTIAL: "PARTIALLY_FULFILLED",
  // Mapped explicitly so a part request waiting for stock reads as what it is. Left to the
  // fallback it would say CANCELLED — "someone called this off" on a request that is very
  // much alive and merely waiting on the warehouse.
  AWAITING_STOCK: "AWAITING_STOCK",
  DISPATCHED: "FULFILLED",
  RECEIVED: "FULFILLED",
  CLOSED: "FULFILLED",
  DISCREPANCY_REVIEW: "DISCREPANCY_TERMINAL",
  REJECTED: "REJECTED",
};

function statusToUiStatus(status: string): RequestStatus {
  // DRAFT and SUBMITTED have no dispatch-queue equivalent and this screen never lists
  // them. CANCELLED is the deliberate fallback because it sits in
  // BLOCKED_DISPATCH_STATUSES: an unrecognised status fails closed, never dispatchable.
  return API_STATUS_TO_UI[status] ?? "CANCELLED";
}

function hoursSince(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
}

function totalApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

async function toQueueRow(request: KitchenRequestResponse): Promise<DispatchQueueRow> {
  const approvedQuantityGrams = totalApproved(request);
  const waitingHours = hoursSince(request.approvedAt ?? request.submittedAt);
  const firstLine = request.lines[0];

  return {
    requestId: request.id,
    kitchen: request.destinationLocationId ?? MAIN_KITCHEN_KEY,
    destinationLocationId: request.destinationLocationId ?? null,
    requester: await userName(request.requestedByUserId),
    approvedBy: request.approvedByUserId ? await userName(request.approvedByUserId) : null,
    approvedAt: request.approvedAt,
    submittedAt: request.submittedAt,
    dispatchedAt: request.dispatchedAt,
    receivedAt: request.receivedAt,
    status: statusToUiStatus(request.status),
    approvedQuantityGrams,
    dispatchedQuantityGrams: request.dispatchVoucherId ? approvedQuantityGrams : 0,
    classification: request.status,
    sku: firstLine ? shortId(firstLine.itemId, "SKU") : "No lines",
    fefoBatchHint: "Open request to load FEFO pick-list",
    earliestExpiry: "—",
    waitingHours,
    priority: waitingHours > 48 ? "High" : "Normal",
    lastUpdateTime: request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    deliveryLedgerId: request.id,
    transferVoucherId: request.dispatchVoucherId ?? "Not generated",
  };
}

export class ApiKitchenDispatchRepository implements KitchenRequestDispatchRepository {
  async listQueue(): Promise<DispatchQueueRow[]> {
    const [full, partial] = await Promise.all([
      kitchenRequestsApi.list({ status: "APPROVED_FULL", limit: 100, offset: 0 }).catch(() => [] as KitchenRequestResponse[]),
      kitchenRequestsApi.list({ status: "APPROVED_PARTIAL", limit: 100, offset: 0 }).catch(() => [] as KitchenRequestResponse[]),
    ]);

    return (await Promise.all([...full, ...partial].map(toQueueRow)))
      .sort((a, b) => new Date(a.approvedAt ?? a.submittedAt).getTime() - new Date(b.approvedAt ?? b.submittedAt).getTime());
  }

  async listDispatchedAwaitingConfirmation(): Promise<DispatchQueueRow[]> {
    const dispatched = await kitchenRequestsApi
      .list({ status: "DISPATCHED", limit: 100, offset: 0 })
      .catch(() => [] as KitchenRequestResponse[]);

    return (await Promise.all(dispatched.filter((request) => !request.receivedAt).map(toQueueRow)))
      .sort((a, b) => new Date(a.dispatchedAt ?? a.approvedAt ?? a.submittedAt).getTime() - new Date(b.dispatchedAt ?? b.approvedAt ?? b.submittedAt).getTime());
  }

  loadPickList(requestId: string) {
    return kitchenRequestsApi.pickList(requestId);
  }

  dispatch(requestId: string) {
    return kitchenRequestsApi.dispatch(requestId);
  }

  saveDispatchSnapshot(snapshot: StoredKitchenDispatch) {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Ignore storage failures; the result page can still render after live navigation.
    }
  }

  loadDispatchSnapshot(): StoredKitchenDispatch | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as StoredKitchenDispatch;
    } catch {
      return null;
    }
  }
}
