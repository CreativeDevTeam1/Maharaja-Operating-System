import type { BranchDispatchDraft, BranchDispatchRequest, DistributionBatch } from "./types";

export type BranchDispatchValidation = {
  overRemaining: boolean;
  zeroOrNegative: boolean;
  notGmApproved: boolean;
  wrongSource: boolean;
  overBatch: boolean;
  canConfirm: boolean;
  remainingQuantity: number;
  qty: number;
  packages: number;
};

export function validateBranchDispatch(
  draft: BranchDispatchDraft,
  request: BranchDispatchRequest,
  selectedBatch: DistributionBatch | undefined,
): BranchDispatchValidation {
  const remainingQuantity = request.approvedQuantityGrams - request.alreadyDispatchedGrams;
  const qty = Number(draft.dispatchQuantity);
  const packages = Number(draft.packageCount);
  const overRemaining = Number.isFinite(qty) && qty > remainingQuantity;
  const zeroOrNegative = !Number.isFinite(qty) || qty <= 0;
  const notGmApproved = !request.gmApproved;
  const wrongSource = request.sourceLocation !== "Main Inventory";
  const overBatch = selectedBatch ? qty > selectedBatch.availableQuantityGrams : true;
  const canConfirm = !overRemaining && !zeroOrNegative && !notGmApproved && !wrongSource && !overBatch;
  return { overRemaining, zeroOrNegative, notGmApproved, wrongSource, overBatch, canConfirm, remainingQuantity, qty, packages };
}
