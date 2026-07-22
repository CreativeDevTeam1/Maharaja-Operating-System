import type { KitchenRequestResponse } from "@maharaja/api/factory";
import { attachmentsApi, kitchenRequestsApi } from "../../../lib/api";
import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type { KitchenDelivery, KitchenDiscrepancyCase, KitchenManagerWorkspace, KitchenRequest, KitchenRequestStatus } from "../domain/types";
import { kitchenManagerWorkspace } from "./mock-kitchen-manager-repository";

function sumApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

const apiStatusMap: Record<string, KitchenRequestStatus> = {
  SUBMITTED: "Pending GM Approval",
  APPROVED: "Approved",
  APPROVED_FULL: "Approved",
  APPROVED_PARTIAL: "Partially Fulfilled",
  DISPATCHED: "Partially Fulfilled",
  RECEIVED: "Fulfilled",
  REJECTED: "Rejected",
};

function toRequest(request: KitchenRequestResponse): KitchenRequest {
  const totalRequested = request.lines.reduce((sum, l) => sum + l.requestedQtyG, 0);
  const totalApproved = request.lines.reduce((sum, l) => sum + (l.approvedQtyG ?? 0), 0);
  const neededBy = request.lines.map((l) => l.needByDate).filter(Boolean).sort()[0] ?? "—";
  return {
    id: request.id,
    area: "Main Kitchen",
    station: "—",
    skuSummary: `${request.lines.length} item${request.lines.length !== 1 ? "s" : ""}`,
    requestedGrams: totalRequested,
    approvedGrams: totalApproved,
    status: apiStatusMap[request.status] ?? "Draft",
    priority: "Medium",
    neededBy,
    owner: request.requestedByUserId,
    assignedStaff: request.approvedByUserId ?? undefined,
    createdAt: request.submittedAt,
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    operationalNote: request.decisionReason ?? request.rejectionReason ?? undefined,
    requestedItems: request.lines.map((line) => ({
      id: line.id,
      name: line.itemId,
      requestedGrams: line.requestedQtyG,
      approvedGrams: line.approvedQtyG ?? undefined,
    })),
  };
}

function toDelivery(request: KitchenRequestResponse): KitchenDelivery {
  const dispatchedGrams = sumApproved(request);
  return {
    id: request.dispatchVoucherId ?? request.id,
    requestId: request.id,
    area: "Main Kitchen",
    dispatchedGrams,
    receivedGrams: 0,
    varianceGrams: -dispatchedGrams,
    status: "In transit",
    driverNote: "Accept received quantities to move stock into kitchen storage.",
    updatedAt: request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    lines: request.lines.map((line) => ({
      id: line.id,
      itemId: line.itemId,
      requestedQtyG: line.requestedQtyG,
      approvedQtyG: line.approvedQtyG ?? line.requestedQtyG,
    })),
  };
}

function toDiscrepancyCase(request: KitchenRequestResponse): KitchenDiscrepancyCase {
  return {
    requestId: request.id,
    area: "Main Kitchen",
    dispatchedGrams: sumApproved(request),
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.submittedAt,
  };
}

export class ApiKitchenManagerRepository implements KitchenManagerRepository {
  async getWorkspace(): Promise<KitchenManagerWorkspace> {
    const [allRequests, dispatched, discrepancyReview] = await Promise.all([
      kitchenRequestsApi.list({ limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISPATCHED", limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100, offset: 0 }).catch(() => []),
    ]);
    const requestQueue = allRequests.map(toRequest);
    const deliveries = dispatched.map(toDelivery);
    const discrepancies = discrepancyReview.map(toDiscrepancyCase);
    const pending = allRequests.filter((r) => r.status === "SUBMITTED").length;
    const approved = allRequests.filter((r) => r.status === "APPROVED" || r.status === "APPROVED_FULL" || r.status === "APPROVED_PARTIAL").length;
    return {
      ...kitchenManagerWorkspace,
      generatedAt: new Date().toLocaleString("en-GB"),
      requestQueue,
      deliveries,
      discrepancies,
      kpis: kitchenManagerWorkspace.kpis.map((kpi) => {
        if (kpi.id === "pending") return { ...kpi, value: String(pending), sub: `${pending} awaiting approval` };
        if (kpi.id === "approved") return { ...kpi, value: String(approved), sub: "Awaiting inventory issue", tone: approved ? "info" : "success" };
        if (kpi.id === "deliveries") return { ...kpi, value: String(deliveries.length), sub: "Waiting receipt confirmation", tone: deliveries.length ? "warning" : "success" };
        return kpi;
      }),
    };
  }

  async confirmDelivery(requestId: string, receivedQtyByLineId: Record<string, number>): Promise<void> {
    await kitchenRequestsApi.confirmReceipt(requestId, { receivedQtyByLineId });
  }

  async approveRequest(requestId: string): Promise<void> {
    await kitchenRequestsApi.approveFull(requestId);
  }

  async rejectRequest(requestId: string, reason: string): Promise<void> {
    await kitchenRequestsApi.reject(requestId, { reason });
  }

  async submitDiscrepancyReport(requestId: string, notes: string, costImpact: number | null, files: File[]): Promise<void> {
    const uploads = await Promise.all(files.map((file) => attachmentsApi.upload(file)));
    await kitchenRequestsApi.discrepancyReport(requestId, {
      notes,
      costImpact,
      attachmentIds: uploads.map((attachment) => attachment.id),
    });
  }
}
