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
const DISPATCHABLE_STATUSES = new Set(["APPROVED_FULL", "APPROVED_PARTIAL"]);
export const MAIN_KITCHEN_KEY = "__MAIN_KITCHEN__";

function statusToUiStatus(status: string): RequestStatus {
  if (status === "APPROVED_FULL") return "APPROVED";
  if (status === "APPROVED_PARTIAL") return "PARTIALLY_FULFILLED";
  if (status === "DISPATCHED") return "FULFILLED";
  if (status === "RECEIVED") return "FULFILLED";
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
