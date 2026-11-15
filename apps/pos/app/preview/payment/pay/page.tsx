"use client";

import * as React from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { BadgePercent, Banknote, CheckCircle2, ChevronRight, CreditCard, ReceiptText, Smartphone, TicketPercent, Wallet, X } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  EmptyState,
  ErrorState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { diningApi, type Check } from "@/lib/dining-api";
import { menuApi } from "@/lib/menu-api";
import { billWithDiscount, paymentApi, type CouponCheck, type PayableCheck, type Receipt as ReceiptRecord, type Shift } from "@/lib/payment-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { cents, parseAmount, useMoney, type Payment, type PaymentMethod } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.2 Payment, 6.4 rounding, 6.6 tips, 6.7 coupons. The bill can  */
/* be split across methods; cash shows the change due in large type.   */
/* The cashier picks a printed check first (?order=). Data from        */
/* paymentApi (mock until the E6 endpoints exist).                     */
/* ------------------------------------------------------------------ */

const METHODS: { id: PaymentMethod; icon: React.ElementType }[] = [
  { id: "cash", icon: Banknote },
  { id: "card", icon: CreditCard },
  { id: "wallet", icon: Smartphone },
];
type TipChoice = "none" | "5" | "10" | "custom";

/** The exact amount, then round-ups the guest is likely to hand over. */
function cashSuggestions(remaining: number) {
  const out = new Set<number>([remaining]);
  for (const step of [50, 100, 200]) out.add(Math.ceil(remaining / step) * step);
  for (const note of [500, 1000]) if (note > remaining) out.add(note);
  return [...out].filter((v) => v >= remaining).sort((a, b) => a - b).slice(0, 5);
}

const isRef = (v: string) => /^[A-Z0-9-]{4,20}$/.test(v);

function Row({ label, value, strong, muted }: { label: string; value: string; strong?: boolean; muted?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong ? "text-base font-bold" : "text-sm", muted && "text-muted-foreground")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** The same reasons as the order discount (approval-dialog), so a discount reads the same everywhere. */
const DISCOUNT_REASONS = ["customerChange", "kitchenError", "wrongEntry", "goodwill", "other"] as const;

/** The screen's lower-case method to the API's. */
const apiMethod = (m: PaymentMethod) => (m === "cash" ? "Cash" : m === "card" ? "Card" : "Wallet");

/** No order picked yet: the printed checks waiting to be paid, or why there are none. */
function PickCheck() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const [state, setState] = React.useState<{ shift: Shift | null; checks: PayableCheck[] } | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const load = React.useCallback(() => {
    setLoadError(false);
    setState(undefined);
    Promise.all([paymentApi.currentShift(), paymentApi.payableChecks()]).then(([shift, checks]) => setState({ shift, checks }), () => setLoadError(true));
  }, []);
  React.useEffect(load, [load]);

  if (loadError) return <ErrorState className="rounded-xl border bg-card p-10" title={t("payment.pay.errorTitle")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={load} />;
  if (!state) {
    return (
      <div className="max-w-2xl space-y-2" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {Array.from({ length: 4 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      </div>
    );
  }
  // every payment belongs to a shift, so the cashier opens one first
  if (!state.shift) {
    return (
      <EmptyState
        className="rounded-xl border bg-card p-10"
        icon={Wallet}
        title={t("payment.pay.noShiftTitle")}
        description={t("payment.pay.noShiftDesc")}
        action={
          <Button asChild className={touch.comfortable}>
            <Link href="/preview/payment/shift">{t("payment.shift.open")}</Link>
          </Button>
        }
      />
    );
  }
  if (state.checks.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={ReceiptText} title={t("payment.pay.emptyTitle")} description={t("payment.pay.emptyDesc")} />;
  return (
    <div className="max-w-2xl space-y-3">
      <p className="text-sm font-semibold">{t("payment.pay.pickTitle")}</p>
      <ul className="space-y-2">
        {state.checks.map((c) => (
          <li key={c.orderId}>
            <Link
              href={`/preview/payment/pay?order=${encodeURIComponent(c.orderId)}`}
              className="flex min-h-16 w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 transition-colors hover:border-primary"
            >
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold">{t("payment.pay.billTitle", { number: c.number, table: c.table })}</p>
                <p className="truncate text-xs text-muted-foreground">{t("payment.pay.billBy", { waiter: c.waiterName })}</p>
              </div>
              <span className="text-sm font-bold">{money(c.total)}</span>
              <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PayScreen() {
  const orderId = useSearchParams().get("order");
  return orderId ? <PayCheck key={orderId} orderId={orderId} /> : <PickCheck />;
}

function PayCheck({ orderId }: { orderId: string }) {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  /** undefined while loading; the rounding step comes from the branch settings. */
  const [loaded, setLoaded] = React.useState<{ check: Check; roundingStep: number } | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const [coupon, setCoupon] = React.useState<CouponCheck | null>(null);
  const [code, setCode] = React.useState("");
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [checking, setChecking] = React.useState(false);
  /** POS-6.7: a manager's manual discount, taken off the items like a coupon. */
  const [manual, setManual] = React.useState<{ amount: number; reason: string; note: string | null } | null>(null);
  const [discounting, setDiscounting] = React.useState(false);
  const [discountRaw, setDiscountRaw] = React.useState("");
  const [discountReason, setDiscountReason] = React.useState("");
  const [discountNote, setDiscountNote] = React.useState("");
  const [discountError, setDiscountError] = React.useState<string | null>(null);
  const [tipChoice, setTipChoice] = React.useState<TipChoice>("none");
  const [tipRaw, setTipRaw] = React.useState("");
  const [payments, setPayments] = React.useState<Payment[]>([]);
  const [method, setMethod] = React.useState<PaymentMethod | null>(null);
  const [cashRaw, setCashRaw] = React.useState("");
  const [amountRaw, setAmountRaw] = React.useState("");
  const [ref, setRef] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);
  const [receipt, setReceipt] = React.useState<ReceiptRecord | null>(null);
  const [issuing, setIssuing] = React.useState(false);
  const [issueError, setIssueError] = React.useState<string | null>(null);
  // one key per set of payments, so a retry after a dropped connection never charges twice
  const payKey = React.useRef(crypto.randomUUID());

  const load = React.useCallback(() => {
    setLoadError(false);
    setLoaded(undefined);
    Promise.all([diningApi.get(orderId), menuApi.getSettings()]).then(([check, settings]) => setLoaded({ check, roundingStep: settings.roundingStep }), () => setLoadError(true));
  }, [orderId]);
  React.useEffect(load, [load]);

  if (loadError) return <ErrorState className="rounded-xl border bg-card p-10" title={t("payment.pay.errorTitle")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={load} />;
  if (!loaded) {
    return (
      <div className="grid gap-5 lg:grid-cols-2" aria-busy="true" aria-label={t("state.loadingLabel")}>
        <Skeleton className="h-96 w-full rounded-xl" />
        <Skeleton className="h-96 w-full rounded-xl" />
      </div>
    );
  }
  const bill = loaded.check;
  const roundingStep = loaded.roundingStep;
  const backToList = (
    <Button asChild variant="outline" className={touch.comfortable}>
      <Link href="/preview/payment/pay">{t("payment.pay.otherCheck")}</Link>
    </Button>
  );
  // only a printed check is paid; a paid one is never paid again
  if (!receipt && (bill.status === "Paid" || paymentApi.isPaid(bill.id))) {
    return <EmptyState className="rounded-xl border bg-card p-10" icon={CheckCircle2} title={t("payment.pay.alreadyPaid")} description={t("payment.pay.alreadyPaidDesc")} action={backToList} />;
  }
  if (!receipt && bill.status !== "Printed") {
    return <EmptyState className="rounded-xl border bg-card p-10" icon={ReceiptText} title={t("payment.pay.notPrinted")} description={t("payment.pay.emptyDesc")} action={backToList} />;
  }

  const base = billWithDiscount(bill, cents((coupon?.discount ?? 0) + (manual?.amount ?? 0)), roundingStep);
  /** What a manual discount can still take off: the items, less the coupon. */
  const discountRoom = cents(bill.subtotal - (coupon?.discount ?? 0));
  // a percentage tip is rounded to the whole pound
  const tip = tipChoice === "none" ? 0 : tipChoice === "custom" ? (parseAmount(tipRaw) ?? 0) : Math.round((base.total * Number(tipChoice)) / 100);
  const tipError = tipChoice === "custom" && tipRaw.trim() && parseAmount(tipRaw) === null ? t("payment.pay.badAmount") : tip > base.total ? t("payment.pay.tipTooBig") : null;
  const tipTaken = tipError ? 0 : cents(tip);
  const due = cents(base.total + tipTaken);
  const paid = cents(payments.reduce((s, p) => s + p.amount, 0));
  const remaining = cents(due - paid);
  const change = cents(payments.reduce((s, p) => s + (p.received ? p.received - p.amount : 0), 0));
  const done = receipt !== null;
  // once money is taken the amount it was taken against must not move
  const locked = payments.length > 0;
  const net = cents(base.subtotal - base.discount);
  const serviceRate = net ? Math.round((base.service / net) * 100) : 0;
  const itemRates = [...new Set(bill.lines.map((l) => l.taxRatePercent))];
  const vatRate = itemRates.length === 1 ? itemRates[0] : net + base.service ? Math.round((base.tax / (net + base.service)) * 100) : 0;
  const lineName = (l: Check["lines"][number]) => {
    const size = language === "ar" ? l.sizeNameAr : l.sizeNameEn;
    return `${language === "ar" ? l.itemNameAr : l.itemNameEn}${size ? ` · ${size}` : ""}`;
  };

  async function applyCoupon() {
    const typed = code.trim().toUpperCase().replace(/\s/g, "");
    if (!typed) return setCouponError(t("payment.coupon.empty"));
    setChecking(true);
    try {
      const checked = await paymentApi.checkCoupon(bill.id, typed);
      if (manual && checked.discount + manual.amount >= bill.subtotal) {
        setCouponError(t("payment.pay.discountTooBig", { amount: money(bill.subtotal) }));
        return;
      }
      setCoupon(checked);
      setCode("");
      setCouponError(null);
    } catch (e) {
      const details = (e instanceof ApiError ? e.details : undefined) as Record<string, string | number> | undefined;
      if (e instanceof ApiError && e.code === "COUPON_NOT_FOUND") setCouponError(t("payment.coupon.unknown", { code: typed }));
      else if (e instanceof ApiError && e.code === "COUPON_MINIMUM_NOT_MET") setCouponError(t("payment.coupon.minimum", { code: typed, min: details?.min ?? "" }));
      else setCouponError(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setChecking(false);
    }
  }

  /** Sends the payments once they cover the bill; the server issues the receipt. */
  async function issue(list: Payment[]) {
    setIssuing(true);
    setIssueError(null);
    try {
      const issued = await paymentApi.pay(
        bill.id,
        {
          couponCode: coupon?.code ?? null,
          manualDiscount: manual,
          tip: tipTaken,
          payments: list.map((p) => ({ method: apiMethod(p.method), amount: p.amount, received: p.received, reference: p.ref })),
        },
        payKey.current,
      );
      setReceipt(issued);
    } catch (e) {
      setIssueError(e instanceof ApiError && e.code === "ORDER_ALREADY_PAID" ? t("payment.pay.alreadyPaid") : e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setIssuing(false);
    }
  }

  function openDiscount() {
    setDiscountRaw(manual ? manual.amount.toFixed(2) : "");
    setDiscountReason(manual?.reason ?? "");
    setDiscountNote(manual?.note ?? "");
    setDiscountError(null);
    setDiscounting(true);
  }

  function applyDiscount() {
    const amount = parseAmount(discountRaw);
    if (amount === null || amount <= 0) return setDiscountError(t("payment.pay.badAmount"));
    // a bill brought to 0 can't be paid; giving the whole bill away is cancelling it, not a discount
    if (amount >= discountRoom) return setDiscountError(t("payment.pay.discountTooBig", { amount: money(discountRoom) }));
    if (!discountReason) return setDiscountError(t("approval.needReason"));
    // the same rule as closing a shift and cancelling a receipt: "Other" says what happened
    if (discountReason === "other" && !discountNote.trim()) return setDiscountError(t("payment.receipts.needNote"));
    setManual({ amount: cents(amount), reason: discountReason, note: discountReason === "other" ? discountNote.trim() : null });
    setDiscounting(false);
  }

  function addPayment(p: Payment) {
    const next = [...payments, p];
    setPayments(next);
    setMethod(null);
    setCashRaw("");
    setAmountRaw("");
    setRef("");
    setError(null);
    if (cents(next.reduce((s, x) => s + x.amount, 0)) >= due) void issue(next);
  }

  function removePayment(i: number) {
    setPayments((all) => all.filter((_, j) => j !== i));
    setIssueError(null);
    payKey.current = crypto.randomUUID();
  }

  function pickMethod(m: PaymentMethod) {
    setMethod(m);
    setError(null);
    setCashRaw("");
    setRef("");
    setAmountRaw(m === "cash" ? "" : remaining.toFixed(2));
  }

  function takeCash(received: number) {
    if (received <= 0) return setError(t("payment.pay.needCash"));
    // cash below what is left is a part payment; the rest goes on another method
    addPayment({ method: "cash", amount: cents(Math.min(received, remaining)), received: cents(received) });
  }

  function takeOther() {
    if (!method || method === "cash") return;
    const amount = parseAmount(amountRaw);
    if (amount === null || amount <= 0) return setError(t("payment.pay.badAmount"));
    if (amount > remaining) return setError(t("payment.pay.overRemaining", { amount: money(remaining) }));
    const clean = ref.trim().toUpperCase().replace(/\s/g, "");
    if (!isRef(clean)) return setError(t(`payment.pay.needRef.${method}`));
    addPayment({ method, amount: cents(amount), ref: clean });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* the bill, with every line that makes up the total */}
      <Card>
        <CardHeader>
          <CardTitle>{t("payment.pay.billTitle", { number: bill.number, table: bill.table ?? "" })}</CardTitle>
          <CardDescription>{t("payment.pay.billBy", { waiter: bill.waiterName })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="space-y-1.5">
            {bill.lines.map((l) => (
              <li key={l.id} className="flex justify-between gap-3 text-sm">
                <span>
                  <span dir="ltr" className="inline-block min-w-7 font-semibold">{l.quantity}×</span> {lineName(l)}
                </span>
                <span>{money(l.quantity * l.unitPrice)}</span>
              </li>
            ))}
          </ul>
          <Separator />

          {/* POS-6.7 coupon */}
          <div className="space-y-2">
            <Label htmlFor="coupon-code" className="flex items-center gap-1.5">
              <TicketPercent className="size-4" /> {t("payment.pay.coupon")}
            </Label>
            {coupon ? (
              <div className="flex items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/[0.06] px-3 py-2">
                <span className="text-sm">
                  <span dir="ltr" className="font-semibold">{coupon.code}</span> · {t(`payment.pay.couponRule.${coupon.kind.toLowerCase()}`, { value: coupon.value, max: coupon.maxDiscount ?? 0, min: coupon.minSubtotal ?? 0 })}
                </span>
                <Button variant="ghost" className={touch.control} disabled={locked} onClick={() => setCoupon(null)} aria-label={t("payment.pay.couponRemove", { code: coupon.code })}>
                  <X /> {t("payment.pay.remove")}
                </Button>
              </div>
            ) : (
              <form
                className="flex gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  void applyCoupon();
                }}
              >
                <Input
                  id="coupon-code"
                  dir="ltr"
                  autoComplete="off"
                  aria-invalid={!!couponError}
                  disabled={locked}
                  className={cn("max-w-56 uppercase", touch.comfortable)}
                  placeholder={t("payment.pay.couponPlaceholder")}
                  value={code}
                  onChange={(e) => {
                    setCode(e.target.value);
                    setCouponError(null);
                  }}
                />
                <Button type="submit" variant="outline" disabled={locked} loading={checking} className={touch.comfortable}>
                  {t("payment.pay.apply")}
                </Button>
              </form>
            )}
            <p className={cn("text-xs", couponError ? "font-medium text-destructive" : "text-muted-foreground")}>{couponError ?? t("payment.pay.couponHint")}</p>
          </div>

          {/* POS-6.7 manual discount: no approval step, the server checks the user may give one */}
          {manual ? (
            <div className="flex items-center justify-between gap-2 rounded-xl border border-success/30 bg-success/[0.06] px-3 py-2">
              <span className="text-sm">
                <span className="font-semibold">{t("payment.pay.discount")}</span> · {money(manual.amount)} · {t(`approval.reason.${manual.reason}`)}
                {manual.note ? `: ${manual.note}` : ""}
              </span>
              <Button variant="ghost" className={touch.control} disabled={locked} onClick={() => setManual(null)} aria-label={t("payment.pay.discountRemove")}>
                <X /> {t("payment.pay.remove")}
              </Button>
            </div>
          ) : (
            <Button variant="outline" className={touch.comfortable} disabled={locked} onClick={openDiscount}>
              <BadgePercent /> {t("payment.pay.discount")}
            </Button>
          )}

          {/* POS-6.6 tip */}
          <div className="space-y-2">
            <Label>{t("payment.pay.tip")}</Label>
            <div role="radiogroup" aria-label={t("payment.pay.tip")} className="flex flex-wrap gap-2">
              {(["none", "5", "10", "custom"] as TipChoice[]).map((c) => (
                <Button
                  key={c}
                  role="radio"
                  aria-checked={tipChoice === c}
                  variant={tipChoice === c ? "default" : "outline"}
                  disabled={locked}
                  className={touch.comfortable}
                  onClick={() => setTipChoice(c)}
                >
                  {c === "none" ? t("payment.pay.tipNone") : c === "custom" ? t("payment.pay.tipCustom") : t("payment.pay.tipPercent", { p: c, amount: money(Math.round((base.total * Number(c)) / 100)) })}
                </Button>
              ))}
            </div>
            {tipChoice === "custom" ? (
              <Input
                dir="ltr"
                inputMode="decimal"
                aria-label={t("payment.pay.tipAmount")}
                aria-invalid={!!tipError}
                disabled={locked}
                className={cn("max-w-40", touch.comfortable)}
                placeholder="0.00"
                value={tipRaw}
                onChange={(e) => setTipRaw(e.target.value)}
              />
            ) : null}
            <p className={cn("text-xs", tipError ? "font-medium text-destructive" : "text-muted-foreground")}>{tipError ?? t("payment.pay.tipHint")}</p>
          </div>
          {locked && !done ? <p className="text-xs font-medium">{t("payment.pay.lockedNote")}</p> : null}
          <Separator />

          <div className="space-y-1.5">
            <Row label={t("payment.receipt.subtotal")} value={money(base.subtotal)} />
            {coupon ? <Row label={t("payment.receipt.coupon", { code: coupon.code })} value={money(-coupon.discount)} /> : null}
            {manual ? <Row label={t("payment.receipt.manualDiscount", { reason: t(`approval.reason.${manual.reason}`) })} value={money(-manual.amount)} /> : null}
            {base.service ? <Row label={t("payment.receipt.service", { rate: serviceRate })} value={money(base.service)} /> : null}
            <Row label={t("payment.receipt.vat", { rate: vatRate })} value={money(base.tax)} />
            {/* POS-6.4: the rounding is its own line, and says the rule */}
            {base.rounding !== 0 ? <Row label={t("payment.receipt.rounding", { step: money(roundingStep) })} value={money(base.rounding)} /> : null}
            <Row label={t("payment.receipt.total")} value={money(base.total)} strong />
            {tipTaken > 0 ? <Row label={t("payment.receipt.tip")} value={money(tipTaken)} /> : null}
            {tipTaken > 0 ? <Row label={t("payment.receipt.totalPaid")} value={money(due)} strong /> : null}
          </div>
        </CardContent>
      </Card>

      {/* taking the money */}
      <Card>
        <CardHeader>
          <CardTitle>{t("payment.pay.takeTitle")}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className={cn("rounded-xl p-4 text-center", done ? "bg-success/[0.08]" : "bg-muted/50")}>
            <p className="text-sm text-muted-foreground">{t(done ? "payment.pay.paidInFull" : "payment.pay.remaining")}</p>
            {/* once paid, show what was paid rather than a 0 */}
            <p className="text-3xl font-bold">{money(done ? due : Math.max(remaining, 0))}</p>
          </div>

          {payments.length > 0 ? (
            <ul aria-label={t("payment.pay.taken")} className="space-y-2">
              {payments.map((p, i) => (
                <li key={i} className="flex items-center justify-between gap-2 rounded-lg border px-3 py-2 text-sm">
                  <span>
                    <span className="font-semibold">{t(`payment.method.${p.method}`)}</span> · {money(p.amount)}
                    {p.received && p.received > p.amount ? <span className="text-muted-foreground"> · {t("payment.pay.receivedNote", { amount: money(p.received) })}</span> : null}
                    {p.ref ? <span dir="ltr" className="text-muted-foreground"> · {p.ref}</span> : null}
                  </span>
                  {!done && !issuing ? (
                    <Button variant="ghost" size="icon" className={touch.control} aria-label={t("payment.pay.removePayment", { method: t(`payment.method.${p.method}`), amount: money(p.amount) })} onClick={() => removePayment(i)}>
                      <X />
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          ) : null}

          {done ? (
            <div className="space-y-4">
              {change > 0 ? (
                <div className="rounded-xl border-2 border-primary p-4 text-center">
                  <p className="text-sm font-medium">{t("payment.pay.changeDue")}</p>
                  <p className="text-5xl font-black text-primary">{money(change)}</p>
                </div>
              ) : null}
              <div className="flex items-center gap-2 text-sm font-medium text-success-foreground">
                <CheckCircle2 className="size-5 text-success" /> {t("payment.pay.doneNote")}
              </div>
              <div className="flex flex-wrap gap-2">
                <Button asChild className={touch.primary}>
                  <Link href={`/preview/payment/receipt?id=${encodeURIComponent(receipt.id)}`}>
                    <ReceiptText /> {t("payment.pay.toReceipt")}
                  </Link>
                </Button>
                {backToList}
              </div>
            </div>
          ) : issuing ? (
            <p className="rounded-xl bg-muted/50 p-4 text-center text-sm font-medium" aria-live="polite">
              {t("payment.pay.issuing")}
            </p>
          ) : issueError ? (
            <div className="space-y-3 rounded-xl border border-destructive/30 bg-destructive/[0.06] p-4">
              <p className="text-sm font-medium text-destructive">{issueError}</p>
              <p className="text-xs text-muted-foreground">{t("payment.pay.issueFailed")}</p>
              <div className="flex flex-wrap gap-2">
                <Button className={touch.comfortable} onClick={() => void issue(payments)}>
                  {t("common.retry")}
                </Button>
                <Button
                  variant="ghost"
                  className={touch.comfortable}
                  onClick={() => {
                    setPayments([]);
                    setIssueError(null);
                    payKey.current = crypto.randomUUID();
                  }}
                >
                  {t("payment.pay.undoAll")}
                </Button>
              </div>
            </div>
          ) : (
            <>
              {/* POS-6.2: large method buttons, nothing chosen until the cashier taps one */}
              <div role="radiogroup" aria-label={t("payment.pay.method")} className="grid grid-cols-3 gap-2">
                {METHODS.map(({ id, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    role="radio"
                    aria-checked={method === id}
                    onClick={() => pickMethod(id)}
                    className={cn(
                      "flex h-20 flex-col items-center justify-center gap-1 rounded-xl border text-base font-semibold transition-colors",
                      method === id ? "border-primary bg-primary text-primary-foreground" : "border-border/70 bg-card hover:border-primary",
                    )}
                  >
                    <Icon className="size-6" />
                    {t(`payment.method.${id}`)}
                  </button>
                ))}
              </div>
              {!method ? <p className="text-center text-xs text-muted-foreground">{t("payment.pay.pickMethod")}</p> : null}

              {method === "cash" ? (
                <div className="space-y-3">
                  <Label htmlFor="cash-received">{t("payment.pay.cashReceived")}</Label>
                  <div className="flex flex-wrap gap-2">
                    {cashSuggestions(remaining).map((v, i) => (
                      <Button key={v} variant="outline" className={touch.comfortable} onClick={() => setCashRaw(v.toFixed(2))}>
                        {i === 0 ? t("payment.pay.exact", { amount: money(v) }) : money(v)}
                      </Button>
                    ))}
                  </div>
                  <Input id="cash-received" dir="ltr" inputMode="decimal" className={cn("max-w-56", touch.comfortable)} placeholder="0.00" value={cashRaw} onChange={(e) => {
                      setCashRaw(e.target.value);
                      setError(null);
                    }} />
                  {(() => {
                    const received = parseAmount(cashRaw);
                    if (received === null || received <= 0) return null;
                    const back = cents(received - remaining);
                    return back >= 0 ? (
                      <div className="rounded-xl border-2 border-primary p-3 text-center">
                        <p className="text-sm font-medium">{t("payment.pay.changeDue")}</p>
                        <p className="text-4xl font-black text-primary">{money(back)}</p>
                      </div>
                    ) : (
                      <p className="text-sm font-medium">{t("payment.pay.partCash", { left: money(-back) })}</p>
                    );
                  })()}
                  {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
                  <Button
                    className={cn("w-full", touch.primary)}
                    onClick={() => {
                      const received = parseAmount(cashRaw);
                      if (received === null) return setError(t(cashRaw.trim() ? "payment.pay.badAmount" : "payment.pay.needCash"));
                      takeCash(received);
                    }}
                  >
                    {t("payment.pay.takeCash")}
                  </Button>
                </div>
              ) : method ? (
                <div className="space-y-3">
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-amount">{t("payment.pay.amount")}</Label>
                    <Input id="pay-amount" dir="ltr" inputMode="decimal" className={cn("max-w-56", touch.comfortable)} value={amountRaw} onChange={(e) => {
                        setAmountRaw(e.target.value);
                        setError(null);
                      }} />
                    <p className="text-xs text-muted-foreground">{t("payment.pay.amountHint", { amount: money(remaining) })}</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label htmlFor="pay-ref">{t(`payment.pay.ref.${method}`)}</Label>
                    <Input
                      id="pay-ref"
                      dir="ltr"
                      autoComplete="off"
                      className={cn("max-w-56 uppercase", touch.comfortable)}
                      value={ref}
                      onChange={(e) => {
                        setRef(e.target.value);
                        setError(null);
                      }}
                    />
                    <p className="text-xs text-muted-foreground">{t(`payment.pay.refHint.${method}`)}</p>
                  </div>
                  {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
                  <Button className={cn("w-full", touch.primary)} onClick={takeOther}>
                    {t(`payment.pay.take.${method}`)}
                  </Button>
                </div>
              ) : null}
            </>
          )}
        </CardContent>
      </Card>

      <Dialog open={discounting} onOpenChange={setDiscounting}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("payment.pay.discountTitle")}</DialogTitle>
            <DialogDescription>{t("payment.pay.discountDesc")}</DialogDescription>
          </DialogHeader>
          <form
            id="discount-form"
            className="space-y-4"
            onSubmit={(e) => {
              e.preventDefault();
              applyDiscount();
            }}
          >
            <div className="space-y-1.5">
              <Label htmlFor="discount-amount">{t("payment.pay.discountAmount")}</Label>
              <Input
                id="discount-amount"
                dir="ltr"
                inputMode="decimal"
                className={cn("max-w-40", touch.comfortable)}
                placeholder="0.00"
                value={discountRaw}
                onChange={(e) => {
                  setDiscountRaw(e.target.value);
                  setDiscountError(null);
                }}
              />
              <p className="text-xs text-muted-foreground">{t("payment.pay.discountHint", { amount: money(discountRoom) })}</p>
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="discount-reason">{t("approval.reason")}</Label>
              <Select
                value={discountReason}
                onValueChange={(v) => {
                  setDiscountReason(v);
                  setDiscountError(null);
                }}
              >
                <SelectTrigger id="discount-reason" className={`${touch.comfortable} data-[size=default]:h-12`}>
                  <SelectValue placeholder={t("approval.reasonPlaceholder")} />
                </SelectTrigger>
                <SelectContent>
                  {DISCOUNT_REASONS.map((r) => (
                    <SelectItem key={r} value={r}>
                      {t(`approval.reason.${r}`)}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            {discountReason === "other" ? (
              <div className="space-y-1.5">
                <Label htmlFor="discount-note">{t("payment.receipts.noteRequired")}</Label>
                <Textarea
                  id="discount-note"
                  rows={2}
                  maxLength={200}
                  value={discountNote}
                  onChange={(e) => {
                    setDiscountNote(e.target.value);
                    setDiscountError(null);
                  }}
                />
              </div>
            ) : null}
            {discountError ? <p className="text-sm font-medium text-destructive">{discountError}</p> : null}
          </form>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button type="submit" form="discount-form" className={touch.control}>
              {t("payment.pay.discountApply")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function PayPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.payment"
      back={{ href: "/preview/payment", label: t("payment.backToHub") }}
      next={{ href: "/preview/payment/receipt", label: t("payment.hub.receipt") }}
      title={t("payment.pay.title")}
      subtitle={t("payment.pay.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <PayScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
