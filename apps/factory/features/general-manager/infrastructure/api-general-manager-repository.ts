import type { ApprovalQueueItem } from "@maharaja/api/factory";
import { branchRequestsApi, employeeConsumptionsApi, factoryAdminApi, inventoryAdjustmentsApi, kitchenRequestsApi } from "../../../lib/api";
import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace, GmApproval, GmApprovalType, GmRisk } from "../domain/types";
import { generalManagerWorkspace } from "./mock-general-manager-repository";

function typeFromBackend(value: string): GmApprovalType {
  if (value === "KitchenRequest") return "Kitchen Request";
  if (value === "InventoryAdjustment") return "Inventory Adjustment";
  if (value === "EmployeeConsumption") return "Employee Consumption";
  if (value === "BranchRequest") return "Branch Distribution";
  if (value === "Theft" || value === "Spoilage") return "Spoilage / Theft";
  return "Inventory Adjustment";
}

function riskFor(item: ApprovalQueueItem): GmRisk {
  if (item.requestType === "InventoryAdjustment" && item.summary.toUpperCase().includes("THEFT")) return "Critical";
  if (item.requestType === "InventoryAdjustment") return "High";
  if (item.requestType === "EmployeeConsumption") return "Medium";
  return "High";
}

function departmentFor(item: ApprovalQueueItem): GmApproval["department"] {
  if (item.requestType === "KitchenRequest") return "Main Kitchen";
  if (item.requestType === "EmployeeConsumption") return "Warehouse";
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

function toApproval(item: ApprovalQueueItem): GmApproval {
  return {
    id: item.requestId,
    type: typeFromBackend(item.requestType),
    requester: item.submittedByUserId,
    department: departmentFor(item),
    summary: item.summary,
    amountImpact: 0,
    quantityGrams: 0,
    risk: riskFor(item),
    status: item.status === "Submitted" ? "Pending" : "Escalated",
    age: ageSince(item.submittedAt),
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
  };
}

function idFromPath(path: string, segment: string) {
  const parts = path.split("/").filter(Boolean);
  const index = parts.indexOf(segment);
  return index >= 0 ? parts[index + 1] : undefined;
}

export class ApiGeneralManagerRepository implements GeneralManagerRepository {
  async getWorkspace(): Promise<GeneralManagerWorkspace> {
    const queue = await factoryAdminApi.approvalQueue({ limit: 100 });
    const approvals = queue.items.map(toApproval);

    return {
      ...generalManagerWorkspace,
      generatedAt: new Date().toLocaleString("en-GB"),
      kpis: generalManagerWorkspace.kpis.map((kpi) =>
        kpi.id === "pending-approvals"
          ? { ...kpi, value: String(queue.totalCount), sub: `${approvals.filter((item) => item.risk === "Critical").length} critical` }
          : kpi,
      ),
      approvals,
    };
  }

  async approve(path: string): Promise<void> {
    const adjustmentId = idFromPath(path, "inventory-adjustments");
    if (adjustmentId) {
      await inventoryAdjustmentsApi.approve(adjustmentId);
      return;
    }

    const consumptionId = idFromPath(path, "employee-consumptions");
    if (consumptionId) {
      await employeeConsumptionsApi.approve(consumptionId);
      return;
    }

    const kitchenRequestId = idFromPath(path, "requests");
    if (kitchenRequestId) {
      await kitchenRequestsApi.approveFull(kitchenRequestId);
      return;
    }

    const branchRequestId = idFromPath(path, "branch-requests");
    if (branchRequestId) {
      await branchRequestsApi.approveFull(branchRequestId);
      return;
    }

    throw new Error(`Unsupported approval path: ${path}`);
  }

  async reject(path: string, reason: string): Promise<void> {
    const adjustmentId = idFromPath(path, "inventory-adjustments");
    if (adjustmentId) {
      await inventoryAdjustmentsApi.reject(adjustmentId, { reason });
      return;
    }

    const consumptionId = idFromPath(path, "employee-consumptions");
    if (consumptionId) {
      await employeeConsumptionsApi.reject(consumptionId, { reason });
      return;
    }

    const kitchenRequestId = idFromPath(path, "requests");
    if (kitchenRequestId) {
      await kitchenRequestsApi.reject(kitchenRequestId, { reason });
      return;
    }

    const branchRequestId = idFromPath(path, "branch-requests");
    if (branchRequestId) {
      await branchRequestsApi.reject(branchRequestId, { reason });
      return;
    }

    throw new Error(`Unsupported rejection path: ${path}`);
  }
}
