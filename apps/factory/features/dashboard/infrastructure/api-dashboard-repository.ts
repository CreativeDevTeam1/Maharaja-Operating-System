import { Boxes, FileWarning, PackageOpen, Truck } from "lucide-react";
import type { AdminDashboardResponse, ApprovalQueueItem } from "@maharaja/api/factory";
import { factoryAdminApi } from "@/lib/api";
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

export function createEmptyDashboardOverview(): FactoryDashboardOverview {
  return {
    metrics: toMetrics(emptyDashboardResponse),
    queue: [],
    health: toHealthSignals(emptyDashboardResponse),
  };
}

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

function toMetrics(data: AdminDashboardResponse): DashboardMetric[] {
  return [
    {
      id: "stock-value",
      label: "Stock Value",
      value: formatCurrency(data.inventoryValue),
      description: `${data.activeSkuCount} active SKUs`,
      tone: "default",
      icon: Boxes,
    },
    {
      id: "pending-approvals",
      label: "Pending Approvals",
      value: String(data.pendingApprovalCount),
      description: data.approvalBreakdown.map((b) => `${b.count} ${humanizeCode(b.requestType)}`).join(", ") || "No pending approvals",
      tone: data.pendingApprovalCount > 0 ? "warning" : "default",
      icon: Truck,
      delta: data.pendingApprovalCount > 0 ? { value: String(data.pendingApprovalCount), up: true } : undefined,
    },
    {
      id: "expiring-batches",
      label: "Expiring Batches",
      value: String(data.expiringBatchCount),
      description: data.lowStockSkuCount > 0 ? `${data.lowStockSkuCount} low-stock SKUs` : "No low-stock alerts",
      tone: data.expiringBatchCount > 0 ? "warning" : "default",
      icon: PackageOpen,
    },
    {
      id: "exceptions",
      label: "Open Exceptions",
      value: String(data.discrepancyCount + data.pendingFinancialOutboundCount),
      description: `${data.discrepancyCount} discrepancies · ${data.pendingFinancialOutboundCount} finance pending`,
      tone: data.discrepancyCount > 0 ? "danger" : "default",
      icon: FileWarning,
      delta: data.discrepancyCount > 0 ? { value: String(data.discrepancyCount), up: true } : undefined,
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

export class ApiFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview(): Promise<FactoryDashboardOverview> {
    const [data, queueData] = await Promise.all([
      factoryAdminApi.dashboard().catch(() => emptyDashboardResponse),
      factoryAdminApi.approvalQueue({ limit: 10 }).catch(() => ({ totalCount: 0, items: [] })),
    ]);

    return {
      metrics: toMetrics(data),
      queue: queueData.items.map(toWorkQueueItem),
      health: toHealthSignals(data),
    };
  }
}
