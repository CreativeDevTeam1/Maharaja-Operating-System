import type { DispatchQueueFilters, DispatchQueueRow } from "./types";

export function filterDispatchQueue(
  rows: DispatchQueueRow[],
  filters: DispatchQueueFilters,
  options: { includeCompleted?: boolean } = {},
): DispatchQueueRow[] {
  const skuFilter = filters.sku.trim().toLowerCase();
  return rows.filter((row) => {
    const remaining = row.approvedQuantityGrams - row.dispatchedQuantityGrams;
    if (!options.includeCompleted && remaining <= 0) return false;
    if (filters.kitchen !== "all" && row.kitchen !== filters.kitchen) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.priority !== "all" && row.priority !== filters.priority) return false;
    if (filters.partialOnly && row.status !== "PARTIALLY_FULFILLED") return false;
    if (filters.over48Only && row.waitingHours <= 48) return false;
    if (skuFilter && !row.sku.toLowerCase().includes(skuFilter)) return false;
    return true;
  });
}

export type DispatchQueueSummary = {
  total: number;
  partialCount: number;
  overdueCount: number;
  totalRemaining: number;
};

export function summarizeDispatchQueue(rows: DispatchQueueRow[]): DispatchQueueSummary {
  let partialCount = 0;
  let overdueCount = 0;
  let totalRemaining = 0;
  for (const row of rows) {
    if (row.status === "PARTIALLY_FULFILLED") partialCount += 1;
    if (row.waitingHours > 48) overdueCount += 1;
    totalRemaining += row.approvedQuantityGrams - row.dispatchedQuantityGrams;
  }
  return { total: rows.length, partialCount, overdueCount, totalRemaining };
}
