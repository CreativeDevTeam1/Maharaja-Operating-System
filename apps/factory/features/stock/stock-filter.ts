export type StockLevel = "all" | "low" | "zero";

export type StockFilter = {
  /** "all", "none" (uncategorised) or a category code. */
  category: string;
  level: StockLevel;
  /** Empty string = no bound. Entered in the item's own unit (g, ml or pcs). */
  min: string;
  max: string;
};

export const EMPTY_STOCK_FILTER: StockFilter = { category: "all", level: "all", min: "", max: "" };

type FilterableRow = { quantity: number; categoryCode?: string | null; isLow: boolean };

function bound(value: string): number | null {
  const number = value.trim() === "" ? NaN : Number(value);
  return Number.isFinite(number) ? number : null;
}

export function matchesStockFilter(row: FilterableRow, filter: StockFilter): boolean {
  if (filter.category === "none" ? row.categoryCode : filter.category !== "all" && row.categoryCode !== filter.category) return false;
  if (filter.level === "low" && !row.isLow) return false;
  if (filter.level === "zero" && row.quantity > 0) return false;
  const min = bound(filter.min);
  const max = bound(filter.max);
  return (min === null || row.quantity >= min) && (max === null || row.quantity <= max);
}

/** Categories that appear in the rows, for the category dropdown. */
export function categoryOptions(rows: { categoryCode?: string | null; categoryName?: string | null }[]) {
  const byCode = new Map<string, string>();
  for (const row of rows) if (row.categoryCode) byCode.set(row.categoryCode, row.categoryName ?? row.categoryCode);
  return [...byCode].map(([code, name]) => ({ code, name })).sort((a, b) => a.code.localeCompare(b.code));
}
