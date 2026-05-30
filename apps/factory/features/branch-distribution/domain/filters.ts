import type { BranchLine, BranchQueueFilters } from "./types";

export function filterBranchQueue(rows: BranchLine[], filters: BranchQueueFilters): BranchLine[] {
  const skuFilter = filters.sku.trim().toLowerCase();
  return rows.filter((line) => {
    if (filters.branch !== "all" && line.branchName !== filters.branch) return false;
    if (filters.status !== "all" && line.status !== filters.status) return false;
    if (filters.partialOnly && line.status !== "PARTIALLY_DISPATCHED") return false;
    if (filters.waitingConfirmation && !["PENDING", "DELAYED"].includes(line.branchConfirmationStatus)) return false;
    if (
      filters.discrepancyOnly &&
      line.status !== "DISCREPANCY" &&
      line.branchConfirmationStatus !== "DISCREPANCY"
    ) {
      return false;
    }
    if (skuFilter && !line.sku.toLowerCase().includes(skuFilter)) return false;
    return true;
  });
}

export type BranchQueueSummary = {
  total: number;
  partialCount: number;
  delayedCount: number;
  discrepancyCount: number;
  totalRemaining: number;
};

export function summarizeBranchQueue(rows: BranchLine[]): BranchQueueSummary {
  let partialCount = 0;
  let delayedCount = 0;
  let discrepancyCount = 0;
  let totalRemaining = 0;
  for (const line of rows) {
    if (line.status === "PARTIALLY_DISPATCHED") partialCount += 1;
    if (line.branchConfirmationStatus === "DELAYED") delayedCount += 1;
    if (line.status === "DISCREPANCY" || line.branchConfirmationStatus === "DISCREPANCY") discrepancyCount += 1;
    totalRemaining += Math.max(line.approvedQuantityGrams - line.dispatchedQuantityGrams, 0);
  }
  return { total: rows.length, partialCount, delayedCount, discrepancyCount, totalRemaining };
}

export function filterDirectDistribution(lines: BranchLine[]): BranchLine[] {
  return lines.filter(
    (line) =>
      line.sourceLocation === "Main Inventory" &&
      line.classification === "DIRECT_DISTRIBUTION" &&
      line.gmApproved &&
      line.dispatchOwner === "Inventory Manager",
  );
}
