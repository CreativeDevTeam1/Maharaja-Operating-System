import type { BlockingErrorKey, ReceiptDraft, SupplierOption } from "./types";
import type { LineDetail } from "./calculations";

const FINANCE_WARNING_THRESHOLD = 25_000;

export function calculateBlockingErrors({
  draft,
  details,
  supplier,
}: {
  draft: ReceiptDraft;
  details: LineDetail[];
  supplier: SupplierOption | undefined;
}): BlockingErrorKey[] {
  const errors = new Set<BlockingErrorKey>();

  if (draft.attachmentError) errors.add("Upload failure");
  if (!draft.locationId) errors.add("Invalid supplier/SKU");
  if (!supplier?.isActive) errors.add("Invalid supplier/SKU");
  if (details.some((item) => !item.sku?.isActive)) errors.add("Invalid supplier/SKU");
  if (details.some((item) => item.quantity <= 0 || !Number.isFinite(item.quantity))) {
    errors.add("Quantity less than or equal to zero");
  }
  if (details.some((item) => item.line.perishable && !item.line.expiryDate)) {
    errors.add("Expiry missing for perishable SKU");
  }
  if (details.some((item) => item.errors.length > 0)) errors.add("Invalid receipt line");

  return Array.from(errors);
}

export function isFinanceWarning(totalValue: number): boolean {
  return totalValue > FINANCE_WARNING_THRESHOLD;
}
