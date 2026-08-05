import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace } from "../domain/types";

export const generalManagerWorkspace: GeneralManagerWorkspace = {
  generatedAt: "2026-05-31 10:45",
  discrepancies: [],
  kpis: [
    { id: "inventory-value", iconKey: "exposure", label: "Inventory value", value: "48.2k", sub: "Pending governed actions", tone: "info" },
    { id: "pending-approvals", iconKey: "approvals", label: "Pending approvals", value: "9", sub: "3 critical", tone: "danger" },
    { id: "active-batches", iconKey: "activeBatches", label: "Active batches", value: "6", sub: "Production batches in progress", tone: "warning" },
    { id: "attendance-per-shift", iconKey: "attendance", label: "Attendance per shift", value: "41", sub: "4 shifts today", tone: "default" },
    { id: "discrepancies", iconKey: "discrepancies", label: "Discrepancies", value: "7", sub: "Open exceptions", tone: "warning" },
    { id: "sla-breaches", iconKey: "slaBreaches", label: "SLA breaches", value: "5", sub: "Over threshold items", tone: "danger" },
    { id: "partial-fulfillments", iconKey: "partialFulfillments", label: "Partial fulfillments", value: "4", sub: "Requests awaiting completion", tone: "warning" },
    { id: "expiry-alerts", iconKey: "expiryAlerts", label: "Expiry alerts", value: "12", sub: "Near-expiry batches", tone: "warning" },
    { id: "ap-balances", iconKey: "apBalances", label: "AP balances", value: "3", sub: "Pending outbounds", tone: "warning" },
    { id: "financial-push-log", iconKey: "financialPushLog", label: "Financial push log", value: "1", sub: "Dead letters", tone: "danger" },
  ],
  approvals: [
    { id: "KR-2037", type: "Kitchen Request", requester: "Spices Kitchen Manager", department: "Spices", summary: "Saffron Strands for urgent spice batch", amountImpact: 12600, quantityGrams: 4200, risk: "Critical", status: "Pending", age: "48 min" },
    { id: "ADJ-0118", type: "Inventory Adjustment", requester: "Inventory Manager", department: "Inventory", summary: "Cold storage cycle-count variance", amountImpact: 3948, quantityGrams: 42000, risk: "High", status: "Pending", age: "1 h 20 min" },
    { id: "EC-20260531", type: "Employee Consumption", requester: "Inventory Manager", department: "Warehouse", summary: "Daily pantry consumption record", amountImpact: 412, quantityGrams: 6800, risk: "Medium", status: "Pending", age: "2 h" },
    { id: "BR-1817", type: "Branch Distribution", requester: "Branch Operations", department: "Inventory", summary: "Direct distribution to Riyadh branch", amountImpact: 7280, quantityGrams: 52000, risk: "High", status: "Escalated", age: "3 h" },
    { id: "TH-004", type: "Spoilage / Theft", requester: "Warehouse Staff", department: "Warehouse", summary: "Missing premium nuts after shift close", amountImpact: 1840, quantityGrams: 9000, risk: "Critical", status: "Pending", age: "35 min" },
  ],
  signals: [
    { id: "SIG-01", area: "Inventory", titleKey: "generalManager.signal.lowStock", titleCount: 3, owner: "inventory_manager", status: "actionRequired", tone: "danger", linkedRoute: "/dashboard/inventory/alerts-monitoring" },
    { id: "SIG-02", area: "Main Kitchen", titleKey: "generalManager.signal.discrepancy", titleCount: 1, owner: "kitchen_manager", status: "waitingReceiverNote", tone: "warning", linkedRoute: "/dashboard/kitchen/deliveries" },
    { id: "SIG-03", area: "Finance Export", titleKey: "generalManager.signal.finance", titleCount: 2, owner: "inventory_manager", status: "technicalRetry", tone: "danger", linkedRoute: "/dashboard/inventory/documents-finance-status" },
    { id: "SIG-04", area: "Delivery", titleKey: "generalManager.signal.criticalApprovals", titleCount: 1, owner: "inventory_manager", status: "escalate", tone: "warning", linkedRoute: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result" },
  ],
  analytics: {
    currency: "EGP",
    periods: [
      { period: "2026-05-04", approvalSla: 76, kitchenFulfillment: 84, deliveryClosure: 79, financeExportHealth: 91, inventoryValue: 43800, inventoryExceptions: 16, productionActualKg: 1210, productionPlanKg: 1380, ordersCompleted: 142, ordersDelayed: 24 },
      { period: "2026-05-11", approvalSla: 78, kitchenFulfillment: 86, deliveryClosure: 81, financeExportHealth: 92, inventoryValue: 45100, inventoryExceptions: 15, productionActualKg: 1280, productionPlanKg: 1400, ordersCompleted: 151, ordersDelayed: 21 },
      { period: "2026-05-18", approvalSla: 77, kitchenFulfillment: 87, deliveryClosure: 82, financeExportHealth: 94, inventoryValue: 44750, inventoryExceptions: 14, productionActualKg: 1320, productionPlanKg: 1410, ordersCompleted: 158, ordersDelayed: 20 },
      { period: "2026-05-25", approvalSla: 80, kitchenFulfillment: 88, deliveryClosure: 84, financeExportHealth: 93, inventoryValue: 46200, inventoryExceptions: 13, productionActualKg: 1360, productionPlanKg: 1420, ordersCompleted: 166, ordersDelayed: 18 },
      { period: "2026-06-01", approvalSla: 81, kitchenFulfillment: 89, deliveryClosure: 85, financeExportHealth: 95, inventoryValue: 46900, inventoryExceptions: 13, productionActualKg: 1395, productionPlanKg: 1440, ordersCompleted: 171, ordersDelayed: 17 },
      { period: "2026-06-08", approvalSla: 83, kitchenFulfillment: 90, deliveryClosure: 86, financeExportHealth: 96, inventoryValue: 47350, inventoryExceptions: 11, productionActualKg: 1420, productionPlanKg: 1450, ordersCompleted: 178, ordersDelayed: 15 },
      { period: "2026-06-15", approvalSla: 84, kitchenFulfillment: 92, deliveryClosure: 87, financeExportHealth: 96, inventoryValue: 48100, inventoryExceptions: 10, productionActualKg: 1470, productionPlanKg: 1475, ordersCompleted: 186, ordersDelayed: 14 },
      { period: "2026-06-22", approvalSla: 82, kitchenFulfillment: 91, deliveryClosure: 88, financeExportHealth: 96, inventoryValue: 48200, inventoryExceptions: 12, productionActualKg: 1440, productionPlanKg: 1480, ordersCompleted: 183, ordersDelayed: 16 },
      { period: "2026-06-29", approvalSla: 85, kitchenFulfillment: 92, deliveryClosure: 89, financeExportHealth: 97, inventoryValue: 49150, inventoryExceptions: 9, productionActualKg: 1510, productionPlanKg: 1500, ordersCompleted: 194, ordersDelayed: 13 },
      { period: "2026-07-06", approvalSla: 87, kitchenFulfillment: 93, deliveryClosure: 90, financeExportHealth: 98, inventoryValue: 49800, inventoryExceptions: 8, productionActualKg: 1540, productionPlanKg: 1520, ordersCompleted: 201, ordersDelayed: 11 },
      { period: "2026-07-13", approvalSla: 89, kitchenFulfillment: 94, deliveryClosure: 92, financeExportHealth: 98, inventoryValue: 50500, inventoryExceptions: 7, productionActualKg: 1580, productionPlanKg: 1540, ordersCompleted: 209, ordersDelayed: 10 },
      { period: "2026-07-20", approvalSla: 91, kitchenFulfillment: 95, deliveryClosure: 93, financeExportHealth: 99, inventoryValue: 51250, inventoryExceptions: 6, productionActualKg: 1630, productionPlanKg: 1580, ordersCompleted: 218, ordersDelayed: 8 },
    ],
    approvalStatus: [
      { status: "Approved", count: 68 },
      { status: "Pending", count: 9 },
      { status: "Rejected", count: 7 },
      { status: "Escalated", count: 3 },
    ],
    inventoryByLocation: [
      { location: "Main Inventory", locationAr: "المخزون الرئيسي", value: 28600, atRiskValue: 2300 },
      { location: "Main Kitchen", locationAr: "المطبخ الرئيسي", value: 12650, atRiskValue: 980 },
      { location: "Spices", locationAr: "التوابل", value: 7200, atRiskValue: 1640 },
      { location: "Cold Storage", locationAr: "التخزين البارد", value: 2800, atRiskValue: 320 },
    ],
    performanceByArea: [
      { area: "Approvals", actual: 91, target: 95 },
      { area: "Kitchen", actual: 95, target: 97 },
      { area: "Delivery", actual: 93, target: 96 },
      { area: "Finance", actual: 99, target: 99 },
      { area: "Production", actual: 103, target: 100 },
      { area: "Inventory", actual: 94, target: 96 },
    ],
  },
};

export class MockGeneralManagerRepository implements GeneralManagerRepository {
  async getWorkspace(): Promise<GeneralManagerWorkspace> {
    return generalManagerWorkspace;
  }

  async approve(): Promise<void> {
    return undefined;
  }

  async approvePartial(_path: string, _approvedQtyByLineId: Record<string, number>, _reason: string): Promise<void> {
    return undefined;
  }

  async reject(): Promise<void> {
    return undefined;
  }

  async closeDiscrepancy(): Promise<void> {
    return undefined;
  }
}
