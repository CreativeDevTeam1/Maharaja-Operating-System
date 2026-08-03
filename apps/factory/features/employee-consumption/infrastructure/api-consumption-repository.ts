import type { EmployeeConsumptionResponse } from "@maharaja/api/factory";
import { employeeConsumptionsApi, inventoryApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import type {
  EmployeeConsumptionRepository,
  SubmitConsumptionInput,
} from "../application/consumption-service";
import type { ConsumptionLookups, ConsumptionResult } from "../domain/types";

const STORAGE_KEY = "maharaja_last_employee_consumption";

const employeeGroups = [
  "Production Shift A",
  "Production Shift B",
  "Warehouse Team",
  "Maintenance Team",
];

function toStatus(status: string): ConsumptionResult["status"] {
  if (status === "Approved") return "Approved";
  if (status === "Rejected") return "Rejected";
  return "Pending GM Approval";
}

function saveResult(result: ConsumptionResult) {
  if (typeof window === "undefined") return;
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(result));
  } catch {
    // Ignore storage failures.
  }
}

function toResult(response: EmployeeConsumptionResponse, input: SubmitConsumptionInput): ConsumptionResult {
  return {
    recordId: response.consumptionNumber || shortId(response.id, "EC"),
    status: toStatus(response.status),
    submittedBy: "Current user",
    submittedAt: new Date().toLocaleString("en-GB", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      hour: "2-digit",
      minute: "2-digit",
    }),
    decidedBy: response.status === "Submitted" ? null : "General Manager",
    decisionTime: response.status === "Submitted" ? null : new Date().toLocaleString("en-GB"),
    rejectionReason: null,
    date: response.consumptionDate,
    totalQuantity: input.totalQuantity,
    totalEstimatedCost: input.totalEstimatedCost,
    transferVoucherId: response.transferVoucherId,
    financialPushStatus: response.transferVoucherId ? "Queued after approval" : "Not triggered until approval",
    stockMovementId: null,
    lines: input.details.map(({ line, sku, quantity, estimatedCost }) => ({
      employeeGroup: line.employeeGroup,
      sku: sku.name,
      quantityGrams: quantity,
      classification: "EMPLOYEE_CONSUMPTION",
      wacCost: estimatedCost,
      notes: line.notes || "Daily authorized staff consumption",
      fefoBatch: sku.fefoBatch,
    })),
  };
}

export class ApiEmployeeConsumptionRepository implements EmployeeConsumptionRepository {
  async getLookups(): Promise<ConsumptionLookups> {
    const stock = await inventoryApi.currentStock();
    return {
      employees: employeeGroups,
      skus: stock
        .filter((item) => item.quantityG > 0)
        .map((item) => ({
          id: item.skuId,
          name: item.skuNameEn || item.skuCode,
          allowsEmployeeConsumption: true,
          availableUnexpiredGrams: item.quantityG,
          currentWac: item.currentWacPerG,
          fefoBatch: `${item.locationCode || "LOCATION"}:${item.locationId}`,
          expiredSkipped: 0,
        })),
    };
  }

  async submit(input: SubmitConsumptionInput): Promise<ConsumptionResult> {
    const firstLocation = input.details[0]?.sku.fefoBatch.split(":").slice(1).join(":");
    if (!firstLocation) {
      throw new Error("Source location is required before submitting employee consumption.");
    }

    const response = await employeeConsumptionsApi.create({
      consumptionDate: input.date,
      sourceLocationId: firstLocation,
      notes: input.details.map((detail) => detail.line.notes).filter(Boolean).join("; ") || null,
      lines: input.details.map(({ line, sku, quantity }) => ({
        skuId: sku.id,
        quantityG: quantity,
        notes: line.notes || null,
      })),
    });
    const result = toResult(response, input);
    saveResult(result);
    return result;
  }

  loadLastResult(): ConsumptionResult | null {
    if (typeof window === "undefined") return null;
    try {
      const raw = sessionStorage.getItem(STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw) as ConsumptionResult;
    } catch {
      return null;
    }
  }
}
