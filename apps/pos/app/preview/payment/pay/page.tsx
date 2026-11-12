"use client";

import * as React from "react";
import Link from "next/link";
import { Banknote, CheckCircle2, CreditCard, ReceiptText, Smartphone, TicketPercent, X } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Input, Label, Separator } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import {
  BILL,
  billTotals,
  cents,
  checkCoupon,
  encodeReceipt,
  parseAmount,
  pick,
  ROUNDING_STEP,
  SERVICE_PERCENT,
  useMoney,
  VAT_PERCENT,
  type Coupon,
  type Payment,
  type PaymentMethod,
} from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.2 Payment, 6.4 rounding, 6.6 tips, 6.7 coupons. The bill can  */
/* be split across methods; cash shows the change due in large type.   */
/* Demo data only.                                                     */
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

function PayScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const [coupon, setCoupon] = React.useState<Coupon | null>(null);
  const [code, setCode] = React.useState("");
  const [couponError, setCouponError] = React.useState<string | null>(null);
  const [tipChoice, setTipChoice] = React.useState<TipChoice>("none");
  const [tipRaw, setTipRaw] = React.useState("");
  const [payments, setPayments] = React.useState<Payment[]>([]);
  const [method, setMethod] = React.useState<PaymentMethod | null>(null);
  const [cashRaw, setCashRaw] = React.useState("");
  const [amountRaw, setAmountRaw] = React.useState("");
  const [ref, setRef] = React.useState("");
  const [error, setError] = React.useState<string | null>(null);

  const base = billTotals(BILL.lines, coupon, 0);
  // a percentage tip is rounded to the whole pound
  const tip = tipChoice === "none" ? 0 : tipChoice === "custom" ? (parseAmount(tipRaw) ?? 0) : Math.round((base.bill * Number(tipChoice)) / 100);
  const tipError = tipChoice === "custom" && tipRaw.trim() && parseAmount(tipRaw) === null ? t("payment.pay.badAmount") : tip > base.bill ? t("payment.pay.tipTooBig") : null;
  const totals = billTotals(BILL.lines, coupon, tipError ? 0 : tip);
  const paid = cents(payments.reduce((s, p) => s + p.amount, 0));
  const remaining = cents(totals.due - paid);
  const change = cents(payments.reduce((s, p) => s + (p.received ? p.received - p.amount : 0), 0));
  const done = payments.length > 0 && remaining <= 0;
  // once money is taken the amount it was taken against must not move
  const locked = payments.length > 0;

  function applyCoupon() {
    const result = checkCoupon(code, base.subtotal);
    if ("error" in result) return setCouponError(t(result.error, result.params));
    setCoupon(result.coupon);
    setCode("");
    setCouponError(null);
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
    const amount = Math.min(received, remaining);
    setPayments((p) => [...p, { method: "cash", amount: cents(amount), received: cents(received) }]);
    setMethod(null);
    setCashRaw("");
    setError(null);
  }

  function takeOther() {
    if (!method || method === "cash") return;
    const amount = parseAmount(amountRaw);
    if (amount === null || amount <= 0) return setError(t("payment.pay.badAmount"));
    if (amount > remaining) return setError(t("payment.pay.overRemaining", { amount: money(remaining) }));
    const clean = ref.trim().toUpperCase().replace(/\s/g, "");
    if (!isRef(clean)) return setError(t(`payment.pay.needRef.${method}`));
    setPayments((p) => [...p, { method, amount: cents(amount), ref: clean }]);
    setMethod(null);
    setAmountRaw("");
    setRef("");
    setError(null);
  }

  const receiptHref = `/preview/payment/receipt?r=${encodeURIComponent(
    encodeReceipt({
      receiptNo: "R-000457",
      invoiceNo: "EG-BR014-2026-004571",
      time: new Date().toLocaleString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" }).replace(",", ""),
      coupon: coupon?.code ?? null,
      tip: totals.tip,
      payments,
    }),
  )}`;

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      {/* the bill, with every line that makes up the total */}
      <Card>
        <CardHeader>
          <CardTitle>{t("payment.pay.billTitle", { number: BILL.order, table: BILL.table })}</CardTitle>
          <CardDescription>{t("payment.pay.billBy", { waiter: pick(BILL.waiter, language) })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <ul className="space-y-1.5">
            {BILL.lines.map((l, i) => (
              <li key={i} className="flex justify-between gap-3 text-sm">
                <span>
                  <span dir="ltr" className="inline-block min-w-7 font-semibold">{l.qty}×</span> {pick(l.name, language)}
                </span>
                <span>{money(l.qty * l.unitPrice)}</span>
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
                  <span dir="ltr" className="font-semibold">{coupon.code}</span> · {t(`payment.pay.couponRule.${coupon.kind}`, { value: coupon.value, max: coupon.max ?? 0, min: coupon.minSubtotal ?? 0 })}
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
                  applyCoupon();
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
                <Button type="submit" variant="outline" disabled={locked} className={touch.comfortable}>
                  {t("payment.pay.apply")}
                </Button>
              </form>
            )}
            <p className={cn("text-xs", couponError ? "font-medium text-destructive" : "text-muted-foreground")}>{couponError ?? t("payment.pay.couponHint")}</p>
          </div>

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
                  {c === "none" ? t("payment.pay.tipNone") : c === "custom" ? t("payment.pay.tipCustom") : t("payment.pay.tipPercent", { p: c, amount: money(Math.round((base.bill * Number(c)) / 100)) })}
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
          {locked ? <p className="text-xs font-medium">{t("payment.pay.lockedNote")}</p> : null}
          <Separator />

          <div className="space-y-1.5">
            <Row label={t("payment.receipt.subtotal")} value={money(totals.subtotal)} />
            {coupon ? <Row label={t("payment.receipt.coupon", { code: coupon.code })} value={money(-totals.discount)} /> : null}
            <Row label={t("payment.receipt.service", { rate: SERVICE_PERCENT })} value={money(totals.service)} />
            <Row label={t("payment.receipt.vat", { rate: VAT_PERCENT })} value={money(totals.vat)} />
            {/* POS-6.4: the rounding is its own line, and says the rule */}
            {totals.rounding !== 0 ? <Row label={t("payment.receipt.rounding", { step: money(ROUNDING_STEP) })} value={money(totals.rounding)} /> : null}
            <Row label={t("payment.receipt.total")} value={money(totals.bill)} strong />
            {totals.tip > 0 ? <Row label={t("payment.receipt.tip")} value={money(totals.tip)} /> : null}
            {totals.tip > 0 ? <Row label={t("payment.receipt.totalPaid")} value={money(totals.due)} strong /> : null}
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
            <p className="text-3xl font-bold">{money(done ? totals.due : remaining)}</p>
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
                  {!done ? (
                    <Button variant="ghost" size="icon" className={touch.control} aria-label={t("payment.pay.removePayment", { method: t(`payment.method.${p.method}`), amount: money(p.amount) })} onClick={() => setPayments((all) => all.filter((_, j) => j !== i))}>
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
                  <Link href={receiptHref}>
                    <ReceiptText /> {t("payment.pay.toReceipt")}
                  </Link>
                </Button>
                <Button variant="ghost" className={touch.comfortable} onClick={() => setPayments([])}>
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
                    const due = cents(received - remaining);
                    return due >= 0 ? (
                      <div className="rounded-xl border-2 border-primary p-3 text-center">
                        <p className="text-sm font-medium">{t("payment.pay.changeDue")}</p>
                        <p className="text-4xl font-black text-primary">{money(due)}</p>
                      </div>
                    ) : (
                      <p className="text-sm font-medium">{t("payment.pay.partCash", { left: money(-due) })}</p>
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
      emptyIcon={Banknote}
      emptyTitle={t("payment.pay.emptyTitle")}
      emptyDesc={t("payment.pay.emptyDesc")}
      width="max-w-6xl"
    >
      <PayScreen />
    </PreviewPage>
  );
}
