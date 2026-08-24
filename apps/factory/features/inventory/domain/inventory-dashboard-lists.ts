import type { Tone } from "../../../lib/tones";
import { pickLanguage, type InventoryWorkspaceOverview, type LanguageCode } from "./types";

export type InventoryDashboardKpiId = "urgent" | "pending" | "dispatch" | "stockValue";

export type InventoryQueueRow = {
  id: string;
  sourceKey: string;
  title: string;
  detail: string;
  age: string;
  tone: Tone;
  statusKey: string;
  href: string;
};

const dashboardHref = {
  newGoodsReceipt: "/dashboard/inventory/new-goods-receipt",
  dispatchQueue: "/dashboard/inventory/kitchen-dispatch-queue",
  branchQueue: "/dashboard/inventory/branch-direct-distribution-queue",
  adjustment: "/dashboard/inventory/inventory-adjustment",
  alerts: "/dashboard/inventory/alerts-monitoring",
  finance: "/dashboard/inventory/documents-finance-status",
};

export function buildQueue(data: InventoryWorkspaceOverview, language: LanguageCode): InventoryQueueRow[] {
  return [
    ...data.goodsReceiving.receiptLines.map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.receiving",
      title: pickLanguage(row.supplier, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: row.age,
      tone: row.status === "complete" ? "success" : "warning",
      statusKey: row.status === "complete" ? "inventory.complete" : row.status === "partial" ? "inventory.partial" : "inventory.open",
      href: dashboardHref.newGoodsReceipt,
    })),
    ...data.kitchenDispatch.pending.map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.kitchenDispatch",
      title: pickLanguage(row.station, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: pickLanguage(row.approved, language),
      tone: "info",
      statusKey: "inventory.pendingPhysicalDispatch",
      href: dashboardHref.dispatchQueue,
    })),
    ...data.branchDistribution.gmApproved.map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.branchDistribution",
      title: pickLanguage(row.branch, language),
      detail: language === "ar" ? `${row.lines} بند` : `${row.lines} ${row.lines === 1 ? "line" : "lines"}`,
      age: pickLanguage(row.approved, language),
      tone: "primary",
      statusKey: "inventory.gmApprovedLines",
      href: dashboardHref.branchQueue,
    })),
    ...data.inventoryAdjustments.pending.map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.adjustments",
      title: pickLanguage(row.type, language),
      detail: row.qty,
      age: "-",
      tone: row.tone,
      statusKey: "inventory.pendingGmApproval",
      href: dashboardHref.adjustment,
    })),
    ...data.alerts.financeFailures.map((row): InventoryQueueRow => ({
      id: row.ref,
      sourceKey: "inventoryDashboard.source.financeExport",
      title: pickLanguage(row.party, language),
      detail: pickLanguage(row.failureNote, language),
      age: "-",
      tone: "danger",
      statusKey: "inventory.failed",
      href: dashboardHref.finance,
    })),
  ];
}

export function buildKpiLists(data: InventoryWorkspaceOverview, language: LanguageCode): Record<InventoryDashboardKpiId, InventoryQueueRow[]> {
  const queue = buildQueue(data, language);

  return {
    urgent: [
      ...data.alerts.lowStock.map((item, index) => ({
        id: `LOW-${index + 1}`,
        sourceKey: "inventoryDashboard.stockRiskSignals",
        title: pickLanguage(item.name, language),
        detail: language === "ar" ? `الحالي ${item.value} · إعادة الطلب ${item.reorder}` : `Current ${item.value} · reorder ${item.reorder}`,
        age: "-",
        tone: "warning" as const,
        statusKey: "inventory.lowStock",
        href: dashboardHref.alerts,
      })),
      ...data.alerts.deliveryExceptions.map((item) => ({
        id: item.ref,
        sourceKey: "inventoryDashboard.stockRiskSignals",
        title: pickLanguage(item.party, language),
        detail: pickLanguage(item.note, language),
        age: item.age,
        tone: "danger" as const,
        statusKey: "inventory.missing",
        href: dashboardHref.alerts,
      })),
      ...data.alerts.expiry.map((item, index) => ({
        id: `EXP-${index + 1}`,
        sourceKey: "inventoryDashboard.stockRiskSignals",
        title: pickLanguage(item.name, language),
        detail: `${pickLanguage(item.remaining, language)} · ${item.units}`,
        age: "-",
        tone: item.tone,
        statusKey: "inventory.expiryAlerts",
        href: dashboardHref.alerts,
      })),
    ],
    pending: queue.filter((row) => row.sourceKey === "inventoryDashboard.source.adjustments"),
    dispatch: queue.filter((row) =>
      row.sourceKey === "inventoryDashboard.source.kitchenDispatch" || row.sourceKey === "inventoryDashboard.source.branchDistribution"),
    stockValue: [],
  };
}
