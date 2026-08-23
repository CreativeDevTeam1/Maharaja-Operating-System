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
import { emptyAdminAnalyticsResponse, parseSummary, requestTypeKey } from "@/lib";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type { DashboardMetric, FactoryDashboardOverview, WorkQueueItem } from "../domain/types";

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
  analytics: emptyAdminAnalyticsResponse,
};

function formatCompactNumber(value: number): string {
  if (value >= 1_000_000) return `${(value / 1_000_000).toFixed(2)}M`;
  if (value >= 1_000) return `${(value / 1_000).toFixed(1)}K`;
  return value.toLocaleString();
}

function hoursSince(isoDate: string): number {
  const then = new Date(isoDate).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 3_600_000));
}


function requestTypeToRoute(type: string): string {
  if (type === "KitchenRequest") return "/dashboard/inventory/kitchen-dispatch-queue";
  if (type === "BranchRequest") return "/dashboard/inventory/branch-direct-distribution-queue";
  if (type === "InventoryAdjustment") return "/dashboard/inventory/inventory-adjustment";
  if (type === "EmployeeConsumption") return "/dashboard/general-manager/employee-consumption/history";
  return "/dashboard#approval-workspace";
}

function toWorkQueueItem(item: ApprovalQueueItem): WorkQueueItem {
  const h = hoursSince(item.submittedAt);
  const { reference, reasonKey } = parseSummary(item.summary);
  return {
    id: item.requestId,
    reference,
    title: reference,
    reasonKey,
    sourceKey: requestTypeKey(item.requestType),
    ageMinutes: Math.max(0, Math.floor((Date.now() - new Date(item.submittedAt).getTime()) / 60_000)),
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
      labelKey: "dashboardKpi.inventoryValue",
      value: formatCompactNumber(data.inventoryValue),
      descriptionKey: "dashboardKpi.inventoryValueDesc",
      descriptionParams: { count: data.activeSkuCount },
      tone: "default",
      icon: Boxes,
    },
    {
      id: "pending-approvals",
      labelKey: "dashboardKpi.pendingApprovals",
      value: String(data.pendingApprovalCount),
      descriptionKey: "dashboardKpi.pendingApprovalsDesc",
      descriptionParams: { count: queueItems.length },
      tone: data.pendingApprovalCount > 0 ? "warning" : "default",
      icon: Truck,
    },
    {
      id: "active-batches",
      labelKey: "dashboardKpi.activeBatches",
      value: String(activeBatches.length),
      descriptionKey: "dashboardKpi.activeBatchesDesc",
      descriptionParams: { count: activeBatches.length },
      tone: activeBatches.length > 0 ? "warning" : "default",
      icon: PackageOpen,
    },
    {
      id: "attendance-per-shift",
      labelKey: "dashboardKpi.attendance",
      value: String(attendanceRows.length),
      descriptionKey: "dashboardKpi.attendanceDesc",
      descriptionParams: { records: attendanceRows.length, shifts: uniqueShifts.size },
      tone: attendanceRows.length > 0 ? "default" : "warning",
      icon: CalendarClock,
    },
    {
      id: "discrepancies",
      labelKey: "dashboardKpi.discrepancies",
      value: String(data.discrepancyCount),
      descriptionKey: "dashboardKpi.discrepanciesDesc",
      descriptionParams: { count: data.discrepancyCount },
      tone: data.discrepancyCount > 0 ? "danger" : "default",
      icon: FileWarning,
    },
    {
      id: "sla-breaches",
      labelKey: "dashboardKpi.slaBreaches",
      value: String(slaBreaches),
      descriptionKey: "dashboardKpi.slaBreachesDesc",
      descriptionParams: { count: slaBreaches },
      tone: slaBreaches > 0 ? "danger" : "default",
      icon: Timer,
    },
    {
      id: "partial-fulfillments",
      labelKey: "dashboardKpi.partialFulfillments",
      value: String(partialFulfillments),
      descriptionKey: "dashboardKpi.partialFulfillmentsDesc",
      descriptionParams: { count: partialFulfillments },
      tone: partialFulfillments > 0 ? "warning" : "default",
      icon: Truck,
    },
    {
      id: "expiry-alerts",
      labelKey: "dashboardKpi.expiryAlerts",
      value: String(data.expiringBatchCount),
      descriptionKey: "dashboardKpi.expiryAlertsDesc",
      descriptionParams: { count: data.expiringBatchCount },
      tone: data.expiringBatchCount > 0 ? "warning" : "default",
      icon: PackageOpen,
    },
    {
      id: "ap-balances",
      labelKey: "dashboardKpi.apBalances",
      value: String(data.pendingFinancialOutboundCount),
      descriptionKey: "dashboardKpi.apBalancesDesc",
      descriptionParams: { count: data.pendingFinancialOutboundCount },
      tone: data.pendingFinancialOutboundCount > 0 ? "warning" : "default",
      icon: Boxes,
    },
    {
      id: "financial-push-log",
      labelKey: "dashboardKpi.financialPushLog",
      value: String(financialDeadLetters.length),
      descriptionKey: "dashboardKpi.financialPushLogDesc",
      descriptionParams: { count: financialDeadLetters.length },
      tone: financialDeadLetters.length > 0 ? "danger" : "default",
      icon: FileWarning,
    },
  ];
}

export function createEmptyDashboardOverview(): FactoryDashboardOverview {
  return {
    metrics: toMetrics(emptyDashboardResponse, [], [], [], []),
    queue: [],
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
    };
  }
}
