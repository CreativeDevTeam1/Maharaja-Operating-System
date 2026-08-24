import type { EmployeeConsumptionResponse } from "@maharaja/api/factory";
import { employeeConsumptionsApi, inventoryApi } from "../../../lib/api";
import type {
  EmployeeConsumptionRepository,
  SubmitConsumptionInput,
} from "../application/consumption-service";
import type { ConsumptionLookups, ConsumptionResult } from "../domain/types";
import { isMainInventoryClassification } from "../../skus/domain/types";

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
    return { recordId: response.consumptionNumber || response.id };
  }
}
