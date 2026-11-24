import { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { diningApi, type Check } from "./dining-api";
import { menuApi } from "./menu-api";
import type { PrintJob } from "./printing-api";
import { mockTaxStatus, type TaxStatus } from "./tax-api";

/**
 * POS-E6 (MOS-53 / MOS-54): cashier shifts, paying a check, receipts and coupons.
 *
 * DRAFT CONTRACT. The E6 back end does not exist yet; these shapes and routes follow the other POS
 * endpoints (camelCase fields, `...Utc` times, money as numbers, server-calculated totals) and are to
 * be confirmed with the back end. The screens only talk to this file, so a change here is a change in
 * one place.
 *
 * No manager approval step (no PIN, no approver): an action a manager may do (cancelling a receipt,
 * closing a shift with a large difference, a manual discount) is sent straight away by a signed-in
 * user who holds the permission, and the server checks that permission. Users without it don't see
 * the button.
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
  /** How many cancelled receipts gave cash back (a card or wallet refund doesn't touch the drawer). */
  cashRefundReceipts: number;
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
  /** Who closed the shift; a difference over the branch limit can only be closed by a manager. */
  closedByName: string | null;
};

export type CloseShiftInput = {
  countedCash: number;
  /** Needed when counted and expected differ. */
  reason?: string;
  note?: string;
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
  /** A manual discount; only a user with the discount permission (a manager) can send one. */
  manualDiscount: { amount: number; reason: string; note?: string | null } | null;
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
  /** Everything taken off the items: the coupon plus any manual discount. */
  discount: number;
  /** A manager's manual discount, part of `discount`, with its reason code; null when there is none. */
  manualDiscount: { amount: number; reason: string; note?: string | null } | null;
  service: number;
  tax: number;
  rounding: number;
  /** The branch rounding step the bill was rounded to (0 = no rounding), printed next to the rounding line. */
  roundingStep: number;
  /** The bill: items, service and VAT, rounded. */
  total: number;
  tip: number;
  /** total + tip. */
  totalPaid: number;
  change: number;
  payments: ReceiptPayment[];
  status: "Paid" | "Cancelled";
  cancellation: { reason: string; note: string | null; cancelledByName: string; cancelledAtUtc: string } | null;
  copies: number;
  /** POS-8.1 (E8): where the receipt is with the tax authority; the server sends it on its own. */
  taxStatus: TaxStatus;
};

export type CancelReceiptInput = { reason: string; note?: string };

/*
 * MOCK DATA until the E6 endpoints exist. Each call below answers with made-up data in the shapes
 * above, kept in memory (a page reload starts over). The check being paid is the real one
 * (diningApi.get). When the back end lands, each body becomes the real call written beside it,
 * e.g. `currentShift: () => real.get<Shift | null>("/pos/shifts/current")`, and this block goes.
 */
const wait = () => new Promise((r) => setTimeout(r, 300));
const cents = (n: number) => Math.round(n * 100) / 100;
const COUPONS = [
  { code: "WELCOME10", kind: "Percent" as const, value: 10, maxDiscount: 100, minSubtotal: null },
  { code: "SAVE50", kind: "Amount" as const, value: 50, maxDiscount: null, minSubtotal: 300 },
];
/* Today's receipts from the E6 design (R-000452 to R-000457), so the receipt screens have something to show.
 * They belong to the first shift opened; a shift opened after that starts empty. */
const SERVICE = 0.12;
const VAT = 0.14;
const ITEMS = {
  butter: ["Butter chicken", "زبدة فراخ", 220],
  tikka: ["Chicken tikka", "تكا فراخ", 185],
  biryani: ["Chicken biryani", "برياني فراخ", 195],
  naan: ["Garlic naan", "خبز نان بالثوم", 25],
  lassi: ["Mango lassi", "لاسي مانجو", 55],
} as const;
/** The sample shift opened 4 hours ago; its receipts fall between then and now. */
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const SAMPLE_SHIFT_ID = "sample-shift";

function sample(
  n: number,
  ago: number,
  order: { channel: string; number: string; table?: string },
  items: [number, keyof typeof ITEMS][],
  methods: PaymentMethod[],
  extra: { couponCode?: string; tip?: number; cashReceived?: number; cancelled?: { reason: string; ago: number } } = {},
): Receipt {
  const lines: ReceiptLine[] = items.map(([quantity, key]) => {
    const [en, ar, unitPrice] = ITEMS[key];
    return { itemNameEn: en, itemNameAr: ar, sizeNameEn: "", sizeNameAr: "", quantity, unitPrice, total: quantity * unitPrice };
  });
  const subtotal = cents(lines.reduce((s, l) => s + l.total, 0));
  const discount = extra.couponCode ? findCoupon(extra.couponCode, subtotal).discount : 0;
  const net = cents(subtotal - discount);
  const service = order.channel === "DineIn" ? cents(net * SERVICE) : 0;
  const tax = cents((net + service) * VAT);
  const before = cents(net + service + tax);
  const total = cents(Math.round(before * 2) / 2);
  const tip = extra.tip ?? 0;
  const due = cents(total + tip);
  // card or wallet takes half when cash takes the rest, as in the design
  const others = methods.filter((m) => m !== "Cash");
  const share = others.length && methods.includes("Cash") ? Math.round(due / 2) : due;
  const payments: ReceiptPayment[] = others.map((m) => ({ method: m, amount: share, received: null, change: null, reference: m === "Card" ? `A${String(n).slice(-3)}77` : `VF-0${String(n).slice(-3)}11` }));
  const left = cents(due - payments.reduce((s, p) => s + p.amount, 0));
  if (methods.includes("Cash")) {
    const received = extra.cashReceived ?? Math.ceil(left / 50) * 50;
    payments.push({ method: "Cash", amount: left, received, change: cents(received - left), reference: null });
  }
  return {
    id: `sample-${n}`, receiptNumber: `R-000${n}`, taxInvoiceNumber: `EG-BR014-2026-00${n + 4114}`,
    orderId: `sample-order-${order.number}`, orderNumber: order.number, channel: order.channel, table: order.table ?? null,
    waiterName: order.channel === "DineIn" ? "Omar Khaled" : null, cashierName: "Ahmed Samir", shiftId: SAMPLE_SHIFT_ID, issuedAtUtc: minutesAgo(ago),
    lines, subtotal, couponCode: extra.couponCode ?? null, discount, manualDiscount: null, service, tax, rounding: cents(total - before), roundingStep: 0.5, total, tip, totalPaid: due,
    change: cents(payments.reduce((s, p) => s + (p.change ?? 0), 0)), payments,
    status: extra.cancelled ? "Cancelled" : "Paid",
    cancellation: extra.cancelled ? { reason: extra.cancelled.reason, note: null, cancelledByName: "Ahmed Samir", cancelledAtUtc: minutesAgo(extra.cancelled.ago) } : null,
    copies: 1,
    taxStatus: "Sent",
  };
}

const SAMPLES: Receipt[] = [
  sample(457, 12, { channel: "DineIn", number: "1042", table: "7" }, [[1, "butter"], [2, "tikka"], [3, "naan"], [2, "lassi"]], ["Cash"], { couponCode: "WELCOME10", tip: 20, cashReceived: 1000 }),
  sample(456, 45, { channel: "DineIn", number: "1041", table: "1" }, [[1, "biryani"], [1, "tikka"], [2, "lassi"]], ["Card", "Cash"]),
  sample(455, 80, { channel: "DineIn", number: "1040", table: "5" }, [[3, "butter"], [4, "naan"], [3, "lassi"]], ["Cash"]),
  sample(454, 125, { channel: "Delivery", number: "1039" }, [[2, "tikka"]], ["Wallet"]),
  sample(453, 170, { channel: "Takeaway", number: "1038" }, [[1, "biryani"], [2, "naan"]], ["Card"]),
  sample(452, 200, { channel: "DineIn", number: "1036", table: "3" }, [[2, "butter"], [1, "naan"]], ["Cash"], { cancelled: { reason: "duplicate", ago: 190 } }),
];

/** The signed-in user, as the server will know them from the token. */
const me = () => new BrowserSessionStorage().read()?.user ?? { id: "", name: "" };

/** The mock starts mid-day: a shift opened 4 hours ago with 500 EGP, holding the six design receipts. */
const SAMPLE_SHIFT: Shift = {
  id: SAMPLE_SHIFT_ID, drawerName: "Till 1", cashierUserId: "", cashierName: "", status: "Open", openedAtUtc: minutesAgo(240),
  openingCash: 500, expectedCash: 500, totals: { receipts: 0, cancelledReceipts: 0, cashSales: 0, cashTips: 0, cashRefunds: 0, cashRefundReceipts: 0, card: 0, wallet: 0, tips: 0 },
  closedAtUtc: null, countedCash: null, difference: null, differenceReason: null, differenceNote: null, closedByName: null,
};
const mock = { shift: SAMPLE_SHIFT as Shift | null, receipts: [...SAMPLES], next: 458, paid: new Set<string>() };

function shiftWithTotals(shift: Shift): Shift {
  if (shift.status === "Closed") return shift;
  const mine = mock.receipts.filter((r) => r.shiftId === shift.id);
  const paid = mine.filter((r) => r.status === "Paid");
  const cancelled = mine.filter((r) => r.status === "Cancelled");
  const by = (list: Receipt[], method: PaymentMethod) => cents(list.flatMap((r) => r.payments).filter((p) => p.method === method).reduce((s, p) => s + p.amount, 0));
  const cashTips = cents(paid.filter((r) => r.payments.some((p) => p.method === "Cash")).reduce((s, r) => s + r.tip, 0));
  // the sample shift belongs to whoever is signed in
  if (!shift.cashierName) Object.assign(shift, { cashierUserId: me().id, cashierName: me().name });
  const totals: ShiftTotals = {
    receipts: mine.length,
    cancelledReceipts: cancelled.length,
    // cash taken on every receipt, cancelled ones too; what was given back is its own line
    cashSales: cents(by(mine, "Cash") - cashTips),
    cashTips,
    cashRefunds: by(cancelled, "Cash"),
    cashRefundReceipts: cancelled.filter((r) => r.payments.some((p) => p.method === "Cash")).length,
    card: by(paid, "Card"),
    wallet: by(paid, "Wallet"),
    tips: cents(paid.reduce((s, r) => s + r.tip, 0)),
  };
  return { ...shift, totals, expectedCash: cents(shift.openingCash + totals.cashSales + totals.cashTips - totals.cashRefunds) };
}

function findCoupon(code: string, subtotal: number): CouponCheck {
  const typed = code.trim().toUpperCase().replace(/\s/g, "");
  const coupon = COUPONS.find((c) => c.code === typed);
  if (!coupon) throw new ApiError(`There is no coupon ${typed}.`, 404, "COUPON_NOT_FOUND", { code: typed });
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) throw new ApiError(`${typed} needs ${coupon.minSubtotal}.`, 409, "COUPON_MINIMUM_NOT_MET", { code: typed, min: coupon.minSubtotal });
  const amount = coupon.kind === "Percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  return { ...coupon, discount: cents(Math.min(amount, coupon.maxDiscount ?? amount, subtotal)) };
}

/** The receipt as the server would send it, with its tax status from the E8 mock. */
const withTax = (r: Receipt): Receipt => ({ ...r, taxStatus: mockTaxStatus(r) });

function getMockReceipt(id: string) {
  const receipt = mock.receipts.find((r) => r.id === id);
  if (!receipt) throw new ApiError("Not found", 404, "NOT_FOUND");
  return receipt;
}

/**
 * The bill after a coupon or a discount, shown before paying. Service and VAT shrink in step with the
 * items and the total is rounded again to the branch rounding step (settings, 0 = none), the same rule
 * the server uses for the check; the server works it out again when the check is paid.
 */
export function billWithDiscount(check: Check, discount: number, roundingStep: number) {
  const round = (n: number) => Math.round(n * 100) / 100;
  if (!discount) return { subtotal: check.subtotal, discount: 0, service: check.service, tax: check.tax, rounding: check.rounding, total: check.total };
  const factor = check.subtotal ? (check.subtotal - discount) / check.subtotal : 0;
  const service = round(check.service * factor);
  const tax = round(check.tax * factor);
  const before = round(check.subtotal - discount + service + tax);
  const total = roundingStep > 0 ? round(Math.round(before / roundingStep) * roundingStep) : before;
  return { subtotal: check.subtotal, discount, service, tax, rounding: round(total - before), total };
}

/** A printed check waiting to be paid, as the payment screen lists it. */
export type PayableCheck = { orderId: string; number: string; table: string; total: number; waiterName: string };

export const paymentApi = {
  /** null when the signed-in cashier has no open shift. Real: GET /pos/shifts/current */
  currentShift: async (): Promise<Shift | null> => {
    await wait();
    return mock.shift && shiftWithTotals(mock.shift);
  },
  /** Real: POST /pos/shifts { openingCash } */
  openShift: async (openingCash: number): Promise<Shift> => {
    await wait();
    mock.shift = {
      id: crypto.randomUUID(), drawerName: "Till 1", cashierUserId: me().id, cashierName: me().name, status: "Open", openedAtUtc: new Date().toISOString(),
      openingCash, expectedCash: openingCash, totals: { receipts: 0, cancelledReceipts: 0, cashSales: 0, cashTips: 0, cashRefunds: 0, cashRefundReceipts: 0, card: 0, wallet: 0, tips: 0 },
      closedAtUtc: null, countedCash: null, difference: null, differenceReason: null, differenceNote: null, closedByName: null,
    };
    return shiftWithTotals(mock.shift);
  },
  /** Real: POST /pos/shifts/{id}/close */
  closeShift: async (shiftId: string, input: CloseShiftInput): Promise<Shift> => {
    await wait();
    const live = shiftWithTotals(mock.shift!);
    const difference = cents(input.countedCash - live.expectedCash);
    const closed: Shift = { ...live, status: "Closed", closedAtUtc: new Date().toISOString(), countedCash: input.countedCash, difference, differenceReason: input.reason ?? null, differenceNote: input.note ?? null, closedByName: me().name };
    mock.shift = null;
    return closed;
  },

  /**
   * Printed checks on the tables, waiting to be paid. Read from the real floor map (diningApi.map);
   * the mock also hides the checks it has already paid, since the real ones stay Printed until E6 lands.
   */
  payableChecks: async (): Promise<PayableCheck[]> => {
    const map = await diningApi.map();
    return map.tables.flatMap((table) =>
      table.checks
        .filter((c) => c.status === "Printed" && !mock.paid.has(c.orderId))
        .map((c) => ({ orderId: c.orderId, number: c.number, table: table.number, total: c.total, waiterName: c.waiterName })),
    );
  },
  /** True when the mock has already paid this check (the real check shows Paid once E6 lands). */
  isPaid: (orderId: string) => mock.paid.has(orderId),

  /** Real: POST /pos/orders/{id}/coupon-check { code } */
  checkCoupon: async (orderId: string, code: string): Promise<CouponCheck> => {
    const check = await diningApi.get(orderId);
    return findCoupon(code, check.subtotal);
  },
  /** Pays the check in full and issues the receipt; the key makes a retry safe (no double charge). Real: POST /pos/orders/{id}/pay */
  pay: async (orderId: string, input: PayInput, idempotencyKey: string): Promise<Receipt> => {
    void idempotencyKey;
    const [check, settings] = await Promise.all([diningApi.get(orderId), menuApi.getSettings()]);
    await wait();
    if (mock.paid.has(orderId)) throw new ApiError("This check is already paid.", 409, "ORDER_ALREADY_PAID");
    const discount = cents((input.couponCode ? findCoupon(input.couponCode, check.subtotal).discount : 0) + (input.manualDiscount?.amount ?? 0));
    const { service, tax, rounding, total } = billWithDiscount(check, discount, settings.roundingStep);
    const payments: ReceiptPayment[] = input.payments.map((p) => ({
      method: p.method, amount: p.amount, received: p.method === "Cash" ? (p.received ?? p.amount) : null,
      change: p.method === "Cash" ? cents((p.received ?? p.amount) - p.amount) : null, reference: p.reference ?? null,
    }));
    const n = mock.next++;
    const receipt: Receipt = {
      id: crypto.randomUUID(), receiptNumber: `R-${String(n).padStart(6, "0")}`, taxInvoiceNumber: `EG-BR014-2026-${String(n + 4114).padStart(6, "0")}`,
      orderId: check.id, orderNumber: check.number, channel: check.channel, table: check.table, waiterName: check.waiterName, cashierName: me().name,
      shiftId: mock.shift?.id ?? "", issuedAtUtc: new Date().toISOString(),
      lines: check.lines.map((l) => ({ itemNameEn: l.itemNameEn, itemNameAr: l.itemNameAr, sizeNameEn: l.sizeNameEn, sizeNameAr: l.sizeNameAr, quantity: l.quantity, unitPrice: l.unitPrice, total: cents(l.quantity * l.unitPrice) })),
      subtotal: check.subtotal, couponCode: input.couponCode, discount, manualDiscount: input.manualDiscount, service, tax, rounding, roundingStep: settings.roundingStep, total,
      tip: input.tip, totalPaid: cents(total + input.tip), change: cents(payments.reduce((s, p) => s + (p.change ?? 0), 0)), payments,
      status: "Paid", cancellation: null, copies: 1, taxStatus: "Waiting",
    };
    mock.receipts.unshift(receipt);
    mock.paid.add(orderId);
    return withTax(receipt);
  },

  /** Receipts on the current shift, newest first. Real: GET /pos/receipts?shift=current */
  listReceipts: async (): Promise<Receipt[]> => {
    await wait();
    return mock.receipts.filter((r) => r.shiftId === mock.shift?.id).sort((a, b) => b.issuedAtUtc.localeCompare(a.issuedAtUtc)).map(withTax);
  },
  /** Real: GET /pos/receipts/{id} */
  getReceipt: async (id: string): Promise<Receipt> => {
    await wait();
    return withTax(getMockReceipt(id));
  },
  /** Real: POST /pos/receipts/{id}/reprint { reason } */
  reprintReceipt: async (id: string, reason: string): Promise<PrintJob> => {
    void reason;
    await wait();
    const receipt = getMockReceipt(id);
    receipt.copies += 1;
    const at = new Date().toISOString();
    return { id: crypto.randomUUID(), orderId: receipt.orderId, station: "Cashier", printerId: null, status: "Printed", attempts: 1, isCopy: true, copyNumber: receipt.copies - 1, originalJobId: null, createdAtUtc: at, printedAtUtc: at, lastError: null };
  },
  /** Manager only (pos_receipts.cancel). Real: POST /pos/receipts/{id}/cancel */
  cancelReceipt: async (id: string, input: CancelReceiptInput): Promise<Receipt> => {
    await wait();
    const receipt = getMockReceipt(id);
    Object.assign(receipt, { status: "Cancelled", cancellation: { reason: input.reason, note: input.note ?? null, cancelledByName: me().name, cancelledAtUtc: new Date().toISOString() } });
    return withTax(receipt);
  },
};

/**
 * Proposed permissions (back end `pos_*` code -> screen code in permissions.ts):
 * pos_shifts.manage -> payment.shift (open and close own shift)
 * pos_payments.take -> payment.take (take payment on a check)
 * pos_receipts.read -> payment.receipts (list and open receipts)
 * pos_receipts.reprint -> payment.reprint
 * pos_receipts.cancel -> payment.cancel (managers)
 * pos_payments.discount -> payment.discount (managers: manual discount)
 * pos_shifts.close_difference -> payment.shiftDifference (managers: close a shift over the difference limit)
 */
