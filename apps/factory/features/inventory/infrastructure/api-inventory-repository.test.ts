import { describe, expect, it } from "vitest";
import type { CurrentStockResponse } from "@maharaja/api/factory";
import { mapCurrentStock } from "./api-inventory-repository";

const legacyRow: CurrentStockResponse = {
  skuId: "sku-1",
  skuCode: "SKU-1",
  skuNameEn: "Flour",
  skuNameAr: "دقيق",
  classification: "Raw",
  locationId: "location-1",
  locationCode: "FACTORY-MAIN",
  quantityG: 1250,
  currentWacPerG: 0.25,
  stockValue: 312.5,
};

describe("mapCurrentStock", () => {
  it("keeps Inventory working while the backend still returns legacy quantity fields", () => {
    expect(mapCurrentStock(legacyRow)).toMatchObject({
      quantity: 1250,
      unitOfMeasure: "g",
      currentWacPerUnit: 0.25,
    });
  });

  it("uses the managed unit fields when the updated backend returns them", () => {
    expect(mapCurrentStock({
      ...legacyRow,
      quantity: 4,
      unitOfMeasure: "pcs",
      currentWacPerUnit: 12.5,
    })).toMatchObject({
      quantity: 4,
      unitOfMeasure: "pcs",
      currentWacPerUnit: 12.5,
    });
  });
});
