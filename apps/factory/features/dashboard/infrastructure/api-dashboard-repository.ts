import { Boxes, CalendarClock, FileWarning, PackageOpen, Timer, Truck } from "lucide-react";
import type {
  AdminDashboardResponse,
  ApprovalQueueItem,
  AttendanceRecordResponse,
  ProductionBatchResponse,
} from "@maharaja/api/factory";
import {
  attendanceApi,
  deadLettersApi,
  factoryAdminApi,
  productionBatchesApi,
} from "@/lib/api";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type { DashboardMetric, FactoryDashboardOverview, FactoryHealthSignal, WorkQueueItem } from "../domain/types";

const emptyDashboardResponse: AdminDashboardResponse = {
  inventoryValue: 0,
  currentStockG: 0,
  activeSkuCount: 0,
  pendingApprovalCount: 0,
  approvalBreakdown: [],
  expiringBatchCount: 0,
  lowStockSkuCount: 0,
  discrepancyCount: 0,
  pendingFinancialOutboundCount: 0,
};

function formatCurrency(value: number): string {
  if (value >= 1_000_000) return `EGP ${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `EGP ${(value / 1_000).toFixed(1)}K`;
  return `EGP ${value.toLocaleString()}`;
}

function hoursSince(isoDate: string): number {
  const then = new Date(isoDate).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
}

function formatAge(isoDate: string): string {
  const h = hoursSince(isoDate);
  if (h < 1) return "<1h";
  if (h < 24) return `${h}h`;
  return `${Math.floor(h / 24)}d`;
}

function humanizeCode(value: string): string {
  return value
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .replaceAll("_", " ")
    .toLowerCase()
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function humanizeSummary(value: string): string {
  return value.replace(/\b[A-Z]+(?:_[A-Z]+)+\b/g, (code) => humanizeCode(code));
}

function requestTypeToRoute(type: string): string {
  if (type === "KitchenRequest") return "/dashboard/inventory/kitchen-dispatch-queue";
  if (type === "BranchRequest") return "/dashboard/inventory/branch-direct-distribution-queue";
  if (type === "InventoryAdjustment") return "/dashboard/inventory/inventory-adjustment";
  if (type === "EmployeeConsumption") return "/dashboard/inventory/employee-consumption-record";
  return "/dashboard/general-manager/approvals";
}

function toWorkQueueItem(item: ApprovalQueueItem): WorkQueueItem {
  const h = hoursSince(item.submittedAt);
  return {
    id: item.requestId,
    reference: item.requestId.slice(0, 12),
    title: humanizeSummary(item.summary),
    source: humanizeCode(item.requestType),
    age: formatAge(item.submittedAt),
    priority: h > 48 ? "high" : h > 24 ? "medium" : "low",
    status: "pending",
    href: requestTypeToRoute(item.requestType),
  };
}

function countPartialFulfillments(queueItems: ApprovalQueueItem[]) {
  return queueItems.filter((item) => /partial/i.test(item.summary)).length;
}

function countSlaBreaches(queueItems: ApprovalQueueItem[]) {
  return queueItems.filter((item) => hoursSince(item.submittedAt) >= 4).length;
}

function toMetrics(
  data: AdminDashboardResponse,
  queueItems: ApprovalQueueItem[],
  activeBatches: ProductionBatchResponse[],
  attendanceRows: AttendanceRecordResponse[],
  financialDeadLetters: Array<{ id: string; recordId: string; destination: string; finalError: string }>,
): DashboardMetric[] {
  const uniqueShifts = new Set(attendanceRows.map((row) => row.shiftId));
  const partialFulfillments = countPartialFulfillments(queueItems);
  const slaBreaches = countSlaBreaches(queueItems);

  return [
    {
      id: "inventory-value",
      label: "Inventory value",
      value: formatCurrency(data.inventoryValue),
      description: `${data.activeSkuCount} active SKUs`,
      tone: "default",
      icon: Boxes,
    },
    {
      id: "pending-approvals",
      label: "Pending approvals",
      value: String(data.pendingApprovalCount),
      description: `${queueItems.length} queue items`,
      tone: data.pendingApprovalCount > 0 ? "warning" : "default",
      icon: Truck,
      delta: data.pendingApprovalCount > 0 ? { value: String(data.pendingApprovalCount), up: true } : undefined,
    },
    {
      id: "active-batches",
      label: "Active batches",
      value: String(activeBatches.length),
      description: `${activeBatches.length} production batches in progress`,
      tone: activeBatches.length > 0 ? "warning" : "default",
      icon: PackageOpen,
    },
    {
      id: "attendance-per-shift",
      label: "Attendance per shift",
      value: String(attendanceRows.length),
      description: `${attendanceRows.length} records across ${uniqueShifts.size} shifts today`,
      tone: attendanceRows.length > 0 ? "default" : "warning",
      icon: CalendarClock,
    },
    {
      id: "discrepancies",
      label: "Discrepancies",
      value: String(data.discrepancyCount),
      description: `${data.discrepancyCount} open exceptions`,
      tone: data.discrepancyCount > 0 ? "danger" : "default",
      icon: FileWarning,
    },
    {
      id: "sla-breaches",
      label: "SLA breaches",
      value: String(slaBreaches),
      description: `${slaBreaches} items over 4h`,
      tone: slaBreaches > 0 ? "danger" : "default",
      icon: Timer,
    },
    {
      id: "partial-fulfillments",
      label: "Partial fulfillments",
      value: String(partialFulfillments),
      description: `${partialFulfillments} partially fulfilled requests`,
      tone: partialFulfillments > 0 ? "warning" : "default",
      icon: Truck,
    },
    {
      id: "expiry-alerts",
      label: "Expiry alerts",
      value: String(data.expiringBatchCount),
      description: `${data.expiringBatchCount} near-expiry batches`,
      tone: data.expiringBatchCount > 0 ? "warning" : "default",
      icon: PackageOpen,
    },
    {
      id: "ap-balances",
      label: "AP balances",
      value: String(data.pendingFinancialOutboundCount),
      description: `${data.pendingFinancialOutboundCount} pending outbounds`,
      tone: data.pendingFinancialOutboundCount > 0 ? "warning" : "default",
      icon: Boxes,
    },
    {
      id: "financial-push-log",
      label: "Financial push log",
      value: String(financialDeadLetters.length),
      description: `${financialDeadLetters.length} dead letters`,
      tone: financialDeadLetters.length > 0 ? "danger" : "default",
      icon: FileWarning,
    },
  ];
}

function toHealthSignals(data: AdminDashboardResponse): FactoryHealthSignal[] {
  return [
    {
      id: "inventory-api",
      label: "Inventory",
      value: data.lowStockSkuCount > 0 ? `${data.lowStockSkuCount} low-stock SKUs` : "All levels healthy",
      state: data.lowStockSkuCount > 5 ? "critical" : data.lowStockSkuCount > 0 ? "warning" : "healthy",
    },
    {
      id: "finance-sync",
      label: "Finance export",
      value: data.pendingFinancialOutboundCount > 0 ? `${data.pendingFinancialOutboundCount} pending` : "Up to date",
      state: data.pendingFinancialOutboundCount > 0 ? "warning" : "healthy",
    },
    {
      id: "expiry-monitor",
      label: "Expiry monitor",
      value: data.expiringBatchCount > 0 ? `${data.expiringBatchCount} near-expiry batches` : "No expiry alerts",
      state: data.expiringBatchCount > 3 ? "critical" : data.expiringBatchCount > 0 ? "warning" : "healthy",
    },
  ];
}

export function createEmptyDashboardOverview(): FactoryDashboardOverview {
  return {
    metrics: toMetrics(emptyDashboardResponse, [], [], [], []),
    queue: [],
    health: toHealthSignals(emptyDashboardResponse),
  };
}

export class ApiFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview(): Promise<FactoryDashboardOverview> {
    const [data, queueData, activeBatches, attendanceRows, financialDeadLetters] = await Promise.all([
      factoryAdminApi.dashboard().catch(() => emptyDashboardResponse),
      factoryAdminApi.approvalQueue({ limit: 100 }).catch(() => ({ totalCount: 0, items: [] as ApprovalQueueItem[] })),
      productionBatchesApi.list({ status: "IN_PROGRESS", limit: 100 }).catch(() => [] as ProductionBatchResponse[]),
      attendanceApi.list({ workDate: new Date().toISOString().slice(0, 10) }).catch(() => [] as AttendanceRecordResponse[]),
      deadLettersApi.list({ destination: "Financial", limit: 100 }).catch(() => [] as Array<{ id: string; recordId: string; destination: string; finalError: string }>),
    ]);

    return {
      metrics: toMetrics(data, queueData.items, activeBatches, attendanceRows, financialDeadLetters),
      queue: queueData.items.map(toWorkQueueItem),
      health: toHealthSignals(data),
    };
  }
}
