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
