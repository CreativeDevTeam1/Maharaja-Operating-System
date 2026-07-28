import { AlertTriangle, Boxes, CalendarClock, FileWarning, PackageOpen, Timer, Truck } from "lucide-react";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type { FactoryDashboardOverview } from "../domain/types";

const overview: FactoryDashboardOverview = {
  metrics: [
    {
      id: "inventory-value",
      labelKey: "dashboardKpi.inventoryValue",
      value: "1.84M",
      descriptionKey: "dashboardKpi.inventoryValueDesc",
      descriptionParams: { count: 2418 },
      tone: "default",
      icon: Boxes,
      trend: { value: "2.3%", direction: "up", sentiment: "success", label: "vs last month", accessibleLabel: "Up 2.3 percent" },
    },
    {
      id: "pending-approvals",
      labelKey: "dashboardKpi.pendingApprovals",
      value: "23",
      descriptionKey: "dashboardKpi.pendingApprovalsDesc",
      descriptionParams: { count: 23 },
      tone: "warning",
      icon: Truck,
      trend: { value: "6", direction: "up", sentiment: "warning", label: "this week", accessibleLabel: "Up 6 this week" },
    },
    {
      id: "active-batches",
      labelKey: "dashboardKpi.activeBatches",
      value: "11",
      descriptionKey: "dashboardKpi.activeBatchesDesc",
      descriptionParams: { count: 11 },
      tone: "default",
      icon: PackageOpen,
    },
    {
      id: "attendance-per-shift",
      labelKey: "dashboardKpi.attendance",
      value: "41",
      descriptionKey: "dashboardKpi.attendanceDesc",
      descriptionParams: { records: 41, shifts: 3 },
      tone: "default",
      icon: CalendarClock,
    },
    {
      id: "discrepancies",
      labelKey: "dashboardKpi.discrepancies",
      value: "12",
      descriptionKey: "dashboardKpi.discrepanciesDesc",
      descriptionParams: { count: 12 },
      tone: "danger",
      icon: FileWarning,
      trend: { value: "4", direction: "up", sentiment: "danger", label: "this week", accessibleLabel: "Up 4 this week" },
    },
    {
      id: "sla-breaches",
      labelKey: "dashboardKpi.slaBreaches",
      value: "5",
      descriptionKey: "dashboardKpi.slaBreachesDesc",
      descriptionParams: { count: 5 },
      tone: "danger",
      icon: Timer,
    },
    {
      id: "partial-fulfillments",
      labelKey: "dashboardKpi.partialFulfillments",
      value: "7",
      descriptionKey: "dashboardKpi.partialFulfillmentsDesc",
      descriptionParams: { count: 7 },
      tone: "warning",
      icon: Truck,
    },
    {
      id: "expiry-alerts",
      labelKey: "dashboardKpi.expiryAlerts",
      value: "9",
      descriptionKey: "dashboardKpi.expiryAlertsDesc",
      descriptionParams: { count: 9 },
      tone: "warning",
      icon: PackageOpen,
    },
    {
      id: "ap-balances",
      labelKey: "dashboardKpi.apBalances",
      value: "3",
      descriptionKey: "dashboardKpi.apBalancesDesc",
      descriptionParams: { count: 3 },
      tone: "warning",
      icon: Boxes,
    },
    {
      id: "financial-push-log",
      labelKey: "dashboardKpi.financialPushLog",
      value: "1",
      descriptionKey: "dashboardKpi.financialPushLogDesc",
      descriptionParams: { count: 1 },
      tone: "danger",
      icon: FileWarning,
    },
  ],
  queue: [
    {
      id: "wq-1",
      reference: "KR-2034",
      title: "KR-2034",
      sourceKey: "requestType.kitchenRequest",
      ageMinutes: 18,
      priority: "high",
      status: "approved",
      href: "/dashboard/inventory/kitchen-dispatch-queue/record-dispatch",
    },
    {
      id: "wq-2",
      reference: "BR-1817",
      title: "BR-1817",
      sourceKey: "requestType.branchRequest",
      ageMinutes: 134,
      priority: "high",
      status: "approved",
      href: "/dashboard/inventory/branch-direct-distribution-queue/record-dispatch",
    },
    {
      id: "wq-3",
      reference: "EX-0442",
      title: "EX-0442",
      sourceKey: "requestType.goodsReceipt",
      ageMinutes: 3720,
      priority: "medium",
      status: "exception",
      href: "/dashboard/inventory/alerts-monitoring/alert-detail",
    },
  ],
};

export class MockFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview() {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return overview;
  }
}

export const dashboardRiskIcon = AlertTriangle;
