import type { KitchenRequestResponse } from "@maharaja/api/factory";
import { kitchenRequestsApi } from "../../../lib/api";
import type {
  KitchenRequestDispatchRepository,
  StoredKitchenDispatch,
} from "../application/kitchen-dispatch-service";
import type { DispatchQueueRow, Kitchen, RequestStatus } from "../domain/types";

const STORAGE_KEY = "maharaja_last_kitchen_dispatch";
const DISPATCHABLE_STATUSES = new Set(["APPROVED_FULL", "APPROVED_PARTIAL"]);

function statusToUiStatus(status: string): RequestStatus {
  if (status === "APPROVED_FULL") return "APPROVED";
  if (status === "APPROVED_PARTIAL") return "PARTIALLY_FULFILLED";
  if (status === "DISPATCHED") return "FULFILLED";
  if (status === "REJECTED") return "REJECTED";
  return DISPATCHABLE_STATUSES.has(status) ? "APPROVED" : "CANCELLED";
}

function hoursSince(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
}

function totalApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

function toQueueRow(request: KitchenRequestResponse): DispatchQueueRow {
  const approvedQuantityGrams = totalApproved(request);
  const waitingHours = hoursSince(request.approvedAt ?? request.submittedAt);
  const firstLine = request.lines[0];

  return {
    requestId: request.id,
    kitchen: "Main Kitchen" as Kitchen,
    requester: request.requestedByUserId,
    status: statusToUiStatus(request.status),
    approvedQuantityGrams,
    dispatchedQuantityGrams: request.dispatchVoucherId ? approvedQuantityGrams : 0,
    classification: request.status,
    sku: firstLine?.itemId ?? "No lines",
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

    return [...full, ...partial].map(toQueueRow);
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
