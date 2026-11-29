import { describe, expect, it } from "vitest";
import { categoryOptions, EMPTY_STOCK_FILTER, matchesStockFilter } from "./stock-filter";

const row = (quantity: number, categoryCode: string | null = "10008", isLow = false) => ({ quantity, categoryCode, isLow });

describe("matchesStockFilter", () => {
  it("keeps everything with no filter set", () => {
    expect(matchesStockFilter(row(5), EMPTY_STOCK_FILTER)).toBe(true);
  });

  it("filters by category, with none meaning uncategorised", () => {
    expect(matchesStockFilter(row(5), { ...EMPTY_STOCK_FILTER, category: "10008" })).toBe(true);
    expect(matchesStockFilter(row(5), { ...EMPTY_STOCK_FILTER, category: "10009" })).toBe(false);
    expect(matchesStockFilter(row(5, null), { ...EMPTY_STOCK_FILTER, category: "none" })).toBe(true);
    expect(matchesStockFilter(row(5), { ...EMPTY_STOCK_FILTER, category: "none" })).toBe(false);
  });

  it("filters low and zero stock", () => {
    expect(matchesStockFilter(row(5, "x", true), { ...EMPTY_STOCK_FILTER, level: "low" })).toBe(true);
    expect(matchesStockFilter(row(5), { ...EMPTY_STOCK_FILTER, level: "low" })).toBe(false);
    expect(matchesStockFilter(row(0), { ...EMPTY_STOCK_FILTER, level: "zero" })).toBe(true);
    expect(matchesStockFilter(row(1), { ...EMPTY_STOCK_FILTER, level: "zero" })).toBe(false);
  });

  it("applies min and max inclusively and ignores a bound that is not a number", () => {
    const range = { ...EMPTY_STOCK_FILTER, min: "10", max: "20" };
    expect([9, 10, 20, 21].map((quantity) => matchesStockFilter(row(quantity), range))).toEqual([false, true, true, false]);
    expect(matchesStockFilter(row(3), { ...EMPTY_STOCK_FILTER, min: "abc" })).toBe(true);
  });
});

describe("categoryOptions", () => {
  it("lists each category once, sorted by code", () => {
    expect(categoryOptions([
      { categoryCode: "2", categoryName: "B" }, { categoryCode: "1", categoryName: "A" }, { categoryCode: "2", categoryName: "B" }, { categoryCode: null },
    ])).toEqual([{ code: "1", name: "A" }, { code: "2", name: "B" }]);
  });
});
