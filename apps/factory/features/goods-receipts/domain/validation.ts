import type { BlockingErrorKey, ReceiptDraft, SupplierOption } from "./types";
import type { LineDetail } from "./calculations";

const FINANCE_WARNING_THRESHOLD = 25_000;

export function calculateBlockingErrors({
  draft,
  details,
  supplier,
  isDuplicateInvoice,
}: {
  draft: ReceiptDraft;
  details: LineDetail[];
  supplier: SupplierOption | undefined;
  isDuplicateInvoice: boolean;
}): BlockingErrorKey[] {
  const errors = new Set<BlockingErrorKey>();

  if (!draft.attachment) errors.add("Missing invoice attachment");
  if (draft.attachmentError) errors.add("Upload failure");
  if (isDuplicateInvoice) errors.add("Duplicate invoice");
  if (!supplier?.isActive) errors.add("Invalid supplier/SKU");
  if (details.some((item) => !item.sku?.isActive)) errors.add("Invalid supplier/SKU");
  if (details.some((item) => item.quantity <= 0 || !Number.isFinite(item.quantity))) {
    errors.add("Quantity less than or equal to zero");
  }
  if (details.some((item) => item.line.perishable && !item.line.expiryDate)) {
    errors.add("Expiry missing for perishable SKU");
  }

  return Array.from(errors);
}

export function isFinanceWarning(totalValue: number): boolean {
  return totalValue > FINANCE_WARNING_THRESHOLD;
}

export function isDuplicateInvoiceNumber(invoiceNumber: string, duplicates: string[]): boolean {
  const normalized = invoiceNumber.trim().toUpperCase();
  return duplicates.includes(normalized);
}
