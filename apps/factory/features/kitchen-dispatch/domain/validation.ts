import type { DispatchDraft, DispatchRequest, FefoBatch } from "./types";
import { BLOCKED_DISPATCH_STATUSES } from "./types";

export type DispatchValidation = {
  invalidState: boolean;
  overRemaining: boolean;
  zeroOrNegative: boolean;
  overBatch: boolean;
  willBePartial: boolean;
  canConfirm: boolean;
  remainingQuantity: number;
  dispatchQty: number;
};

export function validateDispatch(
  draft: DispatchDraft,
  request: DispatchRequest,
  selectedBatch: FefoBatch | undefined,
): DispatchValidation {
  const remainingQuantity = request.approvedQuantityGrams - request.alreadyDispatchedGrams;
  const dispatchQty = Number(draft.dispatchedQuantity);
  const invalidState = BLOCKED_DISPATCH_STATUSES.includes(request.requestStatus);
  const overRemaining = Number.isFinite(dispatchQty) && dispatchQty > remainingQuantity;
  const zeroOrNegative = !Number.isFinite(dispatchQty) || dispatchQty <= 0;
  const overBatch = selectedBatch ? dispatchQty > selectedBatch.availableQuantityGrams : true;
  const willBePartial = Number.isFinite(dispatchQty) && dispatchQty > 0 && dispatchQty < remainingQuantity;
  const canConfirm = !invalidState && !overRemaining && !zeroOrNegative && !overBatch && Boolean(selectedBatch);
  return { invalidState, overRemaining, zeroOrNegative, overBatch, willBePartial, canConfirm, remainingQuantity, dispatchQty };
}
