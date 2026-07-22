import { AlertTriangle, Boxes, CalendarClock, FileWarning, PackageOpen, Timer, Truck } from "lucide-react";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type { FactoryDashboardOverview } from "../domain/types";

const overview: FactoryDashboardOverview = {
  metrics: [
    {
      id: "inventory-value",
      label: "Inventory value",
      value: "1.84M",
      description: "2,418 SKUs in stock",
      tone: "default",
      icon: Boxes,
      trend: { value: "2.3%", direction: "up", sentiment: "success", label: "vs last month", accessibleLabel: "Up 2.3 percent" },
    },
    {
      id: "pending-approvals",
      label: "Pending approvals",
      value: "23",
      description: "23 queue items",
      tone: "warning",
      icon: Truck,
      trend: { value: "6", direction: "up", sentiment: "warning", label: "this week", accessibleLabel: "Up 6 this week" },
    },
    {
      id: "active-batches",
      label: "Active batches",
      value: "11",
      description: "11 production batches in progress",
      tone: "default",
      icon: PackageOpen,
    },
    {
      id: "attendance-per-shift",
      label: "Attendance per shift",
      value: "41",
      description: "41 records across 4 shifts today",
      tone: "default",
      icon: CalendarClock,
    },
    {
      id: "discrepancies",
      label: "Discrepancies",
      value: "12",
      description: "12 open exceptions",
      tone: "danger",
      icon: FileWarning,
      trend: { value: "4", direction: "up", sentiment: "danger", label: "this week", accessibleLabel: "Up 4 this week" },
    },
    {
      id: "sla-breaches",
      label: "SLA breaches",
      value: "5",
      description: "5 items over 4 h",
      tone: "danger",
      icon: Timer,
    },
    {
      id: "partial-fulfillments",
      label: "Partial fulfillments",
      value: "7",
      description: "7 partially fulfilled requests",
      tone: "warning",
      icon: Truck,
    },
    {
      id: "expiry-alerts",
      label: "Expiry alerts",
      value: "9",
      description: "9 near-expiry batches",
      tone: "warning",
      icon: PackageOpen,
    },
    {
      id: "ap-balances",
      label: "AP balances",
      value: "3",
      description: "3 pending outbounds",
      tone: "warning",
      icon: Boxes,
    },
    {
      id: "financial-push-log",
      label: "Financial push log",
      value: "1",
      description: "1 dead letter",
      tone: "danger",
      icon: FileWarning,
    },
  ],
  queue: [
    {
      id: "wq-1",
      reference: "KR-2034",
      title: "Kitchen request - Pastry station",
      source: "Riyadh Main Branch",
      age: "18m",
      priority: "high",
      status: "approved",
      href: "/dashboard/inventory/kitchen-dispatch-queue/record-dispatch",
    },
    {
      id: "wq-2",
      reference: "BR-1817",
      title: "Branch dispatch - Jeddah Corniche",
      source: "Direct distribution",
      age: "2h 14m",
      priority: "high",
      status: "approved",
      href: "/dashboard/inventory/branch-direct-distribution-queue/record-dispatch",
    },
    {
      id: "wq-3",
      reference: "EX-0442",
      title: "Delivery exception - Gulf Supply Co.",
      source: "Quantity variance across 3 lines",
      age: "62h",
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
