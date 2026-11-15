"use client";

import * as React from "react";
import { InputOTP, InputOTPGroup, InputOTPSlot, Label } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import type { Receipt as ReceiptRecord } from "@/lib/payment-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { pick, type Text } from "../kitchen/_parts";

/* ------------------------------------------------------------------ */
/* POS-E6 shared parts: the demo bill, its totals, coupons, the        */
/* manager PIN and the printed receipt. Demo data only; the screens   */
/* are not connected to each other or to the branch API.              */
/* ------------------------------------------------------------------ */

export { pick };
export type { Text };

export const SERVICE_PERCENT = 12;
export const VAT_PERCENT = 14;
/** The bill (not the tip) is rounded to the nearest 0.50 EGP; the difference prints as its own line. */
export const ROUNDING_STEP = 0.5;

export type BillLine = { qty: number; name: Text; unitPrice: number };

/** Dine-in order #1042 at table 7, the same order the kitchen screens use. */
export const BILL = {
  order: "1042",
  table: "7",
  waiter: { en: "Omar Khaled", ar: "عمر خالد" } satisfies Text,
  cashier: { en: "Ahmed Samir", ar: "أحمد سمير" } satisfies Text,
  lines: [
    { qty: 1, name: { en: "Butter chicken", ar: "زبدة فراخ" }, unitPrice: 220 },
    { qty: 2, name: { en: "Chicken tikka", ar: "تكا فراخ" }, unitPrice: 185 },
    { qty: 3, name: { en: "Garlic naan", ar: "خبز نان بالثوم" }, unitPrice: 25 },
    { qty: 2, name: { en: "Mango lassi", ar: "لاسي مانجو" }, unitPrice: 55 },
  ] satisfies BillLine[],
};

/** Coupons the branch has set up. A bill takes one coupon; it comes off the items before service and VAT. */
export type Coupon = { code: string; kind: "percent" | "amount"; value: number; max?: number; minSubtotal?: number };
export const COUPONS: Coupon[] = [
  { code: "WELCOME10", kind: "percent", value: 10, max: 100 },
  { code: "SAVE50", kind: "amount", value: 50, minSubtotal: 300 },
];

export const cents = (n: number) => Math.round(n * 100) / 100;

export function couponDiscount(coupon: Coupon, subtotal: number) {
  const raw = coupon.kind === "percent" ? (subtotal * coupon.value) / 100 : coupon.value;
  return cents(Math.min(raw, coupon.max ?? raw, subtotal));
}

/** Finds a typed code (any case, spaces ignored) and checks it can be used on this bill. */
export function checkCoupon(raw: string, subtotal: number): { coupon: Coupon } | { error: string; params?: Record<string, string | number> } {
  const code = raw.trim().toUpperCase().replace(/\s/g, "");
  if (!code) return { error: "payment.coupon.empty" };
  const coupon = COUPONS.find((c) => c.code === code);
  if (!coupon) return { error: "payment.coupon.unknown", params: { code } };
  if (coupon.minSubtotal && subtotal < coupon.minSubtotal) return { error: "payment.coupon.minimum", params: { code, min: coupon.minSubtotal } };
  return { coupon };
}

export type Totals = {
  subtotal: number;
  discount: number;
  service: number;
  vat: number;
  /** The bill before rounding, to show where the rounding line comes from. */
  beforeRounding: number;
  rounding: number;
  /** What the order costs: items, service and VAT, rounded. */
  bill: number;
  tip: number;
  /** What the guest pays: the bill plus the tip. */
  due: number;
};

/**
 * Discount off the items, then service on what is left (dine-in only), then VAT on items and service, then rounding.
 * The tip is added last and is not taxed.
 */
export function billTotals(lines: BillLine[], coupon: Coupon | null, tip: number, withService = true): Totals {
  const subtotal = cents(lines.reduce((s, l) => s + l.qty * l.unitPrice, 0));
  const discount = coupon ? couponDiscount(coupon, subtotal) : 0;
  const net = cents(subtotal - discount);
  const service = withService ? cents((net * SERVICE_PERCENT) / 100) : 0;
  const vat = cents(((net + service) * VAT_PERCENT) / 100);
  const beforeRounding = cents(net + service + vat);
  const bill = cents(Math.round(beforeRounding / ROUNDING_STEP) * ROUNDING_STEP);
  return { subtotal, discount, service, vat, beforeRounding, rounding: cents(bill - beforeRounding), bill, tip: cents(tip), due: cents(bill + tip) };
}

/** Money in the screen's language: "EGP 890.50" in English, "890.50 ج.م." in Arabic, Latin digits in both. */
export function useMoney() {
  const { language } = usePosTranslation();
  const format = React.useMemo(
    () => new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP" }),
    [language],
  );
  return (n: number) => format.format(n);
}

/** Parses a typed amount ("1,000", "250.5"); null when it isn't a number of 0 or more with at most 2 decimals. */
export function parseAmount(raw: string): number | null {
  const v = raw.replace(/,/g, "").trim();
  if (!/^\d+(\.\d{1,2})?$/.test(v)) return null;
  return Number(v);
}

/* ------------------------------ manager PIN ------------------------------ */

export const MAX_TRIES = 5;
// demo: the branch manager, found by her PIN alone (PIN 1234), the same as on the kitchen screens.
// The real branch looks the PIN up on the server, which also counts wrong tries.
export const DEMO_MANAGER = { pin: "1234", name: { en: "Mona Kamal", ar: "منى كمال" } satisfies Text };

/** Wrong tries for the whole screen, so closing and reopening a dialog does not reset them. */
export function usePinTries() {
  const [wrong, setWrong] = React.useState(0);
  return { wrong, miss: () => setWrong((w) => w + 1) };
}
export type PinTries = ReturnType<typeof usePinTries>;

export function useManagerApproval(tries: PinTries) {
  const { t } = usePosTranslation();
  const [pin, setPin] = React.useState("");
  const locked = tries.wrong >= MAX_TRIES;
  function check(): { name: Text } | { error: string } {
    if (locked) return { error: t("approval.lockedOut") };
    if (pin.length < 4) return { error: t("approval.needPin") };
    if (pin !== DEMO_MANAGER.pin) {
      const wrong = tries.wrong + 1;
      tries.miss();
      setPin("");
      return { error: wrong >= MAX_TRIES ? t("approval.lockedOut") : t("approval.wrongPin", { left: MAX_TRIES - wrong }) };
    }
    return { name: DEMO_MANAGER.name };
  }
  return { pin, setPin, locked, check };
}

export function ManagerPinField({ note, pin, locked, onChange }: { note: string; pin: string; locked: boolean; onChange: (pin: string) => void }) {
  const { t } = usePosTranslation();
  return (
    <div className="space-y-2">
      <p className="text-xs font-medium">{note}</p>
      <Label>{t("approval.pin")}</Label>
      <div className="flex">
        <div dir="ltr">
          <InputOTP maxLength={4} inputMode="numeric" value={pin} disabled={locked} onChange={onChange} aria-label={t("approval.pin")}>
            <InputOTPGroup>
              {[0, 1, 2, 3].map((i) => (
                <InputOTPSlot key={i} index={i} className="size-11 text-base [-webkit-text-security:disc]" />
              ))}
            </InputOTPGroup>
          </InputOTP>
        </div>
      </div>
    </div>
  );
}

/* -------------------------------- receipt -------------------------------- */

export type PaymentMethod = "cash" | "card" | "wallet";
export type Payment = { method: PaymentMethod; amount: number; received?: number; ref?: string };

/** Where the order came from. Service is charged on dine-in only. */
export type ReceiptOrder = { type: "DineIn" | "Takeaway" | "Delivery"; number: string; table?: string };

export type ReceiptData = {
  /** The order and its lines; the demo dine-in order #1042 when left out. */
  order?: ReceiptOrder;
  lines?: BillLine[];
  receiptNo: string;
  invoiceNo: string;
  time: string;
  coupon: string | null;
  tip: number;
  payments: Payment[];
  copy?: { n: number; by: Text; time: string };
  cancelled?: { reason: string; note?: string; by: Text; approvedBy: Text; time: string };
};

/** The totals a receipt was paid against. */
export function receiptTotals(data: ReceiptData) {
  const coupon = data.coupon ? (COUPONS.find((c) => c.code === data.coupon) ?? null) : null;
  return { coupon, totals: billTotals(data.lines ?? BILL.lines, coupon, data.tip, (data.order?.type ?? "DineIn") === "DineIn") };
}

/** The receipt the payment demo ends on: WELCOME10, a 20 EGP tip, paid with a 1,000 note. */
export const SAMPLE_RECEIPT: ReceiptData = {
  receiptNo: "R-000457",
  invoiceNo: "EG-BR014-2026-004571",
  time: "12/11/2026 14:32",
  coupon: "WELCOME10",
  tip: 20,
  payments: [{ method: "cash", amount: 910.5, received: 1000 }],
};

/** Carries a receipt from the payment screen to the receipt screen in the link (demo only). */
export const encodeReceipt = (r: ReceiptData) => btoa(encodeURIComponent(JSON.stringify(r)));
export function decodeReceipt(raw: string | null): ReceiptData | null {
  if (!raw) return null;
  try {
    return JSON.parse(decodeURIComponent(atob(raw))) as ReceiptData;
  } catch {
    return null;
  }
}

/** A reprint, printed as a COPY band at the top of the receipt. */
export type ReceiptCopy = { n: number; by: string; time: string };

/** "14:32", 24-hour like the printed receipt, the same in both languages. */
export function useClock() {
  return (iso: string) => new Date(iso).toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" });
}

/**
 * The guest receipt as it comes out of an 80 mm printer: black on white whatever the screen theme.
 * The receipt number and the tax invoice number sit together near the top, each with its own label.
 * Every amount is the server's; the receipt only prints it.
 */
export function Receipt({ receipt, copy, className }: { receipt: ReceiptRecord; copy?: ReceiptCopy | null; className?: string }) {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  const ar = language === "ar";
  const net = cents(receipt.subtotal - receipt.discount);
  // the rates are printed next to their lines; worked out from the amounts so they always match them
  const serviceRate = net ? Math.round((receipt.service / net) * 100) : 0;
  const vatRate = net + receipt.service ? Math.round((receipt.tax / (net + receipt.service)) * 100) : 0;
  const issued = new Date(receipt.issuedAtUtc).toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", "");
  const row = (label: string, value: string, strong = false) => (
    <div className={cn("flex justify-between gap-3", strong ? "text-base font-black" : "text-sm")}>
      <span>{label}</span>
      <span dir="ltr">{value}</span>
    </div>
  );
  return (
    <div aria-label={t("payment.receipt.label")} className={cn("w-80 shrink-0 rounded-md bg-white p-4 font-sans text-black shadow-md ring-1 ring-black/10", className)}>
      {receipt.cancellation ? (
        <div className="mb-3 rounded border-2 border-black py-1 text-center">
          <p className="text-xl font-black tracking-widest">{t("payment.receipt.cancelled")}</p>
          <p className="text-xs font-semibold">
            {t("payment.receipt.cancelledBy", { reason: t(`payment.receipts.reason.${receipt.cancellation.reason}`), name: receipt.cancellation.cancelledByName, time: clock(receipt.cancellation.cancelledAtUtc) })}
          </p>
        </div>
      ) : null}
      {copy ? (
        <div className="mb-3 rounded border-2 border-black py-1 text-center">
          <p className="text-xl font-black tracking-widest">{t("payment.receipt.copy")}</p>
          <p className="text-xs font-semibold">{t("payment.receipt.copyBy", { n: copy.n, name: copy.by, time: copy.time })}</p>
        </div>
      ) : null}
      <p className="text-center text-lg font-black">{t("payment.receipt.brand")}</p>
      <p className="text-center text-xs">{t("payment.receipt.branch")}</p>
      <p className="text-center text-xs">{t("payment.receipt.taxReg")}</p>
      {/* POS-6.3: both numbers, each with its own label, set apart from the rest */}
      <div className="mt-3 space-y-1 border-y-2 border-dashed border-black py-2">
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs">{t("payment.receipt.receiptNo")}</span>
          <span dir="ltr" className="text-base font-black">{receipt.receiptNumber}</span>
        </div>
        <div className="flex items-baseline justify-between gap-2">
          <span className="text-xs">{t("payment.receipt.invoiceNo")}</span>
          <span dir="ltr" className="text-sm font-black">{receipt.taxInvoiceNumber}</span>
        </div>
      </div>
      <div className="mt-2 space-y-0.5 text-xs">
        <p>{receipt.channel === "DineIn" ? t("payment.receipt.order", { number: receipt.orderNumber, table: receipt.table ?? "" }) : t(`payment.receipt.order${receipt.channel}`, { number: receipt.orderNumber })}</p>
        <p>
          {receipt.waiterName
            ? t("payment.receipt.staff", { waiter: receipt.waiterName, cashier: receipt.cashierName })
            : t("payment.receipt.cashierOnly", { cashier: receipt.cashierName })}
        </p>
        <p dir="ltr" className="text-start rtl:text-end">{issued}</p>
      </div>
      <ul className="mt-3 space-y-1.5 border-t border-black pt-2">
        {receipt.lines.map((l, i) => {
          const size = ar ? l.sizeNameAr : l.sizeNameEn;
          return (
            <li key={i} className="flex justify-between gap-3 text-sm">
              <span>
                <span dir="ltr" className="inline-block min-w-7 font-bold">{l.quantity}×</span> {ar ? l.itemNameAr : l.itemNameEn}
                {size ? ` · ${size}` : ""}
              </span>
              <span dir="ltr">{money(l.total)}</span>
            </li>
          );
        })}
      </ul>
      <div className="mt-3 space-y-1 border-t border-black pt-2">
        {row(t("payment.receipt.subtotal"), money(receipt.subtotal))}
        {receipt.couponCode ? row(t("payment.receipt.coupon", { code: receipt.couponCode }), money(-cents(receipt.discount - (receipt.manualDiscount?.amount ?? 0)))) : null}
        {receipt.manualDiscount ? row(t("payment.receipt.manualDiscount", { reason: t(`approval.reason.${receipt.manualDiscount.reason}`) }), money(-receipt.manualDiscount.amount)) : null}
        {receipt.service ? row(t("payment.receipt.service", { rate: serviceRate }), money(receipt.service)) : null}
        {row(t("payment.receipt.vat", { rate: vatRate }), money(receipt.tax))}
        {/* POS-6.4: rounding is its own line, with the rule it follows */}
        {receipt.rounding !== 0 ? row(t("payment.receipt.rounding", { step: money(receipt.roundingStep) }), money(receipt.rounding)) : null}
        {row(t("payment.receipt.total"), money(receipt.total), true)}
        {receipt.tip > 0 ? row(t("payment.receipt.tip"), money(receipt.tip)) : null}
        {receipt.tip > 0 ? row(t("payment.receipt.totalPaid"), money(receipt.totalPaid), true) : null}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2">
        {receipt.payments.map((p, i) => (
          <div key={i}>
            {row(t(`payment.method.${p.method.toLowerCase()}`), money(p.received ?? p.amount))}
            {p.reference ? <p className="text-xs">{t("payment.receipt.ref", { ref: p.reference })}</p> : null}
          </div>
        ))}
        {receipt.change > 0 ? row(t("payment.receipt.change"), money(receipt.change), true) : null}
      </div>
      <p className="mt-4 text-center text-xs">{t("payment.receipt.thanks")}</p>
    </div>
  );
}

/* ----------------------------- today's receipts ----------------------------- */

const L = (en: string, ar: string): Text => ({ en, ar });
const ITEM = {
  butter: { name: L("Butter chicken", "زبدة فراخ"), unitPrice: 220 },
  tikka: { name: L("Chicken tikka", "تكا فراخ"), unitPrice: 185 },
  biryani: { name: L("Chicken biryani", "برياني فراخ"), unitPrice: 195 },
  naan: { name: L("Garlic naan", "خبز نان بالثوم"), unitPrice: 25 },
  lassi: { name: L("Mango lassi", "لاسي مانجو"), unitPrice: 55 },
};
const line = (qty: number, item: keyof typeof ITEM): BillLine => ({ qty, ...ITEM[item] });

/** Builds a demo receipt and pays it in full with the given methods (cash takes whatever the others leave). */
function demo(receiptNo: string, time: string, order: ReceiptOrder, lines: BillLine[], methods: PaymentMethod[], extra: Partial<ReceiptData> = {}): ReceiptData {
  const draft: ReceiptData = { receiptNo, invoiceNo: `EG-BR014-2026-${String(4571 - (457 - Number(receiptNo.slice(-3)))).padStart(6, "0")}`, time: `12/11/2026 ${time}`, order, lines, coupon: null, tip: 0, payments: [], ...extra };
  const due = receiptTotals(draft).totals.due;
  const others = methods.filter((m) => m !== "cash");
  const share = others.length && methods.includes("cash") ? cents(Math.round(due / 2)) : due;
  const payments: Payment[] = others.map((m) => ({ method: m, amount: share, ref: m === "card" ? `A${receiptNo.slice(-3)}77` : `VF-${receiptNo.slice(-4)}11` }));
  const left = cents(due - payments.reduce((s, p) => s + p.amount, 0));
  if (methods.includes("cash")) payments.push({ method: "cash", amount: left, received: Math.ceil(left / 50) * 50 });
  return { ...draft, payments };
}

/** Today's receipts on the open shift; the shift screen counts its cash from the same list. */
export const TODAY_RECEIPTS: ReceiptData[] = [
  demo("R-000452", "08:41", { type: "DineIn", number: "1036", table: "3" }, [line(2, "butter"), line(1, "naan")], ["cash"], {
    cancelled: { reason: "payment.receipts.reason.duplicate", by: BILL.cashier, approvedBy: L("Mona Kamal", "منى كمال"), time: "09:05" },
  }),
  demo("R-000453", "09:12", { type: "Takeaway", number: "1038" }, [line(1, "biryani"), line(2, "naan")], ["card"]),
  demo("R-000454", "10:30", { type: "Delivery", number: "1039" }, [line(2, "tikka")], ["wallet"]),
  demo("R-000455", "12:05", { type: "DineIn", number: "1040", table: "5" }, [line(3, "butter"), line(4, "naan"), line(3, "lassi")], ["cash"]),
  demo("R-000456", "13:20", { type: "DineIn", number: "1041", table: "1" }, [line(1, "biryani"), line(1, "tikka"), line(2, "lassi")], ["card", "cash"]),
  { ...SAMPLE_RECEIPT, order: { type: "DineIn", number: BILL.order, table: BILL.table } },
];

/** The shift's money, worked out from today's receipts so the shift and the receipts list always agree. */
export function shiftTotals(receipts: ReceiptData[]) {
  const sum = (list: ReceiptData[], method: PaymentMethod) => cents(list.flatMap((x) => x.payments).filter((x) => x.method === method).reduce((s, x) => s + x.amount, 0));
  const live = receipts.filter((x) => !x.cancelled);
  const cancelled = receipts.filter((x) => x.cancelled);
  // a tip paid with cash sits in the drawer; it is shown on its own line
  const cashTips = cents(live.filter((x) => x.payments.some((y) => y.method === "cash")).reduce((s, x) => s + x.tip, 0));
  return {
    receipts: receipts.length,
    cancelled: cancelled.length,
    cashSales: cents(sum(receipts, "cash") - cashTips),
    cashTips,
    cashRefunds: sum(cancelled, "cash"),
    card: sum(live, "card"),
    wallet: sum(live, "wallet"),
  };
}
