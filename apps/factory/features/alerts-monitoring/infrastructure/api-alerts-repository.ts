import type { CurrentStockResponse, DeadLetterSummary } from "@maharaja/api/factory";
import { deadLettersApi, inventoryApi } from "../../../lib/api";
import { formatGrams } from "../../../lib/formatting";
import type { AlertsRepository } from "../application/alerts-service";
import type { AlertRow } from "../domain/types";

const STORAGE_KEY = "maharaja_selected_alert";

/**
 * No single backend "alerts" endpoint exists yet, so the live feed is derived
 * from the real data sources that DO exist:
 *   - LOW_STOCK            ← /inventory/current-stock (lowest on-hand SKUs)
 *   - FINANCE_PUSH_FAILURE ← /admin/dead-letters (failed outbound integrations)
 *
 * Near-expiry / WAC-spike / delivery alerts need batch + delivery detail the API
 * does not expose yet; they will be added here as those endpoints land.
 */
const LOW_STOCK_THRESHOLD_G = 5000;
const LOW_STOCK_MAX_ROWS = 12;

function timestampLabel(iso: string | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function lowStockAlerts(rows: CurrentStockResponse[]): AlertRow[] {
  return rows
    .filter((row) => row.quantityG <= LOW_STOCK_THRESHOLD_G)
    .sort((a, b) => a.quantityG - b.quantityG)
    .slice(0, LOW_STOCK_MAX_ROWS)
    .map((row) => {
      const critical = row.quantityG <= LOW_STOCK_THRESHOLD_G / 2;
      const skuLabel = `${row.skuNameEn} · ${row.skuCode}`;
      return {
        alertId: `LOW-${row.skuId.slice(0, 8)}-${row.locationCode}`,
        category: "LOW_STOCK",
        priority: critical ? "Critical" : "High",
        status: "active",
        sku: skuLabel,
        skuAr: `${row.skuNameAr || row.skuNameEn} · ${row.skuCode}`,
        location: row.locationCode,
        message: `Stock at ${formatGrams(row.quantityG)} — at or below the ${formatGrams(LOW_STOCK_THRESHOLD_G)} reorder threshold.`,
        createdAt: timestampLabel(new Date().toISOString()),
        linkedRecord: row.skuCode,
        linkedHref: "/dashboard/skus",
        linkedModule: "SKUs",
        triggerReason: `Available stock for ${skuLabel} at ${row.locationCode} crossed the ${formatGrams(LOW_STOCK_THRESHOLD_G)} reorder point.`,
        businessImpact: "Production/prep using this SKU is at risk until it is replenished.",
        currentValueLabel: "Current stock",
        currentValue: formatGrams(row.quantityG),
        thresholdLabel: "Reorder threshold",
        threshold: formatGrams(LOW_STOCK_THRESHOLD_G),
        affectedEntity: `SKU: ${skuLabel} @ ${row.locationCode}`,
      };
    });
}

function financeFailureAlerts(rows: DeadLetterSummary[]): AlertRow[] {
  return rows.map((row) => ({
    alertId: `DLQ-${row.id.slice(0, 8)}`,
    category: "FINANCE_PUSH_FAILURE",
    priority: row.attemptCount >= 3 ? "Critical" : "High",
    status: row.manuallyRetriedAt ? "resolved" : "active",
    sku: `${row.recordType} ${row.recordId.slice(0, 8)}`,
    location: row.destination,
    message: `Outbound ${row.recordType} failed ${row.attemptCount} time(s) to ${row.destination}.`,
    createdAt: timestampLabel(row.deadLetteredAt),
    linkedRecord: row.recordId,
    linkedHref: "/dashboard/admin/dead-letters",
    linkedModule: "Dead-Letter Queue",
    triggerReason: row.finalError || "Outbound integration message failed and was dead-lettered.",
    businessImpact: "Downstream system (e.g. Finance) is missing this record until the push succeeds.",
    currentValueLabel: "Failures",
    currentValue: String(row.attemptCount),
    thresholdLabel: "Destination",
    threshold: row.destination,
    affectedEntity: `${row.recordType} · ${row.recordId}`,
    failedRecord: row.recordId,
    failedRecordType: row.recordType,
    errorMessage: row.finalError,
    retryCount: row.attemptCount,
  }));
}

export class ApiAlertsRepository implements AlertsRepository {
  async listAlerts(): Promise<AlertRow[]> {
    const [stock, deadLetters] = await Promise.all([
      inventoryApi.currentStock().catch(() => [] as CurrentStockResponse[]),
      deadLettersApi.list({ limit: 50 }).catch(() => [] as DeadLetterSummary[]),
    ]);

    return [...financeFailureAlerts(deadLetters), ...lowStockAlerts(stock)];
  }

  storeSelected(alert: AlertRow): void {
    if (typeof window === "undefined") return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify(alert));
    } catch {
      // sessionStorage unavailable
    }
  }

  loadSelected(): AlertRow | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as AlertRow;
    } catch {
      return null;
    }
  }
}
