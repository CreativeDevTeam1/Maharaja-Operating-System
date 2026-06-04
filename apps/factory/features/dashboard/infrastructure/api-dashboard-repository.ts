import { AlertTriangle, Boxes, ClipboardCheck, FileWarning } from "lucide-react";
import type { AdminDashboardResponse, ApprovalQueueItem } from "@maharaja/api/factory";
import { formatMoney, formatNumber } from "../../../lib/formatting";
import { factoryRoutes } from "../../../config/routes";
import { factoryAdminApi } from "../../../lib/api";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type {
  DashboardMetric,
  FactoryDashboardOverview,
  FactoryHealthSignal,
  WorkQueueItem,
} from "../domain/types";

/** Relative "Xm / Xh / Xd ago" from an ISO timestamp. */
function relativeAge(iso: string | undefined): string {
  if (!iso) return "—";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "—";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h ${minutes % 60}m`;
  return `${Math.floor(hours / 24)}d`;
}

function queuePriority(ageIso: string | undefined): WorkQueueItem["priority"] {
  if (!ageIso) return "low";
  const hours = (Date.now() - new Date(ageIso).getTime()) / 3_600_000;
  if (hours >= 24) return "high";
  if (hours >= 4) return "medium";
  return "low";
}

function queueStatus(status: string): WorkQueueItem["status"] {
  const value = status.toUpperCase();
  if (value.includes("APPROVED")) return "approved";
  if (value.includes("DISCREPANCY") || value.includes("REJECT") || value.includes("EXCEPTION")) return "exception";
  return "pending";
}

function toWorkQueueItem(item: ApprovalQueueItem): WorkQueueItem {
  return {
    id: item.requestId,
    reference: `${item.requestType} · ${item.requestId.slice(0, 8)}`,
    title: item.summary || item.requestType,
    source: item.status,
    age: relativeAge(item.submittedAt),
    priority: queuePriority(item.submittedAt),
    status: queueStatus(item.status),
    href: factoryRoutes.gmApprovals,
  };
}

function buildMetrics(d: AdminDashboardResponse): DashboardMetric[] {
  const exceptions = d.discrepancyCount + d.pendingFinancialOutboundCount + d.expiringBatchCount;
  return [
    {
      id: "stock-value",
      label: "Stock Value",
      value: formatMoney(d.inventoryValue),
      description: `${formatNumber(d.activeSkuCount)} active SKUs in stock`,
      tone: "default",
      icon: Boxes,
    },
    {
      id: "pending-approvals",
      label: "Pending Approvals",
      value: formatNumber(d.pendingApprovalCount),
      description: "Awaiting GM decision",
      tone: d.pendingApprovalCount > 0 ? "warning" : "default",
      icon: ClipboardCheck,
    },
    {
      id: "low-stock",
      label: "Low Stock SKUs",
      value: formatNumber(d.lowStockSkuCount),
      description: `${formatNumber(d.expiringBatchCount)} batches expiring soon`,
      tone: d.lowStockSkuCount > 0 ? "warning" : "default",
      icon: FileWarning,
    },
    {
      id: "exceptions",
      label: "Open Exceptions",
      value: formatNumber(exceptions),
      description: "Discrepancies, expiry, and finance export issues",
      tone: exceptions > 0 ? "danger" : "default",
      icon: AlertTriangle,
    },
  ];
}

function buildHealth(d: AdminDashboardResponse): FactoryHealthSignal[] {
  return [
    {
      id: "finance-sync",
      label: "Finance export",
      value: d.pendingFinancialOutboundCount > 0 ? `${formatNumber(d.pendingFinancialOutboundCount)} pending` : "Up to date",
      state: d.pendingFinancialOutboundCount > 0 ? "warning" : "healthy",
    },
    {
      id: "expiry-monitor",
      label: "Expiry monitor",
      value: `${formatNumber(d.expiringBatchCount)} batches expiring`,
      state: d.expiringBatchCount > 0 ? "critical" : "healthy",
    },
    {
      id: "discrepancies",
      label: "Discrepancies",
      value: `${formatNumber(d.discrepancyCount)} open`,
      state: d.discrepancyCount > 0 ? "warning" : "healthy",
    },
  ];
}

export class ApiFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview(): Promise<FactoryDashboardOverview> {
    const [dashboard, queue] = await Promise.all([
      factoryAdminApi.dashboard(),
      factoryAdminApi.approvalQueue({ limit: 8 }).catch(() => ({ totalCount: 0, items: [] })),
    ]);

    return {
      metrics: buildMetrics(dashboard),
      queue: queue.items.map(toWorkQueueItem),
      health: buildHealth(dashboard),
    };
  }
}
