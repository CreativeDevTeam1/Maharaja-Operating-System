import type {
  CurrentStockResponse,
  LocationResponse,
  Sku,
} from "@maharaja/api/factory";
import { isApiError } from "@maharaja/api/errors";
import {
  branchRequestsApi,
  deadLettersApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  inventoryApi,
  kitchenRequestsApi,
  locationsApi,
  skusApi,
} from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import { translateKey } from "../../../lib/i18n";
import { localizedCodeLabel, localizedName } from "../../../lib/localized-name";
import { isMainInventoryClassification } from "../../skus/domain/types";
import type { FactoryInventoryRepository } from "../application/inventory-service";
import type { Bilingual, CurrentStockItem, InventoryWorkspaceOverview, LowStockItem } from "../domain/types";

function bilingual(en: string, ar = en): Bilingual {
  return { en, ar };
}

/**
 * Both sides of a label resolved from the shared catalogue. The workspace maps
 * API rows to `Bilingual` pairs up front (the UI picks a side at render time),
 * so any fixed copy has to be resolved for both locales here — filling `.ar`
 * with English is what left Arabic screens showing English labels.
 */
function catalog(key: string, params?: Record<string, string | number>): Bilingual {
  return { en: translateKey("en", key, params), ar: translateKey("ar", key, params) };
}

/** Bilingual name of an API record that carries `nameEn` / `nameAr`. */
function namePair(record: { nameEn?: string | null; nameAr?: string | null } | undefined | null): Bilingual {
  return { en: localizedName(record, "en"), ar: localizedName(record, "ar") };
}

/**
 * What a kitchen-request row is actually for, not which kitchen it went to —
 * every row used to show the same static "Kitchen" label regardless of what
 * was requested.
 */
function firstLineLabel(skus: Map<string, Sku>, row: { lines: { itemId: string }[] }): Bilingual {
  const first = row.lines[0];
  if (!first) return bilingual("No lines");
  const label = skuLabel(skus, first.itemId);
  if (row.lines.length === 1) return label;
  return { en: `${label.en} +${row.lines.length - 1}`, ar: `${label.ar} +${row.lines.length - 1}` };
}

function codePair(
  record: { code?: string | null; nameEn?: string | null; nameAr?: string | null } | undefined | null,
): Bilingual {
  return { en: localizedCodeLabel(record, "en"), ar: localizedCodeLabel(record, "ar") };
}

const statusKeys: Record<string, string> = {
  DRAFT: "workflowStatus.draft",
  SUBMITTED: "workflowStatus.submitted",
  APPROVED_FULL: "workflowStatus.approvedFull",
  APPROVED_PARTIAL: "workflowStatus.approvedPartial",
  APPROVED: "workflowStatus.approved",
  REJECTED: "workflowStatus.rejected",
  DISPATCHED: "workflowStatus.dispatched",
  RECEIVED: "workflowStatus.received",
  CLOSED: "workflowStatus.closed",
  DISCREPANCY_REVIEW: "workflowStatus.discrepancyReview",
  PENDING: "workflowStatus.pending",
  VOIDED: "workflowStatus.voided",
  ACTIVE: "workflowStatus.active",
  EXPIRED: "workflowStatus.expired",
  DEPLETED: "workflowStatus.depleted",
};

const reasonKeys: Record<string, string> = {
  SPOILAGE: "reasonCode.spoilage",
  COUNT_VARIANCE: "reasonCode.countVariance",
  EXPIRY: "reasonCode.expiry",
  THEFT: "reasonCode.theft",
  OTHER: "reasonCode.other",
};

/** Backend status/reason codes are stable identifiers — translate, don't prettify. */
function codeLabel(map: Record<string, string>, value: string | null | undefined): Bilingual {
  if (!value) return bilingual("-");
  const key = map[value.trim().toUpperCase().replaceAll(" ", "_")];
  return key ? catalog(key) : bilingual(value.replaceAll("_", " "));
}

const statusPair = (value: string | null | undefined) => codeLabel(statusKeys, value);
const reasonPair = (value: string | null | undefined) => codeLabel(reasonKeys, value);

/** A note that falls back to the translated status when the row carries none. */
function notePair(note: string | null | undefined, status: string): Bilingual {
  return note?.trim() ? bilingual(note) : statusPair(status);
}

function formatQuantityG(value: number, unit = "g") {
  if (!Number.isFinite(value)) return `0 ${unit}`;
  return `${value.toLocaleString("en-US", { maximumFractionDigits: unit === "pcs" ? 0 : 4 })} ${unit}`;
}

function formatMoney(value: number) {
  return `EGP ${value.toLocaleString("en-US", { maximumFractionDigits: value >= 100 ? 0 : 2 })}`;
}

function shortRef(prefix: string, value: string) {
  return `${prefix}-${value.slice(0, 8).toUpperCase()}`;
}

function agePair(value?: string | null): Bilingual {
  if (!value) return bilingual("-");
  const then = new Date(value).getTime();
  if (Number.isNaN(then)) return bilingual("-");
  const hours = Math.max(0, Math.round((Date.now() - then) / 3_600_000));
  if (hours >= 24) return catalog("duration.days", { count: Math.floor(hours / 24) });
  if (hours >= 1) return catalog("duration.hours", { count: hours });
  return catalog("duration.lessThanHour");
}

/** English side only — for the few fields typed as a plain string. */
const ageLabel = (value?: string | null) => agePair(value).en;

export function mapCurrentStock(row: CurrentStockResponse): CurrentStockItem {
  const quantity = row.quantity ?? row.quantityG;
  const currentWacPerUnit = row.currentWacPerUnit ?? row.currentWacPerG;

  return {
    skuId: row.skuId,
    skuCode: row.skuCode,
    skuName: bilingual(row.skuNameEn, row.skuNameAr || row.skuNameEn),
    classification: row.classification,
    locationId: row.locationId,
    locationCode: row.locationCode,
    quantityG: row.quantityG,
    quantity,
    unitOfMeasure: row.unitOfMeasure ?? "g",
    currentWacPerG: row.currentWacPerG,
    currentWacPerUnit,
    stockValue: row.stockValue,
    earliestExpiry: row.earliestExpiry ?? null,
    categoryCode: row.categoryCode ?? null,
    categoryName: row.categoryName ?? null,
  };
}

/**
 * Items with a reorder level but nothing left on hand have no stock row at all, yet they are the
 * ones most in need of ordering — list them at zero so the low-stock view does not miss them.
 */
export function outOfStockRows(
  stocked: CurrentStockItem[],
  skus: Sku[],
  factory: { id: string; code: string },
): CurrentStockItem[] {
  const present = new Set(stocked.map((row) => row.skuId));
  return skus
    .filter((sku) => sku.isActive && sku.lowStockThresholdG != null && !present.has(sku.id)
      && isMainInventoryClassification(sku.classification))
    .map((sku) => ({
      skuId: sku.id,
      skuCode: sku.code,
      skuName: bilingual(sku.nameEn, sku.nameAr || sku.nameEn),
      classification: sku.classification,
      locationId: factory.id,
      locationCode: factory.code,
      quantityG: 0,
      quantity: 0,
      unitOfMeasure: sku.unitOfMeasure ?? "g",
      currentWacPerG: sku.currentWacPerG ?? 0,
      currentWacPerUnit: sku.currentWacPerG ?? 0,
      stockValue: 0,
      earliestExpiry: null,
      categoryCode: sku.categoryCode ?? null,
      categoryName: sku.categoryName ?? null,
      lowStockThresholdG: sku.lowStockThresholdG,
    }));
}

export function stockToLowStock(items: CurrentStockItem[], skus: Map<string, Sku>): LowStockItem[] {
  return items
    .flatMap((item) => {
      const sku = skus.get(item.skuId);
      const threshold = sku?.lowStockThresholdG;
      return sku?.isActive !== false && threshold != null && item.quantityG <= threshold ? [{ item, threshold }] : [];
    })
    .sort((a, b) => (a.item.quantityG / Math.max(a.threshold, 1)) - (b.item.quantityG / Math.max(b.threshold, 1)))
    .map(({ item, threshold }) => ({
      name: bilingual(
        `${item.skuName.en} · ${item.locationCode}`,
        `${item.skuName.ar} · ${item.locationCode}`,
      ),
      value: formatQuantityG(item.quantityG),
      reorder: formatQuantityG(threshold),
    }));
}

export async function fetchAllPages<T>(
  load: (params: { limit: number; offset: number }) => Promise<T[]>,
  limit = 500,
): Promise<T[]> {
  const rows: T[] = [];
  for (let offset = 0; ; offset += limit) {
    const page = await load({ limit, offset });
    rows.push(...page);
    if (page.length < limit) return rows;
  }
}

export async function allowForbidden<T>(load: Promise<T>, fallback: T): Promise<T> {
  try {
    return await load;
  } catch (error) {
    if (isApiError(error) && error.status === 403) return fallback;
    throw error;
  }
}

export function stockToExpiry(
  items: CurrentStockItem[],
  today = new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Cairo" }).format(new Date()),
) {
  const dayMs = 86_400_000;

  return items
    .flatMap((item) => {
      if (!item.earliestExpiry) return [];
      const days = Math.round((Date.parse(`${item.earliestExpiry}T00:00:00Z`) - Date.parse(`${today}T00:00:00Z`)) / dayMs);
      return days <= 7 ? [{ item, days }] : [];
    })
    .sort((a, b) => a.days - b.days)
    .map(({ item, days }) => ({
      name: item.skuName,
      remaining: days < 0
        ? catalog("inventory.expired")
        : days === 0
          ? bilingual("Expires today", "تنتهي اليوم")
          : catalog("duration.days", { count: days }),
      tone: days <= 0 ? "danger" as const : "warning" as const,
      units: formatQuantityG(item.quantityG),
    }));
}

function locationLabel(
  locations: Map<string, LocationResponse>,
  id?: string | null,
  fallbackKey = "inventory.factory",
): Bilingual {
  if (!id) return catalog(fallbackKey);
  const row = locations.get(id);
  return row ? codePair(row) : catalog(fallbackKey);
}

function skuLabel(skus: Map<string, Sku>, skuId: string): Bilingual {
  const row = skus.get(skuId);
  return row ? codePair(row) : bilingual(shortId(skuId, "SKU"));
}

function quantitySummary<T>(
  rows: T[],
  skus: Map<string, Sku>,
  skuId: (row: T) => string,
  quantity: (row: T) => number,
) {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const unit = skus.get(skuId(row))?.unitOfMeasure ?? "g";
    totals.set(unit, (totals.get(unit) ?? 0) + quantity(row));
  }
  return [...totals].map(([unit, value]) => formatQuantityG(value, unit)).join(" + ") || "0";
}

function statusTone(status: string) {
  const normalized = status.toLowerCase();
  if (normalized.includes("reject") || normalized.includes("discrep")) return "danger" as const;
  if (normalized.includes("partial") || normalized.includes("pending") || normalized.includes("open")) return "warning" as const;
  return "info" as const;
}

function stockForSku(rows: CurrentStockResponse[], skuId: string) {
  return rows.filter((row) => row.skuId === skuId).reduce((sum, row) => ({
    quantity: sum.quantity + (row.quantity ?? row.quantityG),
    value: sum.value + row.stockValue,
  }), { quantity: 0, value: 0 });
}

export class ApiFactoryInventoryRepository implements FactoryInventoryRepository {
  async getWorkspaceOverview(): Promise<InventoryWorkspaceOverview> {
    const [stockRows, receiptRows, kitchenRows, branchRows, consumptionRows, adjustmentRows, deadLetters, dashboard, locations, skus] = await Promise.all([
      inventoryApi.currentStock(),
      // ponytail: not every role that loads this overview has permission for every
      // slice (e.g. kitchen managers can't see goods receipts/branch requests/adjustments) -
      // degrade those to empty instead of failing the whole workspace on one 403.
      fetchAllPages((params) => goodsReceiptsApi.list(params)).catch(() => []),
      allowForbidden(fetchAllPages((params) => kitchenRequestsApi.list(params)), []),
      allowForbidden(fetchAllPages((params) => branchRequestsApi.list(params)), []),
      fetchAllPages((params) => employeeConsumptionsApi.list(params)).catch(() => []),
      allowForbidden(fetchAllPages((params) => inventoryAdjustmentsApi.list(params)), []),
      deadLettersApi.list({ destination: "Financial", limit: 500 }).catch(() => []),
      factoryAdminApi.dashboard().catch(() => null),
      locationsApi.list({ isActive: true }),
      skusApi.list({ includeInactive: true }),
    ]);

    const skusById = new Map(skus.map((row) => [row.id, row]));
    const stocked = stockRows
      .filter((row) => row.locationCode === "FACTORY-MAIN" && isMainInventoryClassification(row.classification))
      .map((row) => ({ ...mapCurrentStock(row), lowStockThresholdG: skusById.get(row.skuId)?.lowStockThresholdG ?? null }));
    const factory = locations.find((row) => row.code === "FACTORY-MAIN");
    const currentStock = factory ? [...stocked, ...outOfStockRows(stocked, skus, factory)] : stocked;
    const locationsById = new Map(locations.map((row) => [row.id, row]));
    const lowStock = stockToLowStock(currentStock, skusById);
    const expiry = stockToExpiry(currentStock);
    const failedFinancialIds = new Set(deadLetters.map((row: { recordId: string }) => row.recordId));

    const wacSpikes = receiptRows
      .flatMap((receipt) =>
        receipt.lines.map((line) => {
          const stock = stockForSku(stockRows, line.skuId);
          const currentWac = stock.quantity > 0 ? stock.value / stock.quantity : 0;
          const delta = currentWac > 0 ? ((line.unitCost - currentWac) / currentWac) * 100 : 0;
          return {
            // Receipt lines carry only an English sku name; the SKU catalogue
            // already loaded above has both, so prefer it.
            name: skusById.has(line.skuId) ? namePair(skusById.get(line.skuId)) : bilingual(line.skuName),
            delta: `${delta >= 0 ? "+" : ""}${delta.toFixed(1)}%`,
            previousWac: formatMoney(currentWac),
            rawDelta: Math.abs(delta),
          };
        }),
      )
      .filter((row) => Number.isFinite(row.rawDelta) && row.rawDelta > 0)
      .sort((a, b) => b.rawDelta - a.rawDelta)
      .slice(0, 4)
      .map(({ rawDelta: _rawDelta, ...row }) => row);

    const deliveryExceptions = [
      ...kitchenRows.filter((row) => row.status.toUpperCase() === "DISCREPANCY_REVIEW"),
      ...branchRows.filter((row) => row.status.toUpperCase() === "DISCREPANCY_REVIEW"),
    ]
      .map((row) => ({
        ref: shortRef("branchLocationId" in row ? "BR" : "KR", row.id),
        party: "branchLocationId" in row ? locationLabel(locationsById, row.branchLocationId, "inventory.branch") : catalog("inventory.kitchen"),
        age: ageLabel(row.dispatchedAt ?? row.approvedAt ?? row.submittedAt),
        lines: String(row.lines.length),
        note: statusPair(row.status),
      }));

    const financeFailures = (deadLetters as Array<{ id: string; recordId: string; destination: string; finalError: string }>).slice(0, 5).map((row) => ({
      ref: shortRef("FIN", row.id),
      party: bilingual(row.destination),
      amount: "Pending",
      failureNote: bilingual(row.finalError),
    }));

    const clientReceiptRows = receiptRows.filter((row) => !row.invoiceNumber.startsWith("SEED-"));
    const goodsReceiving = {
      receiptLines: clientReceiptRows.slice(0, 5).map((row) => ({
        ref: row.invoiceNumber || shortRef("GR", row.purchaseInvoiceId),
        supplier: bilingual(row.supplierName),
        lines: row.lines.length,
        status: ["received", "void", "voided"].includes(row.status.toLowerCase())
          ? "complete" as const
          : row.status.toLowerCase().includes("partial") ? "partial" as const : "open" as const,
        age: ageLabel(row.receivedDateUtc),
      })),
      invoiceUploads: clientReceiptRows.slice(0, 5).map((row) => ({
        ref: row.invoiceNumber || shortRef("GR", row.purchaseInvoiceId),
        supplier: bilingual(row.supplierName),
        uploaded: Boolean(row.attachmentId),
      })),
      wacUpdates: wacSpikes.map((row) => ({
        sku: row.name,
        previousWac: row.previousWac,
        currentWac: row.delta,
        delta: row.delta,
      })),
      financePush: clientReceiptRows.slice(0, 4).map((row) => ({
        ref: row.invoiceNumber || shortRef("INV", row.purchaseInvoiceId),
        party: bilingual(row.supplierName),
        amount: formatMoney(row.totalAmount),
        status: failedFinancialIds.has(row.purchaseInvoiceId) ? "failed" as const : "pushed" as const,
      })),
    };

    const kitchenDispatch = {
      approved: kitchenRows.filter((row) => row.approvedAt && !row.dispatchedAt).slice(0, 5).map((row) => ({
        ref: shortRef("KR", row.id),
        station: firstLineLabel(skusById, row),
        lines: row.lines.length,
        age: ageLabel(row.approvedAt),
        aged: ageLabel(row.approvedAt).includes("d"),
      })),
      partial: kitchenRows.filter((row) => row.status.toLowerCase().includes("partial") || row.status.toLowerCase().includes("discrep")).slice(0, 5).map((row) => ({
        ref: shortRef("KR", row.id),
        station: firstLineLabel(skusById, row),
        issued: quantitySummary(row.lines, skusById, (line) => line.itemId, (line) => line.approvedQtyG ?? 0),
        total: quantitySummary(row.lines, skusById, (line) => line.itemId, (line) => line.requestedQtyG),
        missing: statusPair(row.status),
      })),
      pending: kitchenRows.filter((row) => ["APPROVED_FULL", "APPROVED_PARTIAL"].includes(row.status.toUpperCase()) && !row.dispatchedAt).map((row) => ({
        ref: shortRef("KR", row.id),
        station: firstLineLabel(skusById, row),
        lines: row.lines.length,
        approved: agePair(row.approvedAt),
      })),
      deliveryLedger: kitchenRows.filter((row) => row.dispatchedAt).slice(0, 3).map((row) => ({
        ref: shortRef("DL", row.id),
        station: firstLineLabel(skusById, row),
        balance: catalog(row.receivedAt ? "inventory.settled" : "inventory.open"),
        tone: row.receivedAt ? "success" as const : "warning" as const,
      })),
    };

    const branchDistribution = {
      gmApproved: branchRows.filter((row) => ["APPROVED_FULL", "APPROVED_PARTIAL"].includes(row.status.toUpperCase()) && !row.dispatchedAt).slice(0, 5).map((row) => ({
        ref: row.externalRequestNumber ?? shortRef("BR", row.id),
        branch: locationLabel(locationsById, row.branchLocationId, "inventory.branch"),
        lines: row.lines.length,
        approved: agePair(row.approvedAt),
      })),
      dispatchQty: branchRows.filter((row) => row.dispatchedAt).slice(0, 3).map((row) => {
        return {
          ref: row.externalRequestNumber ?? shortRef("BR", row.id),
          branch: locationLabel(locationsById, row.branchLocationId, "inventory.branch"),
          approved: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => line.approvedQtyG ?? 0),
          dispatched: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => line.dispatchedQtyG ?? line.approvedQtyG ?? 0),
          variance: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => (line.dispatchedQtyG ?? line.approvedQtyG ?? 0) - (line.approvedQtyG ?? 0)),
          tone: row.lines.every((line) => (line.dispatchedQtyG ?? line.approvedQtyG ?? 0) === (line.approvedQtyG ?? 0)) ? "success" as const : "warning" as const,
        };
      }),
      confirmation: branchRows.filter((row) => row.dispatchedAt).slice(0, 4).map((row) => ({
        ref: row.externalRequestNumber ?? shortRef("BR", row.id),
        branch: locationLabel(locationsById, row.branchLocationId, "inventory.branch"),
        confirmed: Boolean(row.receivedAt),
        note: row.receivedAt ? catalog("inventory.confirmed") : statusPair(row.status),
      })),
    };

    const employeeLines = consumptionRows.flatMap((row) => row.lines.map((line) => ({ row, line })));
    const approvedConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("approved"));
    const pendingConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("pending"));
    const rejectedConsumption = employeeLines.filter(({ row }) => row.status.toLowerCase().includes("reject"));
    const employeeConsumption = {
      todays: employeeLines.slice(0, 5).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: skuLabel(skusById, line.skuId),
        grams: formatQuantityG(line.quantityG, skusById.get(line.skuId)?.unitOfMeasure),
        status: row.status.toLowerCase().includes("approved") ? "approved" as const : row.status.toLowerCase().includes("reject") ? "rejected" as const : "pending" as const,
      })),
      pendingGm: pendingConsumption.slice(0, 6).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: skuLabel(skusById, line.skuId),
        grams: formatQuantityG(line.quantityG, skusById.get(line.skuId)?.unitOfMeasure),
        submitted: ageLabel(row.consumptionDate),
      })),
      approvedToday: approvedConsumption.slice(0, 5).map(({ row, line }) => ({
        employee: bilingual(row.consumptionNumber),
        sku: skuLabel(skusById, line.skuId),
        grams: formatQuantityG(line.quantityG, skusById.get(line.skuId)?.unitOfMeasure),
      })),
      totals: [
        { label: catalog("inventory.total"), value: quantitySummary(employeeLines, skusById, ({ line }) => line.skuId, ({ line }) => line.quantityG), tone: "default" as const },
        { label: catalog("inventory.approved"), value: quantitySummary(approvedConsumption, skusById, ({ line }) => line.skuId, ({ line }) => line.quantityG), tone: "success" as const },
        { label: catalog("inventory.pending"), value: quantitySummary(pendingConsumption, skusById, ({ line }) => line.skuId, ({ line }) => line.quantityG), tone: "warning" as const },
        { label: catalog("inventory.rejected"), value: quantitySummary(rejectedConsumption, skusById, ({ line }) => line.skuId, ({ line }) => line.quantityG), tone: "danger" as const },
      ],
    };

    const inventoryAdjustments = {
      pending: adjustmentRows.filter((row) => row.status.toUpperCase() === "SUBMITTED").map((row) => ({
        ref: row.adjustmentNumber,
        type: reasonPair(row.reasonCode),
        description: notePair(row.notes, row.status),
        qty: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => Math.abs(line.quantityG)),
        tone: statusTone(row.status),
      })),
      approvedWeek: adjustmentRows.filter((row) => row.status.toLowerCase().includes("approved")).slice(0, 3).map((row) => ({
        ref: row.adjustmentNumber,
        type: reasonPair(row.reasonCode),
        description: notePair(row.notes, "APPROVED"),
        qty: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => Math.abs(line.quantityG)),
        approvedBy: "GM",
      })),
      rejectedWeek: adjustmentRows.filter((row) => row.status.toLowerCase().includes("reject")).slice(0, 3).map((row) => ({
        ref: row.adjustmentNumber,
        type: reasonPair(row.reasonCode),
        description: notePair(row.notes, "REJECTED"),
        qty: quantitySummary(row.lines, skusById, (line) => line.skuId, (line) => Math.abs(line.quantityG)),
        reason: notePair(row.notes, row.status),
      })),
    };

    const documents = {
      purchaseInvoices: goodsReceiving.financePush,
      transferVouchers: [
        ...branchRows.filter((row) => row.dispatchVoucherId).slice(0, 2).map((row) => ({
          ref: shortRef("TV", row.dispatchVoucherId as string),
          branch: locationLabel(locationsById, row.branchLocationId, "inventory.branch"),
          lines: row.lines.length,
          status: row.receivedAt ? "issued" as const : "pending" as const,
        })),
        ...kitchenRows.filter((row) => row.dispatchVoucherId).slice(0, 2).map((row) => ({
          ref: shortRef("TV", row.dispatchVoucherId as string),
          branch: catalog("inventory.kitchen"),
          lines: row.lines.length,
          status: row.receivedAt ? "issued" as const : "pending" as const,
        })),
      ].slice(0, 4),
      stockMovements: [
        { label: catalog("inventory.receipts"), value: String(receiptRows.length), tone: "success" as const },
        { label: catalog("inventory.kitchenDispatches"), value: String(kitchenRows.filter((row) => row.dispatchedAt).length), tone: "info" as const },
        { label: catalog("inventory.branchDispatches"), value: String(branchRows.filter((row) => row.dispatchedAt).length), tone: "info" as const },
        { label: catalog("inventory.adjustments"), value: String(adjustmentRows.length), tone: "warning" as const },
        { label: catalog("inventory.failedFinancePushes"), value: String(financeFailures.length), tone: "danger" as const },
      ],
      deliveryLedgers: [
        ...branchRows.filter((row) => row.dispatchedAt).slice(0, 2).map((row) => ({
          ref: shortRef("DL", row.id),
          party: locationLabel(locationsById, row.branchLocationId, "inventory.branch"),
          open: !row.receivedAt,
          entries: row.lines.length,
        })),
        ...kitchenRows.filter((row) => row.dispatchedAt).slice(0, 2).map((row) => ({
          ref: shortRef("DL", row.id),
          party: catalog("inventory.kitchen"),
          open: !row.receivedAt,
          entries: row.lines.length,
        })),
      ].slice(0, 4),
      financialPushLog: [
        { label: catalog("inventory.failed"), value: String(financeFailures.length), tone: financeFailures.length ? "danger" as const : "default" as const },
        { label: catalog("inventory.pendingOutbound"), value: String(dashboard?.pendingFinancialOutboundCount ?? 0), tone: dashboard?.pendingFinancialOutboundCount ? "warning" as const : "default" as const },
        { label: catalog("inventory.approvedRequestsShort"), value: String(dashboard?.pendingApprovalCount ?? 0), tone: "default" as const },
      ],
    };

    const overview: InventoryWorkspaceOverview = {
      urgentCount: lowStock.length + expiry.length + deliveryExceptions.length,
      pendingCount: inventoryAdjustments.pending.length,
      goodsReceiving,
      kitchenDispatch,
      branchDistribution,
      employeeConsumption,
      inventoryAdjustments,
      currentStock,
      alerts: {
        lowStock,
        expiry,
        wacSpikes,
        deliveryExceptions,
        financeFailures,
      },
      documents,
    };

    return overview;
  }
}
