import type { KitchenRequestResponse, ProductionBatchResponse } from "@maharaja/api/factory";
import { attachmentsApi, kitchenRequestsApi, productionBatchesApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import { userName } from "../../../lib/user-names";

import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type {
  KitchenAlert,
  KitchenConsumption,
  KitchenDelivery,
  KitchenDiscrepancyCase,
  KitchenManagerWorkspace,
  KitchenRequest,
  KitchenRequestStatus,
} from "../domain/types";
// Only the KPI catalogue (ids, labels, icons) is reused; all values below are live.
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

async function toRequest(request: KitchenRequestResponse): Promise<KitchenRequest> {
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
    owner: await userName(request.requestedByUserId),
    assignedStaff: request.approvedByUserId ? await userName(request.approvedByUserId) : undefined,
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


/**
 * Planned-vs-actual ingredient usage, read from the production batches themselves.
 * The deviation endpoint only returns ingredients that moved outside tolerance, so
 * this table is the exception list by construction — an on-plan ingredient has no row.
 */
async function loadConsumption(): Promise<KitchenConsumption[]> {
  const batches = await productionBatchesApi.list({ limit: 25, offset: 0 }).catch(() => [] as ProductionBatchResponse[]);
  const withDeviations = batches.filter((batch) => batch.hasDeviation).slice(0, 10);

  const perBatch = await Promise.all(
    withDeviations.map(async (batch) => {
      const rows = await productionBatchesApi.deviations(batch.id).catch(() => []);
      return rows.map((row): KitchenConsumption => {
        const variance = row.actualQtyG - row.expectedQtyG;
        return {
          id: row.id,
          area: "Main Kitchen",
          sku: row.ingredientNameEn || row.ingredientSkuCode,
          plannedGrams: row.expectedQtyG,
          actualGrams: row.actualQtyG,
          varianceGrams: variance,
          batch: batch.batchCode,
          status: variance > 0 ? "Over plan" : variance < 0 ? "Under plan" : "On plan",
        };
      });
    }),
  );

  return perBatch.flat();
}

function hoursAgo(iso: string | null | undefined) {
  if (!iso) return 0;
  const then = new Date(iso).getTime();
  if (Number.isNaN(then)) return 0;
  return Math.max(0, (Date.now() - then) / 3_600_000);
}

function age(iso: string | null | undefined) {
  const hours = hoursAgo(iso);
  if (hours < 1) return `${Math.round(hours * 60)} min`;
  return `${Math.floor(hours)} h ${Math.round((hours % 1) * 60)} min`;
}

/**
 * Alerts are a view over what the workspace already loaded rather than a stored
 * entity — the backend has no alerts table, so inventing one would mean inventing
 * data. Each row points at a record the manager can actually open.
 */
function buildAlerts(
  requests: KitchenRequest[],
  deliveries: KitchenDelivery[],
  consumption: KitchenConsumption[],
): KitchenAlert[] {
  const alerts: KitchenAlert[] = [];

  for (const request of requests.filter((row) => row.status === "Pending GM Approval")) {
    const waited = hoursAgo(request.createdAt);
    alerts.push({
      id: `PENDING-${request.id}`,
      area: request.area,
      priority: waited > 24 ? "Critical" : waited > 4 ? "High" : "Medium",
      title: `Request waiting on GM approval since ${age(request.createdAt)}`,
      owner: request.owner,
      age: age(request.createdAt),
      linkedRecord: shortId(request.id, "KR"),
    });
  }

  for (const delivery of deliveries) {
    alerts.push({
      id: `DELIVERY-${delivery.id}`,
      area: delivery.area,
      priority: hoursAgo(delivery.updatedAt) > 24 ? "High" : "Medium",
      title: "Dispatched delivery awaiting receipt confirmation",
      owner: "Kitchen Manager",
      age: age(delivery.updatedAt),
      linkedRecord: shortId(delivery.requestId, "KR"),
    });
  }

  for (const row of consumption.filter((item) => item.status !== "On plan")) {
    alerts.push({
      id: `USAGE-${row.id}`,
      area: row.area,
      priority: Math.abs(row.varianceGrams) > 1000 ? "High" : "Medium",
      title: `${row.sku} usage ${row.status === "Over plan" ? "over" : "under"} plan by ${Math.abs(Math.round(row.varianceGrams)).toLocaleString("en-US")} g`,
      owner: "Kitchen Manager",
      age: "—",
      linkedRecord: row.batch,
    });
  }

  const rank = { Critical: 0, High: 1, Medium: 2 };
  return alerts.sort((a, b) => rank[a.priority] - rank[b.priority]).slice(0, 12);
}

export class ApiKitchenManagerRepository implements KitchenManagerRepository {
  async getWorkspace(): Promise<KitchenManagerWorkspace> {
    const [allRequests, dispatched, discrepancyReview, consumption] = await Promise.all([
      kitchenRequestsApi.list({ limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISPATCHED", limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100, offset: 0 }).catch(() => []),
      loadConsumption(),
    ]);
    const requestQueue = await Promise.all(allRequests.map(toRequest));
    const deliveries = dispatched.map(toDelivery);
    const discrepancies = discrepancyReview.map(toDiscrepancyCase);
    const pending = allRequests.filter((r) => r.status === "SUBMITTED").length;
    const approved = allRequests.filter((r) => r.status === "APPROVED" || r.status === "APPROVED_FULL" || r.status === "APPROVED_PARTIAL").length;
    // KPI ids/labels/icons come from the catalogue below; every value is computed
    // from the rows just loaded.
    const slaRisk = requestQueue.filter(
      (row) => row.status === "Pending GM Approval" && hoursAgo(row.createdAt) > 24,
    ).length;

    return {
      generatedAt: new Date().toLocaleString("en-GB"),
      requestQueue,
      deliveries,
      discrepancies,
      consumption,
      alerts: buildAlerts(requestQueue, deliveries, consumption),
      kpis: kitchenManagerWorkspace.kpis.map((kpi) => {
        if (kpi.id === "pending") return { ...kpi, value: String(pending), sub: `${pending} awaiting approval` };
        if (kpi.id === "approved") return { ...kpi, value: String(approved), sub: "Awaiting inventory issue", tone: approved ? "info" : "success" };
        if (kpi.id === "deliveries") return { ...kpi, value: String(deliveries.length), sub: "Waiting receipt confirmation", tone: deliveries.length ? "warning" : "success" };
        if (kpi.id === "sla") return { ...kpi, value: String(slaRisk), sub: "Pending over 24 hours", tone: slaRisk ? "danger" : "success" };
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
