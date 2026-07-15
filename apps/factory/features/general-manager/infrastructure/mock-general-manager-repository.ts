import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace } from "../domain/types";

export const generalManagerWorkspace: GeneralManagerWorkspace = {
  generatedAt: "2026-05-31 10:45",
  discrepancies: [],
  kpis: [
    { id: "inventory-value", iconKey: "exposure", label: "Inventory value", value: "EGP 48.2k", sub: "Pending governed actions", tone: "info" },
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
    { id: "SIG-01", area: "Inventory", title: "Low stock below reorder threshold", owner: "Inventory Manager", status: "Action required", tone: "danger", linkedRoute: "/dashboard/inventory/alerts-monitoring" },
    { id: "SIG-02", area: "Main Kitchen", title: "Partial delivery variance awaiting confirmation", owner: "Kitchen Manager", status: "Waiting receiver note", tone: "warning", linkedRoute: "/dashboard/kitchen/deliveries" },
    { id: "SIG-03", area: "Finance Export", title: "Invoice export failed after retries", owner: "Inventory Manager", status: "Technical retry required", tone: "danger", linkedRoute: "/dashboard/inventory/documents-finance-status" },
    { id: "SIG-04", area: "Delivery", title: "Branch partial balance open over 48 hours", owner: "Inventory Manager", status: "Escalate", tone: "warning", linkedRoute: "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result" },
  ],
  analytics: [
    { label: "Approval SLA", value: "82%", target: "Target 95%", tone: "warning" },
    { label: "Kitchen fulfillment", value: "91%", target: "Target 97%", tone: "warning" },
    { label: "Inventory exceptions", value: "12", target: "Target < 6", tone: "danger" },
    { label: "Finance export health", value: "96%", target: "Target 99%", tone: "info" },
    { label: "Delivery closure", value: "88%", target: "Target 96%", tone: "warning" },
    { label: "Governed stock impact", value: "EGP 48.2k", target: "Review daily", tone: "info" },
  ],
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
