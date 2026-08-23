import type { EmployeeConsumptionResponse } from "@maharaja/api/factory";
import { employeeConsumptionsApi, inventoryApi } from "../../../lib/api";
import { shortId } from "../../../lib/formatting";
import type {
  EmployeeConsumptionRepository,
  SubmitConsumptionInput,
} from "../application/consumption-service";
import type { ConsumptionLookups, ConsumptionResult } from "../domain/types";
import { isMainInventoryClassification } from "../../skus/domain/types";

const STORAGE_KEY = "maharaja_last_employee_consumption";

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
      skus: stock
        .filter((item) => item.quantityG > 0)
        .map((item) => ({
          id: item.skuId,
          name: item.skuNameEn || item.skuCode,
          // Employee consumption only draws down Raw or Consumable stock — Prepared
          // and Finished goods are production output, not staff-consumable material.
          allowsEmployeeConsumption: isMainInventoryClassification(item.classification),
          availableUnexpiredGrams: item.quantityG,
          currentWac: item.currentWacPerG,
          fefoBatch: `${item.locationCode || "LOCATION"}:${item.locationId}`,
          expiredSkipped: 0,
          locationId: item.locationId,
          locationCode: item.locationCode,
        })),
    };
  }

  async submit(input: SubmitConsumptionInput): Promise<ConsumptionResult> {
    const sourceLocationId = input.details[0]?.sku.locationId;
    if (!sourceLocationId) {
      throw new Error("Source location is required before submitting employee consumption.");
    }
    // A record posts against one location; the SKU picker restricts lines after the
    // first to that same location, so this only fires if that restriction was bypassed.
    if (input.details.some((detail) => detail.sku.locationId !== sourceLocationId)) {
      throw new Error("All lines in one employee consumption record must come from the same location.");
    }

    const response = await employeeConsumptionsApi.create({
      consumptionDate: input.date,
      sourceLocationId,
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
