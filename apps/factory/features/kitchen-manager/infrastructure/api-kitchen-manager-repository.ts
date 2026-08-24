import type { KitchenRequestResponse, ProductionBatchResponse } from "@maharaja/api/factory";
import { attachmentsApi, kitchenRequestsApi, locationsApi, productionBatchesApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import { skuName } from "../../../lib/sku-names";
import { userName } from "../../../lib/user-names";

import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type {
  DiscrepancyNoteInput,
  KitchenAlert,
  KitchenAvailabilitySnapshot,
  KitchenConsumption,
  KitchenDelivery,
  KitchenDeliveryStatus,
  KitchenDiscrepancyCase,
  KitchenManagerWorkspace,
  KitchenRequest,
  KitchenRequestChain,
  KitchenRequestStatus,
} from "../domain/types";

function sumApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

// Covers every KitchenRequest.Statuses value the backend can emit. CLOSED and
// DISCREPANCY_REVIEW were missing, so finished requests fell through to the "Draft"
// default and a delivery still short of stock read as untouched paperwork.
const apiStatusMap: Record<string, KitchenRequestStatus> = {
  DRAFT: "Draft",
  SUBMITTED: "Pending approval",
  // A part request the warehouse cannot serve yet. Distinct from SUBMITTED on purpose:
  // nobody can act on it, so it must not read as sitting in the approval queue.
  AWAITING_STOCK: "Awaiting stock",
  APPROVED: "Approved",
  APPROVED_FULL: "Approved",
  APPROVED_PARTIAL: "Partially Fulfilled",
  // Approve and dispatch happen in the same backend call now, so DISPATCHED is what a
  // request reads as the instant it's approved — "on its way to the kitchen," not a
  // partial-quantity state (that's APPROVED_PARTIAL, which itself is now only a
  // transient mid-call value).
  DISPATCHED: "In Transit",
  RECEIVED: "Fulfilled",
  CLOSED: "Fulfilled",
  DISCREPANCY_REVIEW: "Discrepancy Review",
  REJECTED: "Rejected",
};

async function toRequest(request: KitchenRequestResponse): Promise<KitchenRequest> {
  const totalRequested = request.lines.reduce((sum, l) => sum + l.requestedQtyG, 0);
  const totalApproved = request.lines.reduce((sum, l) => sum + (l.approvedQtyG ?? 0), 0);
  const neededBy = request.lines.map((l) => l.needByDate).filter(Boolean).sort()[0] ?? "—";
  const requestedItems = await Promise.all(request.lines.map(async (line) => ({
    id: line.id,
    name: line.itemName ?? (await skuName(line.itemId)),
    requestedGrams: line.requestedQtyG,
    approvedGrams: line.approvedQtyG ?? undefined,
  })));
  return {
    id: request.id,
    areaLocationId: request.destinationLocationId ?? null,
    skuSummary: requestedItems.map((item) => item.name).join(", "),
    requestedGrams: totalRequested,
    approvedGrams: totalApproved,
    status: apiStatusMap[request.status] ?? "Draft",
    neededBy,
    owner: await userName(request.requestedByUserId),
    assignedStaff: request.approvedByUserId ? await userName(request.approvedByUserId) : undefined,
    createdAt: request.submittedAt,
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    operationalNote: request.decisionReason ?? request.rejectionReason ?? undefined,
    parentRequestId: request.parentRequestId ?? null,
    origin: request.origin ?? "Manual",
    backorderSequence: request.backorderSequence ?? 0,
    shortfallReason: request.shortfallReason ?? null,
    // Surfaced, never silently extended: a part request that has outlived its need-by date
    // is still the kitchen's problem, and hiding it would be the same as moving the date.
    overdue: isOverdue(neededBy, request.status),
    requestedItems,
  };
}

const OPEN_STATUSES = new Set(["SUBMITTED", "AWAITING_STOCK", "APPROVED_FULL", "APPROVED_PARTIAL"]);

function isOverdue(neededBy: string, status: string): boolean {
  if (!OPEN_STATUSES.has(status) || neededBy === "—") return false;
  const due = new Date(neededBy).getTime();
  return Number.isFinite(due) && due < Date.now();
}

/** How many part requests are still open beneath each parent, keyed by parent id. */
function countOpenPartRequests(requests: KitchenRequestResponse[]): Map<string, number> {
  const counts = new Map<string, number>();
  for (const request of requests) {
    if (!request.parentRequestId || !OPEN_STATUSES.has(request.status)) continue;
    counts.set(request.parentRequestId, (counts.get(request.parentRequestId) ?? 0) + 1);
  }
  return counts;
}

/**
 * A delivery is a dispatched request, so its state is the request's own timestamps —
 * not a constant. It used to be hardcoded to "In transit" with 0 g received, which made
 * a confirmed delivery indistinguishable from an untouched one and left the dashboard's
 * confirmation count permanently at zero.
 *
 * `receivedByLineId` carries the quantities actually weighed in, for the lines that
 * varied enough to be recorded. A confirmed line with no recorded variance was received
 * in full — that is what confirming within tolerance means.
 */
async function toDelivery(
  request: KitchenRequestResponse,
  receivedByLineId: Map<string, number>,
): Promise<KitchenDelivery> {
  const dispatchedGrams = sumApproved(request);
  const confirmed = request.receivedAt !== null;
  const receivedGrams = confirmed
    ? request.lines.reduce((sum, line) => {
        const approved = line.approvedQtyG ?? 0;
        return sum + (receivedByLineId.get(line.id) ?? approved);
      }, 0)
    : 0;

  const status: KitchenDeliveryStatus = request.status === "DISCREPANCY_REVIEW"
    ? "Exception"
    : confirmed
      ? receivedGrams < dispatchedGrams ? "Partial" : "Confirmed"
      : "In transit";

  return {
    id: request.dispatchVoucherId ?? request.id,
    requestId: request.id,
    areaLocationId: request.destinationLocationId ?? null,
    dispatchedGrams,
    receivedGrams,
    varianceGrams: receivedGrams - dispatchedGrams,
    status,
    driverNote: confirmed
      ? "Received into kitchen storage."
      : "Accept received quantities to move stock into kitchen storage.",
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    lines: await Promise.all(request.lines.map(async (line) => ({
      id: line.id,
      itemId: line.itemId,
      itemName: line.itemName ?? (await skuName(line.itemId)),
      requestedQtyG: line.requestedQtyG,
      approvedQtyG: line.approvedQtyG ?? line.requestedQtyG,
    }))),
  };
}

function toDiscrepancyCase(request: KitchenRequestResponse): KitchenDiscrepancyCase {
  return {
    requestId: request.id,
    areaLocationId: request.destinationLocationId ?? null,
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
  const withDeviations = batches
    .filter((batch) => batch.hasDeviation && batch.deviationStatus !== "RESOLVED")
    .slice(0, 10);

  const perBatch = await Promise.all(
    withDeviations.map(async (batch) => {
      const rows = await productionBatchesApi.deviations(batch.id).catch(() => []);
      return rows.map((row): KitchenConsumption => {
        const variance = row.actualQtyG - row.expectedQtyG;
        return {
          id: row.id,
          areaLocationId: batch.outputLocationId ?? null,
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

  for (const request of requests.filter((row) => row.status === "Pending approval")) {
    const waited = hoursAgo(request.createdAt);
    alerts.push({
      id: `PENDING-${request.id}`,
      areaLocationId: request.areaLocationId,
      priority: waited > 24 ? "Critical" : waited > 4 ? "High" : "Medium",
      title: `Request waiting on GM approval since ${age(request.createdAt)}`,
      owner: request.owner,
      age: age(request.createdAt),
      linkedRecord: shortId(request.id, "KR"),
    });
  }

  for (const delivery of deliveries.filter((row) => row.status !== "Confirmed")) {
    alerts.push({
      id: `DELIVERY-${delivery.id}`,
      areaLocationId: delivery.areaLocationId,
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
      areaLocationId: row.areaLocationId,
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
    const [allRequests, discrepancyReview, discrepancyLines, kitchens, consumption] = await Promise.all([
      kitchenRequestsApi.list({ limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100, offset: 0 }).catch(() => []),
      kitchenRequestsApi.discrepancyHistory().catch(() => []),
      locationsApi.list({ type: "Kitchen", isActive: true }).catch(() => []),
      loadConsumption(),
    ]);

    const receivedByLineId = new Map(discrepancyLines.map((line) => [line.lineId, line.receivedQtyG]));
    const openPartRequests = countOpenPartRequests(allRequests);
    const requestQueue = (await Promise.all(allRequests.map(toRequest)))
      .map((row) => ({ ...row, openPartRequestCount: openPartRequests.get(row.id) ?? 0 }));
    // Every request that has been dispatched is a delivery record, whatever it did next.
    // Listing only status=DISPATCHED dropped the confirmed and closed ones — the exact
    // rows the "delivery confirmations" figure is meant to count.
    const deliveries = await Promise.all(allRequests
      .filter((request) => request.dispatchedAt !== null)
      .map((request) => toDelivery(request, receivedByLineId)));
    const discrepancies = discrepancyReview.map(toDiscrepancyCase);

    return {
      generatedAt: new Date().toLocaleString("en-GB"),
      kitchenCount: kitchens.length,
      overdueRequestCount: requestQueue.filter(
        (row) => row.status === "Pending approval" && hoursAgo(row.createdAt) > 24,
      ).length,
      requestQueue,
      deliveries,
      discrepancies,
      consumption,
      alerts: buildAlerts(requestQueue, deliveries, consumption),
    };
  }

  async confirmDelivery(
    requestId: string,
    receivedQtyByLineId: Record<string, number>,
    discrepancyNote?: DiscrepancyNoteInput,
  ): Promise<void> {
    const files = discrepancyNote?.files ?? [];
    const uploads = files.length ? await Promise.all(files.map((file) => attachmentsApi.upload(file))) : [];
    await kitchenRequestsApi.confirmReceipt(requestId, {
      receivedQtyByLineId,
      discrepancyNotes: discrepancyNote?.notes || null,
      discrepancyCostImpact: discrepancyNote?.costImpact ?? null,
      discrepancyAttachmentIds: uploads.map((attachment) => attachment.id),
    });
  }

  async approveRequest(requestId: string): Promise<void> {
    await kitchenRequestsApi.approveFull(requestId);
  }

  async approvePartial(
    requestId: string,
    approvedQtyByLineId: Record<string, number>,
    reason: string,
  ): Promise<void> {
    await kitchenRequestsApi.approvePartial(requestId, { approvedQtyByLineId, reason });
  }

  async getAvailability(requestId: string): Promise<KitchenAvailabilitySnapshot> {
    const rows = await kitchenRequestsApi.availability(requestId);

    return {
      requestId,
      // Every row is checked in one pass server-side, so they share a timestamp.
      checkedAt: rows[0]?.checkedAt ?? new Date().toISOString(),
      lines: await Promise.all(rows.map(async (row, index) => {
        const available = row.availableAtMainG ?? row.onHandG;
        return {
          // lineId is newer than this endpoint; fall back to position so an older backend
          // still renders rather than collapsing every row onto an undefined key.
          lineId: row.lineId ?? `line-${index}`,
          itemId: row.skuId,
          // The endpoint returns only the Guid. Resolved through the session-cached
          // catalogue, the same way every other screen turns a SKU id into a name.
          itemName: await skuName(row.skuId),
          requestedG: row.requestedG,
          availableG: available,
          shortfallG: row.shortfallG ?? Math.max(0, row.requestedG - available),
        };
      })),
    };
  }

  async getChain(requestId: string): Promise<KitchenRequestChain> {
    const chain = await kitchenRequestsApi.chain(requestId);

    return {
      rootRequestId: chain.rootRequestId,
      totalRequestedGrams: chain.totalRequestedQtyG,
      totalApprovedGrams: chain.totalApprovedQtyG,
      totalReceivedGrams: chain.totalReceivedQtyG,
      nodes: chain.nodes.map((node) => ({
        id: node.id,
        parentRequestId: node.parentRequestId,
        origin: node.origin,
        backorderSequence: node.backorderSequence,
        status: apiStatusMap[node.status] ?? "Draft",
        rawStatus: node.status,
        submittedAt: node.submittedAt,
        requestedGrams: node.requestedQtyG,
        approvedGrams: node.approvedQtyG,
        receivedGrams: node.receivedQtyG,
      })),
    };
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
