import { describe, expect, it } from "vitest";
import type { CurrentStockResponse, Sku } from "@maharaja/api/factory";
import { ApiError } from "@maharaja/api/errors";
import type { CurrentStockItem } from "../domain/types";
import { allowForbidden, fetchAllPages, mapCurrentStock, outOfStockRows, stockToExpiry, stockToLowStock } from "./api-inventory-repository";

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

describe("inventory dashboard stock risks", () => {
  const stock = {
    ...mapCurrentStock(legacyRow),
    quantityG: 90,
    quantity: 90,
  } satisfies CurrentStockItem;

  it("uses the SKU reorder threshold instead of ranking the lowest balances", () => {
    const skus = new Map([[stock.skuId, { id: stock.skuId, lowStockThresholdG: 100 } as Sku]]);
    expect(stockToLowStock([stock], skus)).toMatchObject([{ value: "90 g", reorder: "100 g" }]);
    expect(stockToLowStock([{ ...stock, quantityG: 101 }], skus)).toEqual([]);
  });

  it("only treats expiry within the seven-day Cairo window as urgent", () => {
    expect(stockToExpiry([
      { ...stock, earliestExpiry: "2026-08-30" },
      { ...stock, skuId: "later", earliestExpiry: "2026-08-31" },
    ], "2026-08-23")).toHaveLength(1);
  });
});

it("counts every API page when building dashboard KPIs", async () => {
  const offsets: number[] = [];
  const rows = await fetchAllPages(async ({ offset }) => {
    offsets.push(offset);
    return offset === 0 ? [1, 2] : [3];
  }, 2);

  expect(rows).toEqual([1, 2, 3]);
  expect(offsets).toEqual([0, 2]);
});

it("does not turn a failed KPI request into a false zero", async () => {
  await expect(allowForbidden(Promise.reject(new Error("network")), [])).rejects.toThrow("network");
  await expect(allowForbidden(Promise.reject(new ApiError("forbidden", 403)), [])).resolves.toEqual([]);
});

describe("outOfStockRows", () => {
  it("lists active items with a reorder level and no stock at zero, and skips the rest", () => {
    const sku = (id: string, extra: Partial<Sku>) =>
      ({ id, code: id, nameEn: id, nameAr: id, classification: "Raw", unitOfMeasure: "g", isActive: true, lowStockThresholdG: 500, ...extra }) as Sku;
    const rows = outOfStockRows([], [
      sku("empty", {}),
      sku("no-level", { lowStockThresholdG: null }),
      sku("inactive", { isActive: false }),
    ], { id: "factory", code: "FACTORY-MAIN" });
    expect(rows.map((row) => [row.skuId, row.quantityG, row.lowStockThresholdG])).toEqual([["empty", 0, 500]]);
  });
});
