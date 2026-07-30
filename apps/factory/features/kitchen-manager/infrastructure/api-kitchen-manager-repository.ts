import type {
  KitchenRequestResponse,
  LocationResponse,
  ProductionBatchResponse,
  ProductionExceptionResponse,
  Sku,
} from "@maharaja/api/factory";
import {
  attachmentsApi,
  kitchenRequestsApi,
  locationsApi,
  productionBatchesApi,
  skusApi,
} from "../../../lib/api";
import { translateKey } from "../../../lib/i18n";
import { localizedName } from "../../../lib/localized-name";
import type { KitchenManagerRepository } from "../application/kitchen-manager-service";
import type {
  Bilingual,
  KitchenAlert,
  KitchenAlertPriority,
  KitchenArea,
  KitchenConsumption,
  KitchenDelivery,
  KitchenDiscrepancyCase,
  KitchenManagerWorkspace,
  KitchenRequest,
  KitchenRequestStatus,
} from "../domain/types";
import { kitchenManagerWorkspace } from "./mock-kitchen-manager-repository";

function sumApproved(request: KitchenRequestResponse) {
  return request.lines.reduce((sum, line) => sum + (line.approvedQtyG ?? 0), 0);
}

/** Fixed copy resolved for both locales, so an Arabic screen never shows English. */
function catalog(key: string, params?: Record<string, string | number>): Bilingual {
  return { en: translateKey("en", key, params), ar: translateKey("ar", key, params) };
}

function namePair(record: { nameEn?: string | null; nameAr?: string | null } | undefined, fallback: string): Bilingual {
  const en = localizedName(record, "en") || fallback;
  const ar = localizedName(record, "ar") || en;
  return { en, ar };
}

/** Short, human-scannable handle for a GUID-keyed record. */
function shortId(id: string) {
  return id.slice(0, 8).toUpperCase();
}

/**
 * The kitchen an id belongs to. The API models kitchens as locations, so the
 * area is looked up rather than assumed — `KITCHEN-SPICES` requests exist in
 * real data and used to render as "Main Kitchen".
 */
function areaLookup(locations: LocationResponse[]) {
  const byId = new Map<string, KitchenArea>();
  for (const location of locations) {
    if (location.type !== "Kitchen") continue;
    byId.set(location.id, location.code === "KITCHEN-SPICES" ? "Spices" : "Main Kitchen");
  }
  return (locationId: string | null | undefined): KitchenArea =>
    (locationId ? byId.get(locationId) : undefined) ?? "Main Kitchen";
}

/** Elapsed time as `2 h 15 min` / `48 min`, for an "age" column. */
function ageLabel(iso: string | null | undefined, now: number): string {
  if (!iso) return "—";
  const started = new Date(iso).getTime();
  if (Number.isNaN(started)) return "—";
  const minutes = Math.max(0, Math.round((now - started) / 60000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ${minutes % 60} min`;
  return `${Math.floor(hours / 24)} d ${hours % 24} h`;
}

/** Minutes elapsed, or 0 when the timestamp is missing/unparseable. */
function minutesSince(iso: string | null | undefined, now: number): number {
  if (!iso) return 0;
  const started = new Date(iso).getTime();
  return Number.isNaN(started) ? 0 : Math.max(0, (now - started) / 60000);
}

const APPROVAL_HIGH_AFTER_MIN = 120;
const APPROVAL_CRITICAL_AFTER_MIN = 240;

/**
 * Locations and SKUs are reference data used only to resolve names and areas.
 * The workspace reloads on every poll and after every mutation, so refetching
 * them each time is pure waste.
 *
 * ponytail: cached for the page's lifetime; add a TTL or invalidate from the
 * SKU/location admin screens if catalogue edits need to show up without a
 * reload.
 */
let referenceData: Promise<{ locations: LocationResponse[]; skus: Sku[] }> | null = null;

function loadReferenceData() {
  referenceData ??= Promise.all([locationsApi.list(), skusApi.list({ includeInactive: true })])
    .then(([locations, skus]) => ({ locations, skus }))
    .catch((cause) => {
      // A failed fetch must not be cached, or the workspace never recovers.
      referenceData = null;
      throw cause;
    });
  return referenceData;
}

export class ApiKitchenManagerRepository implements KitchenManagerRepository {
  async getWorkspace(): Promise<KitchenManagerWorkspace> {
    const [allRequests, dispatched, discrepancyReview, reference, batches, exceptions] = await Promise.all([
      kitchenRequestsApi.list({ limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISPATCHED", limit: 100, offset: 0 }),
      kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100, offset: 0 }),
      loadReferenceData(),
      productionBatchesApi.list({ limit: 100, offset: 0 }),
      // Exceptions are a newer endpoint; an empty queue must not blank the workspace.
      productionBatchesApi.exceptions().catch(() => [] as ProductionExceptionResponse[]),
    ]);

    const { locations, skus } = reference;
    const now = Date.now();
    const areaOf = areaLookup(locations);
    const kitchenLocationIds = new Set(
      locations.filter((location) => location.type === "Kitchen").map((location) => location.id),
    );
    const skuById = new Map(skus.map((sku) => [sku.id, sku]));
    const skuLabel = (id: string): Bilingual => namePair(skuById.get(id), shortId(id));

    const requestQueue = allRequests.map((request) => toRequest(request, areaOf, skuById));
    const deliveries = dispatched.map((request) => toDelivery(request, areaOf));
    const discrepancies = discrepancyReview.map((request) => toDiscrepancyCase(request, areaOf));
    const kitchenBatches = batches.filter((batch) => kitchenLocationIds.has(batch.outputLocationId));
    const consumption = toConsumption(kitchenBatches, areaOf, skuLabel);
    const alerts = toAlerts({ allRequests, discrepancyReview, kitchenBatches, exceptions, areaOf, now });

    const pending = allRequests.filter((r) => r.status === "SUBMITTED").length;
    const approved = allRequests.filter((r) => r.status === "APPROVED_FULL" || r.status === "APPROVED_PARTIAL").length;
    const urgent = alerts.filter((alert) => alert.priority !== "Medium").length;

    return {
      generatedAt: new Date().toLocaleString("en-GB"),
      requestQueue,
      deliveries,
      discrepancies,
      consumption,
      alerts,
      kpis: kitchenManagerWorkspace.kpis.map((kpi) => {
        if (kpi.id === "pending") return { ...kpi, value: String(pending), sub: `${pending} awaiting approval` };
        if (kpi.id === "approved") return { ...kpi, value: String(approved), sub: "Awaiting inventory issue", tone: approved ? "info" : "success" };
        if (kpi.id === "deliveries") return { ...kpi, value: String(deliveries.length), sub: "Waiting receipt confirmation", tone: deliveries.length ? "warning" : "success" };
        if (kpi.id === "sla") return { ...kpi, value: String(urgent), sub: "Critical and high alerts", tone: urgent ? "danger" : "success" };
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

function toRequest(
  request: KitchenRequestResponse,
  areaOf: (id: string | null | undefined) => KitchenArea,
  skuById: Map<string, Sku>,
): KitchenRequest {
  const totalRequested = request.lines.reduce((sum, l) => sum + l.requestedQtyG, 0);
  const totalApproved = request.lines.reduce((sum, l) => sum + (l.approvedQtyG ?? 0), 0);
  const neededBy = request.lines.map((l) => l.needByDate).filter(Boolean).sort()[0] ?? "—";
  return {
    id: request.id,
    area: areaOf(request.destinationLocationId),
    station: "—",
    skuSummary: `${request.lines.length} item${request.lines.length !== 1 ? "s" : ""}`,
    requestedGrams: totalRequested,
    approvedGrams: totalApproved,
    status: request.status as KitchenRequestStatus,
    priority: "Medium",
    neededBy,
    owner: request.requestedByUserId,
    assignedStaff: request.approvedByUserId ?? undefined,
    createdAt: request.submittedAt,
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt,
    operationalNote: request.decisionReason ?? request.rejectionReason ?? undefined,
    requestedItems: request.lines.map((line) => ({
      id: line.id,
      name: localizedName(skuById.get(line.itemId), "en") || shortId(line.itemId),
      requestedGrams: line.requestedQtyG,
      approvedGrams: line.approvedQtyG ?? undefined,
    })),
  };
}

function toDelivery(
  request: KitchenRequestResponse,
  areaOf: (id: string | null | undefined) => KitchenArea,
): KitchenDelivery {
  const dispatchedGrams = sumApproved(request);
  return {
    id: request.dispatchVoucherId ?? request.id,
    requestId: request.id,
    area: areaOf(request.destinationLocationId),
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

function toDiscrepancyCase(
  request: KitchenRequestResponse,
  areaOf: (id: string | null | undefined) => KitchenArea,
): KitchenDiscrepancyCase {
  return {
    requestId: request.id,
    area: areaOf(request.destinationLocationId),
    dispatchedGrams: sumApproved(request),
    updatedAt: request.receivedAt ?? request.dispatchedAt ?? request.submittedAt,
  };
}

/**
 * Planned-versus-actual usage, one row per ingredient of a kitchen production
 * batch. A batch that has not consumed anything yet contributes no rows —
 * `consumedQuantityG` is null until the consume step runs, and showing that as
 * 0 g would read as a 100% under-plan variance.
 */
function toConsumption(
  batches: ProductionBatchResponse[],
  areaOf: (id: string | null | undefined) => KitchenArea,
  skuLabel: (id: string) => Bilingual,
): KitchenConsumption[] {
  const rows: KitchenConsumption[] = [];
  for (const batch of batches) {
    for (const ingredient of batch.ingredients ?? []) {
      const actual = ingredient.finalQuantityG ?? ingredient.consumedQuantityG;
      if (actual === null || actual === undefined) continue;
      const variance = actual - ingredient.plannedQuantityG;
      rows.push({
        id: shortId(ingredient.id),
        area: areaOf(batch.outputLocationId),
        sku: skuLabel(ingredient.ingredientSkuId),
        plannedGrams: ingredient.plannedQuantityG,
        actualGrams: actual,
        varianceGrams: variance,
        batch: shortId(batch.id),
        status: variance === 0 ? "On plan" : variance > 0 ? "Over plan" : "Under plan",
      });
    }
  }
  // Biggest absolute variance first — the rows worth reviewing lead the table.
  return rows.sort((a, b) => Math.abs(b.varianceGrams) - Math.abs(a.varianceGrams));
}

/**
 * No backend "kitchen alerts" endpoint exists, so the queue is derived from the
 * real signals that do: requests stuck awaiting approval, requests in
 * discrepancy review, and production batches with unresolved deviations. This
 * mirrors how the alerts-monitoring feature derives its own feed.
 */
function toAlerts({
  allRequests,
  discrepancyReview,
  kitchenBatches,
  exceptions,
  areaOf,
  now,
}: {
  allRequests: KitchenRequestResponse[];
  discrepancyReview: KitchenRequestResponse[];
  kitchenBatches: ProductionBatchResponse[];
  exceptions: ProductionExceptionResponse[];
  areaOf: (id: string | null | undefined) => KitchenArea;
  now: number;
}): KitchenAlert[] {
  const gm = catalog("kitchenManager.alertOwner.generalManager");
  const km = catalog("kitchenManager.alertOwner.kitchenManager");
  const alerts: KitchenAlert[] = [];

  for (const request of discrepancyReview) {
    alerts.push({
      id: `KA-DISC-${shortId(request.id)}`,
      area: areaOf(request.destinationLocationId),
      priority: "Critical",
      title: catalog("kitchenManager.alert.discrepancyReview"),
      owner: km,
      age: ageLabel(request.receivedAt ?? request.dispatchedAt ?? request.submittedAt, now),
      linkedRecord: shortId(request.id),
      linkedHref: "/dashboard/kitchen/deliveries",
    });
  }

  for (const request of allRequests.filter((item) => item.status === "SUBMITTED")) {
    const waited = minutesSince(request.submittedAt, now);
    const priority: KitchenAlertPriority =
      waited >= APPROVAL_CRITICAL_AFTER_MIN ? "Critical" : waited >= APPROVAL_HIGH_AFTER_MIN ? "High" : "Medium";
    alerts.push({
      id: `KA-APPR-${shortId(request.id)}`,
      area: areaOf(request.destinationLocationId),
      priority,
      title: catalog("kitchenManager.alert.awaitingApproval"),
      owner: gm,
      age: ageLabel(request.submittedAt, now),
      linkedRecord: shortId(request.id),
      linkedHref: "/dashboard/kitchen/requests",
    });
  }

  const exceptionByBatchId = new Map(exceptions.map((item) => [item.batchId, item]));
  for (const batch of kitchenBatches) {
    if (!batch.hasDeviation) continue;
    const exception = exceptionByBatchId.get(batch.id);
    // Reviewed deviations are settled; acknowledged-but-unreviewed still needs GM sign-off.
    if (exception?.reviewedAt || batch.deviationReviewedAt) continue;
    const acknowledged = Boolean(batch.deviationAcknowledgedAt);
    alerts.push({
      id: `KA-DEV-${shortId(batch.id)}`,
      area: areaOf(batch.outputLocationId),
      priority: acknowledged ? "High" : "Critical",
      title: catalog(
        acknowledged ? "kitchenManager.alert.deviationAwaitingReview" : "kitchenManager.alert.deviationUnacknowledged",
      ),
      owner: acknowledged ? gm : km,
      age: ageLabel(batch.startedAt, now),
      linkedRecord: shortId(batch.id),
      linkedHref: "/dashboard/production/exceptions",
    });
  }

  const rank: Record<KitchenAlertPriority, number> = { Critical: 0, High: 1, Medium: 2 };
  return alerts.sort((a, b) => rank[a.priority] - rank[b.priority]);
}
