import { real } from "./branch-api";
import type { PrintJob } from "./printing-api";

/**
 * POS-E6 (MOS-53 / MOS-54): cashier shifts, paying a check, receipts and coupons.
 *
 * DRAFT CONTRACT. The E6 back end does not exist yet; these shapes and routes follow the other POS
 * endpoints (camelCase fields, `...Utc` times, money as numbers, server-calculated totals, manager
 * approval as an `approvalId` from POST /pos/approvals passed to the action) and are to be confirmed
 * with the back end. The screens only talk to this file, so a change here is a change in one place.
 */

export type PaymentMethod = "Cash" | "Card" | "Wallet";

/** What the shift has taken so far; the server works it out from the shift's receipts. */
export type ShiftTotals = {
  receipts: number;
  cancelledReceipts: number;
  /** Cash kept from sales, after change and without tips. */
  cashSales: number;
  /** Tips paid in cash; they sit in the drawer until paid out. */
  cashTips: number;
  /** Cash given back on cancelled receipts. */
  cashRefunds: number;
  card: number;
  wallet: number;
  /** All tips on the shift, whatever the method (POS-6.6 shift tip total). */
  tips: number;
};

/** POS-6.1: one open shift per cashier and drawer. */
export type Shift = {
  id: string;
  drawerName: string;
  cashierUserId: string;
  cashierName: string;
  status: "Open" | "Closed";
  openedAtUtc: string;
  openingCash: number;
  /** Opening cash + cash sales + cash tips - cash refunds. */
  expectedCash: number;
  totals: ShiftTotals;
  closedAtUtc: string | null;
  countedCash: number | null;
  /** countedCash - expectedCash: below 0 is short, above 0 is over. */
  difference: number | null;
  differenceReason: string | null;
  differenceNote: string | null;
  differenceApprovedByName: string | null;
};

export type CloseShiftInput = {
  countedCash: number;
  /** Needed when counted and expected differ. */
  reason?: string;
  note?: string;
  /** Needed when the difference is over the branch limit (manager approval action "shift_difference"). */
  approvalId?: string;
};

/** POS-6.7: a coupon checked against a check, with the discount it would give. */
export type CouponCheck = {
  code: string;
  kind: "Percent" | "Amount";
  value: number;
  maxDiscount: number | null;
  minSubtotal: number | null;
  discount: number;
};

/** One line of the split payment (POS-6.2). Card and wallet can't be more than what is left, so they never give change. */
export type PaymentInput = { method: PaymentMethod; amount: number; received?: number; reference?: string };

export type PayInput = {
  couponCode: string | null;
  /** A manual discount needs a manager (approval action "discount"). */
  discountApprovalId: string | null;
  tip: number;
  payments: PaymentInput[];
};

export type ReceiptLine = {
  itemNameEn: string;
  itemNameAr: string;
  sizeNameEn: string;
  sizeNameAr: string;
  quantity: number;
  unitPrice: number;
  total: number;
};

export type ReceiptPayment = { method: PaymentMethod; amount: number; received: number | null; change: number | null; reference: string | null };

/** POS-6.3 / 6.4: the receipt as the server issued it, with both numbers and every total line. */
export type Receipt = {
  id: string;
  /** The branch's running number; never reused, even when cancelled. */
  receiptNumber: string;
  /** The number the tax authority knows the sale by. */
  taxInvoiceNumber: string;
  orderId: string;
  orderNumber: string;
  channel: string;
  table: string | null;
  waiterName: string | null;
  cashierName: string;
  shiftId: string;
  issuedAtUtc: string;
  lines: ReceiptLine[];
  subtotal: number;
  couponCode: string | null;
  discount: number;
  service: number;
  tax: number;
  rounding: number;
  /** The bill: items, service and VAT, rounded. */
  total: number;
  tip: number;
  /** total + tip. */
  totalPaid: number;
  change: number;
  payments: ReceiptPayment[];
  status: "Paid" | "Cancelled";
  cancellation: { reason: string; note: string | null; cancelledByName: string; approvedByName: string; cancelledAtUtc: string } | null;
  copies: number;
};

export type CancelReceiptInput = { reason: string; note?: string; approvalId: string };

/** Manager approval actions E6 adds next to the existing "void" and "discount". */
export type PaymentApprovalAction = "discount" | "cancel_receipt" | "shift_difference";

export const paymentApi = {
  /** null when the signed-in cashier has no open shift. */
  currentShift: () => real.get<Shift | null>("/pos/shifts/current"),
  openShift: (openingCash: number) => real.post<Shift>("/pos/shifts", { openingCash }),
  closeShift: (shiftId: string, input: CloseShiftInput) => real.post<Shift>(`/pos/shifts/${shiftId}/close`, input),

  checkCoupon: (orderId: string, code: string) => real.post<CouponCheck>(`/pos/orders/${orderId}/coupon-check`, { code }),
  /** Pays the check in full and issues the receipt; the key makes a retry safe (no double charge). */
  pay: (orderId: string, input: PayInput, idempotencyKey: string) => real.post<Receipt>(`/pos/orders/${orderId}/pay`, input, { idempotencyKey }),

  /** Receipts on the current shift, newest first. */
  listReceipts: () => real.get<Receipt[]>("/pos/receipts?shift=current"),
  getReceipt: (id: string) => real.get<Receipt>(`/pos/receipts/${id}`),
  reprintReceipt: (id: string, reason: string) => real.post<PrintJob>(`/pos/receipts/${id}/reprint`, { reason }),
  cancelReceipt: (id: string, input: CancelReceiptInput) => real.post<Receipt>(`/pos/receipts/${id}/cancel`, input),

  /** Same endpoint as the other approvals; returns the id the action needs. */
  requestApproval: (action: PaymentApprovalAction, targetEntityType: "Order" | "Receipt" | "Shift", targetEntityId: string, reason: string, approverUsername: string, pin: string) =>
    real.post<{ approvalId: string; approvedByName: string }>("/pos/approvals", { action, reason, approverUsername, pin, targetEntityType, targetEntityId }),
};

/**
 * Proposed permissions (back end `pos_*` code -> screen code in permissions.ts):
 * pos_shifts.manage -> payment.shift (open and close own shift)
 * pos_payments.take -> payment.take (take payment on a check)
 * pos_receipts.read -> payment.receipts (list and open receipts)
 * pos_receipts.reprint -> payment.reprint
 * pos_receipts.cancel -> payment.cancel (still needs a manager approval)
 * pos_approvals.grant (existing) -> approval.grant
 */
