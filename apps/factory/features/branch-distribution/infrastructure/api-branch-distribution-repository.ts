import type { BranchRequestResponse, LocationResponse } from "@maharaja/api/factory";
import { branchRequestsApi, locationsApi } from "../../../lib/api";
import type {
  BranchRequestDispatchRepository,
  StoredBranchDispatch,
} from "../application/branch-distribution-service";
import type { BranchLine, DirectLineStatus } from "../domain/types";

const STORAGE_KEY = "maharaja_last_branch_dispatch";
const DISPATCHABLE_STATUSES = new Set(["APPROVED_FULL", "APPROVED_PARTIAL"]);

function statusToUiStatus(status: string): DirectLineStatus {
  if (status === "APPROVED_FULL") return "GM_APPROVED";
  if (status === "APPROVED_PARTIAL") return "PARTIALLY_DISPATCHED";
  if (status === "DISPATCHED") return "DISPATCHED";
  if (status === "DISCREPANCY_REVIEW") return "DISCREPANCY";
  return DISPATCHABLE_STATUSES.has(status) ? "GM_APPROVED" : "DISPATCHED";
}

function hoursSince(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
}

function totalApproved(request: BranchRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

function totalDispatched(request: BranchRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.dispatchedQtyG ?? 0), 0);
}

function summarizeSkus(request: BranchRequestResponse) {
  const skus = Array.from(new Set(request.lines.map((line) => line.skuId)));
  if (skus.length === 0) return "No lines";
  if (skus.length === 1) return skus[0];
  return `${skus[0]} +${skus.length - 1}`;
}

function toQueueRow(request: BranchRequestResponse, branchNames: Record<string, string>): BranchLine {
  const waitingHours = hoursSince(request.approvedAt ?? request.submittedAt);
  const approvedQuantityGrams = totalApproved(request);
  const isDiscrepancy = request.status === "DISCREPANCY_REVIEW";

  return {
    branchRequestId: request.id,
    branchName: request.externalRequestNumber ?? branchNames[request.branchLocationId] ?? request.branchLocationId,
    sku: summarizeSkus(request),
    classification: "DIRECT_DISTRIBUTION",
    sourceLocation: "Main Inventory",
    gmApproved: DISPATCHABLE_STATUSES.has(request.status),
    dispatchOwner: "Inventory Manager",
    approvedQuantityGrams,
    dispatchedQuantityGrams: request.dispatchVoucherId ? approvedQuantityGrams : totalDispatched(request),
    status: statusToUiStatus(request.status),
    priority: waitingHours > 48 ? "High" : "Normal",
    slaHours: 48,
    waitingHours,
    lastUpdate: request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    branchConfirmationStatus: isDiscrepancy ? "DISCREPANCY" : request.receivedAt ? "CONFIRMED" : "PENDING",
    transferVoucherId: request.dispatchVoucherId ?? "Not generated",
    deliveryRecordId: request.id,
  };
}

export class ApiBranchDistributionRepository implements BranchRequestDispatchRepository {
  async listQueue(): Promise<BranchLine[]> {
    const [full, partial, discrepancy, locations] = await Promise.all([
      branchRequestsApi.list({ status: "APPROVED_FULL", limit: 100, offset: 0 }).catch(() => [] as BranchRequestResponse[]),
      branchRequestsApi.list({ status: "APPROVED_PARTIAL", limit: 100, offset: 0 }).catch(() => [] as BranchRequestResponse[]),
      branchRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100, offset: 0 }).catch(() => [] as BranchRequestResponse[]),
      locationsApi.list().catch(() => [] as LocationResponse[]),
    ]);

    const branchNames = Object.fromEntries(locations.map((l) => [l.id, `${l.code} - ${l.nameEn}`]));
    return [...full, ...partial, ...discrepancy].map((request) => toQueueRow(request, branchNames));
  }

  listReceiptQueue() {
    return branchRequestsApi.list({ status: "DISPATCHED", limit: 100, offset: 0 });
  }

  loadPickList(requestId: string) {
    return branchRequestsApi.pickList(requestId);
  }

  dispatch(requestId: string) {
    return branchRequestsApi.dispatch(requestId);
  }

  confirmReceipt(requestId: string, receivedQtyByLineId: Record<string, number>) {
    return branchRequestsApi.confirmReceipt(requestId, { receivedQtyByLineId });
  }

  closeDiscrepancy(requestId: string) {
    return branchRequestsApi.closeDiscrepancy(requestId);
  }

  saveDispatchSnapshot(snapshot: StoredBranchDispatch) {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(snapshot));
    } catch {
      // Result page can still render from the live navigation state.
    }
  }

  loadDispatchSnapshot(): StoredBranchDispatch | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as StoredBranchDispatch;
    } catch {
      return null;
    }
  }
}
