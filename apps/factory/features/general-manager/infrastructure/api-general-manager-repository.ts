import type { ApprovalQueueItem, BranchRequestResponse, CurrentStockResponse, EmployeeConsumptionResponse, InventoryAdjustmentResponse, KitchenRequestResponse } from "@maharaja/api/factory";
import { branchRequestsApi, employeeConsumptionsApi, factoryAdminApi, factoryApiClient, inventoryAdjustmentsApi, inventoryApi, kitchenRequestsApi } from "../../../lib/api";
import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace, GmApproval, GmApprovalType, GmDiscrepancy, GmRisk } from "../domain/types";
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
  currentStock: CurrentStockResponse[] = [],
): GmApproval {
  const quantityGrams = detail ? sumQuantity(detail.lines) : 0;
  const reference =
    detail && "consumptionNumber" in detail
      ? detail.consumptionNumber
      : detail && "adjustmentNumber" in detail
        ? detail.adjustmentNumber
        : undefined;
  const sourceLocationId = detail?.sourceLocationId ?? null;
  const lines = detail?.lines.map((line) => {
    const stock = currentStock.find((row) => row.skuId === line.skuId && row.locationId === sourceLocationId);
    return {
      skuId: line.skuId,
      skuCode: stock?.skuCode ?? line.skuId,
      quantityGrams: line.quantityG,
      availableStockGrams: stock?.quantityG ?? 0,
    };
  }) ?? [];
  const amountImpact = lines.reduce((total, line) => {
    const stock = currentStock.find((row) => row.skuId === line.skuId && row.locationId === sourceLocationId);
    return total + line.quantityGrams * (stock?.currentWacPerG ?? 0);
  }, 0);

  return {
    id: item.requestId,
    type: typeFromBackend(item.requestType),
    requester: item.submittedByUserId,
    department: departmentFor(item),
    summary: reference && !item.summary.includes(reference) ? `${item.summary} (${reference})` : item.summary,
    amountImpact,
    quantityGrams,
    risk: riskFor(item),
    status: item.status === "Submitted" ? "Pending" : "Escalated",
    age: ageSince(item.submittedAt),
    sourceLocationId,
    notes: detail?.notes ?? null,
    evidenceStatus: item.requestType === "InventoryAdjustment" || item.requestType === "inventory_adjustment" ? "Not provided" : "Not applicable",
    lines,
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

function ageSinceIso(value: string | undefined | null) {
  if (!value) return "—";
  return ageSince(value);
}

function toDiscrepancy(
  item: KitchenRequestResponse,
  source: GmDiscrepancy["source"],
  reference: string,
): GmDiscrepancy {
  return {
    id: item.id,
    source,
    reference,
    summary: `Delivered quantity did not match approved quantity`,
    submittedBy: item.requestedByUserId,
    age: ageSinceIso(item.submittedAt),
    closeDiscrepancyPath:
      source === "Kitchen"
        ? `/api/factory/kitchen/requests/${item.id}/close-discrepancy`
        : `/api/factory/branch-requests/${item.id}/close-discrepancy`,
  };
}

function toBranchDiscrepancy(item: BranchRequestResponse): GmDiscrepancy {
  return {
    id: item.id,
    source: "Branch",
    reference: item.externalRequestNumber ?? item.id.slice(0, 8),
    summary: `Branch delivery discrepancy pending GM closure`,
    submittedBy: item.submittedByUserId,
    age: ageSinceIso(item.submittedAt),
    closeDiscrepancyPath: `/api/factory/branch-requests/${item.id}/close-discrepancy`,
  };
}

export class ApiGeneralManagerRepository implements GeneralManagerRepository {
  async getWorkspace(): Promise<GeneralManagerWorkspace> {
    const [queue, employeeConsumptions, inventoryAdjustments, kitchenDiscrepancyItems, branchDiscrepancyItems, currentStock] =
      await Promise.all([
        factoryAdminApi.approvalQueue({ limit: 100 }),
        safeList(() => employeeConsumptionsApi.list({ status: "Submitted", limit: 100 })),
        safeList(() => inventoryAdjustmentsApi.list({ status: "Submitted", limit: 100 })),
        safeList(() => kitchenRequestsApi.list({ status: "DiscrepancyReview", limit: 100 })),
        safeList(() => branchRequestsApi.list({ status: "DiscrepancyReview", limit: 100 })),
        safeList(() => inventoryApi.currentStock()),
      ]);

    const employeeById = new Map(employeeConsumptions.map((item) => [item.id, item]));
    const adjustmentById = new Map(inventoryAdjustments.map((item) => [item.id, item]));
    const queuedIds = new Set(queue.items.map((item) => item.requestId));
    const fallbackItems = [
      ...inventoryAdjustments.filter((item) => !queuedIds.has(item.id)).map(adjustmentQueueItem),
      ...employeeConsumptions.filter((item) => !queuedIds.has(item.id)).map(consumptionQueueItem),
    ];
    const queueItems = [...queue.items, ...fallbackItems];
    const approvals = queueItems.map((item) => toApproval(item, employeeById.get(item.requestId) ?? adjustmentById.get(item.requestId), currentStock));

    const discrepancies: GmDiscrepancy[] = [
      ...kitchenDiscrepancyItems.map((item) =>
        toDiscrepancy(item, "Kitchen", item.id.slice(0, 8)),
      ),
      ...branchDiscrepancyItems.map(toBranchDiscrepancy),
    ];

    return {
      ...generalManagerWorkspace,
      generatedAt: new Date().toLocaleString("en-GB"),
      discrepancies,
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

  async closeDiscrepancy(path: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), {});
  }
}
