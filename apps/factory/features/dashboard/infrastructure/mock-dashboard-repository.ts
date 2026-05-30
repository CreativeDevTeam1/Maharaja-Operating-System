import { AlertTriangle, Boxes, FileWarning, PackageOpen, Truck } from "lucide-react";
import type { FactoryDashboardRepository } from "../application/dashboard-service";
import type { FactoryDashboardOverview } from "../domain/types";

const overview: FactoryDashboardOverview = {
  metrics: [
    {
      id: "stock-value",
      label: "Stock Value",
      value: "SAR 1.84M",
      description: "2,418 SKUs in stock",
      tone: "default",
      icon: Boxes,
      delta: { value: "2.3%", up: false },
    },
    {
      id: "pending-dispatches",
      label: "Pending Dispatches",
      value: "23",
      description: "6 waiting more than 24 h",
      tone: "warning",
      icon: Truck,
      delta: { value: "6", up: true },
    },
    {
      id: "pending-receipts",
      label: "Pending Receipts",
      value: "11",
      description: "3 partially received",
      tone: "default",
      icon: PackageOpen,
    },
    {
      id: "exceptions",
      label: "Open Exceptions",
      value: "12",
      description: "Delivery, expiry, and finance export issues",
      tone: "danger",
      icon: FileWarning,
      delta: { value: "4", up: true },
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
  health: [
    { id: "inventory-api", label: "Inventory API", value: "Mock adapter", state: "healthy" },
    { id: "finance-sync", label: "Finance export", value: "Gateway pending", state: "warning" },
    { id: "expiry-monitor", label: "Expiry monitor", value: "7 active alerts", state: "critical" },
  ],
};

export class MockFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview() {
    await new Promise((resolve) => setTimeout(resolve, 200));
    return overview;
  }
}

export const dashboardRiskIcon = AlertTriangle;
