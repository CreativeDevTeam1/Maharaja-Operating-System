import type { ApprovalQueueItem, EmployeeConsumptionResponse, InventoryAdjustmentResponse } from "@maharaja/api/factory";
import { employeeConsumptionsApi, factoryAdminApi, factoryApiClient, inventoryAdjustmentsApi } from "../../../lib/api";
import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace, GmApproval, GmApprovalType, GmRisk } from "../domain/types";
import { generalManagerWorkspace } from "./mock-general-manager-repository";

function typeFromBackend(value: string): GmApprovalType {
  if (value === "KitchenRequest" || value === "kitchen_request") return "Kitchen Request";
  if (value === "InventoryAdjustment" || value === "inventory_adjustment") return "Inventory Adjustment";
  if (value === "EmployeeConsumption" || value === "employee_consumption" || value === "consumption") return "Employee Consumption";
  if (value === "BranchRequest" || value === "branch_request") return "Branch Distribution";
  if (value === "Theft" || value === "Spoilage") return "Spoilage / Theft";
  return "Inventory Adjustment";
}

function riskFor(item: ApprovalQueueItem): GmRisk {
  if ((item.requestType === "InventoryAdjustment" || item.requestType === "inventory_adjustment") && item.summary.toUpperCase().includes("THEFT")) return "Critical";
  if (item.requestType === "InventoryAdjustment" || item.requestType === "inventory_adjustment") return "High";
  if (item.requestType === "EmployeeConsumption" || item.requestType === "employee_consumption" || item.requestType === "consumption") return "Medium";
  return "High";
}

function departmentFor(item: ApprovalQueueItem): GmApproval["department"] {
  if (item.requestType === "KitchenRequest" || item.requestType === "kitchen_request") return "Main Kitchen";
  if (item.requestType === "EmployeeConsumption" || item.requestType === "employee_consumption" || item.requestType === "consumption") return "Warehouse";
  return "Inventory";
}

function ageSince(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return "—";
  const minutes = Math.max(0, Math.floor((Date.now() - then) / 60_000));
  if (minutes < 60) return `${minutes} min`;
  const hours = Math.floor(minutes / 60);
  const remainder = minutes % 60;
  return remainder ? `${hours} h ${remainder} min` : `${hours} h`;
}

function sumQuantity(lines: Array<{ quantityG: number }>) {
  return lines.reduce((total, line) => total + line.quantityG, 0);
}

function toApproval(
  item: ApprovalQueueItem,
  detail?: EmployeeConsumptionResponse | InventoryAdjustmentResponse,
): GmApproval {
  const quantityGrams = detail ? sumQuantity(detail.lines) : 0;
  const reference =
    detail && "consumptionNumber" in detail
      ? detail.consumptionNumber
      : detail && "adjustmentNumber" in detail
        ? detail.adjustmentNumber
        : undefined;

  return {
    id: item.requestId,
    type: typeFromBackend(item.requestType),
    requester: item.submittedByUserId,
    department: departmentFor(item),
    summary: reference && !item.summary.includes(reference) ? `${item.summary} (${reference})` : item.summary,
    amountImpact: 0,
    quantityGrams,
    risk: riskFor(item),
    status: item.status === "Submitted" ? "Pending" : "Escalated",
    age: ageSince(item.submittedAt),
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
  };
}

function adjustmentQueueItem(row: InventoryAdjustmentResponse): ApprovalQueueItem {
  return {
    requestId: row.id,
    requestType: "InventoryAdjustment",
    status: row.status,
    submittedByUserId: "Inventory Manager",
    submittedAt: new Date().toISOString(),
    summary: `${row.reasonCode} adjustment ${row.adjustmentNumber}`,
    detailPath: `/api/factory/inventory-adjustments/${row.id}`,
    approvePath: `/api/factory/inventory-adjustments/${row.id}/approve`,
    rejectPath: `/api/factory/inventory-adjustments/${row.id}/reject`,
  };
}

function consumptionQueueItem(row: EmployeeConsumptionResponse): ApprovalQueueItem {
  return {
    requestId: row.id,
    requestType: "EmployeeConsumption",
    status: row.status,
    submittedByUserId: "Inventory Manager",
    submittedAt: row.consumptionDate,
    summary: `Employee consumption ${row.consumptionNumber}`,
    detailPath: `/api/factory/employee-consumptions/${row.id}`,
    approvePath: `/api/factory/employee-consumptions/${row.id}/approve`,
    rejectPath: `/api/factory/employee-consumptions/${row.id}/reject`,
  };
}

function assertBackendDecisionPath(path: string) {
  if (!path.startsWith("/api/factory/")) {
    throw new Error(`Unsupported approval path: ${path}`);
  }
  return path;
}

async function safeList<T>(loader: () => Promise<T[]>): Promise<T[]> {
  try {
    return await loader();
  } catch {
    return [];
  }
}

export class ApiGeneralManagerRepository implements GeneralManagerRepository {
  async getWorkspace(): Promise<GeneralManagerWorkspace> {
    const [queue, employeeConsumptions, inventoryAdjustments] = await Promise.all([
      factoryAdminApi.approvalQueue({ limit: 100 }),
      safeList(() => employeeConsumptionsApi.list({ status: "Submitted", limit: 100 })),
      safeList(() => inventoryAdjustmentsApi.list({ status: "Submitted", limit: 100 })),
    ]);

    const employeeById = new Map(employeeConsumptions.map((item) => [item.id, item]));
    const adjustmentById = new Map(inventoryAdjustments.map((item) => [item.id, item]));
    const queuedIds = new Set(queue.items.map((item) => item.requestId));
    const fallbackItems = [
      ...inventoryAdjustments.filter((item) => !queuedIds.has(item.id)).map(adjustmentQueueItem),
      ...employeeConsumptions.filter((item) => !queuedIds.has(item.id)).map(consumptionQueueItem),
    ];
    const queueItems = [...queue.items, ...fallbackItems];
    const approvals = queueItems.map((item) => toApproval(item, employeeById.get(item.requestId) ?? adjustmentById.get(item.requestId)));

    return {
      ...generalManagerWorkspace,
      generatedAt: new Date().toLocaleString("en-GB"),
      kpis: generalManagerWorkspace.kpis.map((kpi) =>
        kpi.id === "pending-approvals"
          ? { ...kpi, value: String(approvals.length), sub: `${approvals.filter((item) => item.risk === "Critical").length} critical` }
          : kpi,
      ),
      approvals,
    };
  }

  async approve(path: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), {});
  }

  async reject(path: string, reason: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), { reason });
  }
}
