/**
 * Backend request summaries are composed English sentences, e.g.
 * `"Inventory adjustment: ADJ-2026-00002 / COUNT_VARIANCE"`.
 *
 * Printing them verbatim leaves English rows on Arabic screens, so screens pull
 * the document number and the reason code out of the sentence and rebuild the
 * label from the catalogue instead.
 */

export const reasonCodeKeys: Record<string, string> = {
  SPOILAGE: "reasonCode.spoilage",
  COUNT_VARIANCE: "reasonCode.countVariance",
  EXPIRY: "reasonCode.expiry",
  THEFT: "reasonCode.theft",
  OTHER: "reasonCode.other",
};

/**
 * Every workflow status the backend emits, in one place.
 *
 * The lifecycle constants live on the API side (`KitchenRequest.Statuses` /
 * `BranchRequest.Statuses`); batch and voucher states share the same catalogue.
 * Screens that keep a private, partial copy silently collapse the states they
 * forgot — a `CLOSED` request rendering as a draft is what this map prevents.
 */
export const workflowStatusKeys: Record<string, string> = {
  DRAFT: "workflowStatus.draft",
  SUBMITTED: "workflowStatus.submitted",
  APPROVED_FULL: "workflowStatus.approvedFull",
  APPROVED_PARTIAL: "workflowStatus.approvedPartial",
  APPROVED: "workflowStatus.approved",
  REJECTED: "workflowStatus.rejected",
  DISPATCHED: "workflowStatus.dispatched",
  RECEIVED: "workflowStatus.received",
  CLOSED: "workflowStatus.closed",
  DISCREPANCY_REVIEW: "workflowStatus.discrepancyReview",
  PENDING: "workflowStatus.pending",
  VOIDED: "workflowStatus.voided",
  ACTIVE: "workflowStatus.active",
  EXPIRED: "workflowStatus.expired",
  DEPLETED: "workflowStatus.depleted",
};

/** Catalogue key for a backend workflow status, or null when unrecognized. */
export function workflowStatusKey(value: string | null | undefined): string | null {
  if (!value) return null;
  return workflowStatusKeys[value.trim().toUpperCase().replaceAll(" ", "_")] ?? null;
}

const requestTypeKeys: Record<string, string> = {
  kitchenrequest: "requestType.kitchenRequest",
  branchrequest: "requestType.branchRequest",
  inventoryadjustment: "requestType.inventoryAdjustment",
  employeeconsumption: "requestType.employeeConsumption",
  goodsreceipt: "requestType.goodsReceipt",
};

/** Catalogue key for a backend request type, in either casing convention. */
export function requestTypeKey(value: string): string {
  return requestTypeKeys[value.replaceAll("_", "").toLowerCase()] ?? "requestType.unknown";
}

/** Catalogue key for an adjustment reason code, or null when unrecognized. */
export function reasonCodeKey(value: string | null | undefined): string | null {
  if (!value) return null;
  return reasonCodeKeys[value.trim().toUpperCase()] ?? null;
}

export type ParsedSummary = {
  /** The document number, e.g. `ADJ-2026-00002`. */
  reference: string;
  /** Catalogue key for the trailing reason code, when the summary carries one. */
  reasonKey: string | null;
};

export function parseSummary(summary: string): ParsedSummary {
  const match = /^[^:]*:\s*([^/]+?)\s*(?:\/\s*([A-Z][A-Z_]*))?$/.exec(summary.trim());
  if (!match) return { reference: summary.trim(), reasonKey: null };
  return { reference: match[1].trim(), reasonKey: reasonCodeKey(match[2]) };
}
