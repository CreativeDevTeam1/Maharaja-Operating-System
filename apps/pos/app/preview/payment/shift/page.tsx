"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Coins, CreditCard, Printer, Wallet } from "lucide-react";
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
  Input,
  Label,
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Textarea,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { BILL, cents, ManagerPinField, parseAmount, pick, useManagerApproval, useMoney, usePinTries, type Text } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-6.1 Cashier shift and drawer. A shift opens with the cash that  */
/* is in the drawer and closes with a count; the difference between    */
/* expected and counted cash needs a reason. Demo data only.           */
/* ------------------------------------------------------------------ */

/** Egyptian notes and coins, largest first, for counting the drawer. */
const DENOMINATIONS = [200, 100, 50, 20, 10, 5, 1, 0.5, 0.25];
/** A difference larger than this needs a manager's PIN as well as a reason. */
const MANAGER_LIMIT = 50;
const REASONS = ["wrongChange", "wrongMethod", "pettyCash", "other"] as const;

/** What happened in the drawer during the demo shift, so the close has something to count against. */
const DEMO_SHIFT = { openedAt: "08:02", cashSales: 1840.5, cashTips: 60, cashRefunds: 228, card: 1230, wallet: 410, receipts: 23, cancelled: 1 };

type Phase = { kind: "closed" } | { kind: "open"; start: number } | { kind: "done"; start: number; counted: number; reason: string | null; note: string; approvedBy: Text | null; at: string };

/** Count by notes and coins; the total goes into the amount field above it. */
function DrawerCount({ onTotal }: { onTotal: (total: number) => void }) {
  const { t } = usePosTranslation();
  const money = useMoney();
  const [counts, setCounts] = React.useState<Record<number, string>>({});
  const total = cents(DENOMINATIONS.reduce((s, d) => s + d * (Number(counts[d]) || 0), 0));
  const set = (d: number, v: string) => {
    const clean = v.replace(/\D/g, "").slice(0, 4);
    const next = { ...counts, [d]: clean };
    setCounts(next);
    onTotal(cents(DENOMINATIONS.reduce((s, x) => s + x * (Number(next[x]) || 0), 0)));
  };
  return (
    <div className="space-y-3 rounded-xl border p-3">
      <p className="text-xs text-muted-foreground">{t("payment.shift.countHint")}</p>
      <div className="grid grid-cols-3 gap-2 sm:grid-cols-5">
        {DENOMINATIONS.map((d) => (
          <div key={d} className="space-y-1">
            <Label htmlFor={`count-${d}`} className="text-xs">
              {money(d)}
            </Label>
            <Input id={`count-${d}`} inputMode="numeric" dir="ltr" className={touch.control} placeholder="0" value={counts[d] ?? ""} onChange={(e) => set(d, e.target.value)} />
          </div>
        ))}
      </div>
      <p className="text-sm font-semibold">{t("payment.shift.countTotal", { total: money(total) })}</p>
    </div>
  );
}

/** A money field with the count helper underneath. Starts empty: the cashier must type or count, never accept a silent 0. */
function CashField({ id, label, hint, value, onChange, error }: { id: string; label: string; hint: string; value: string; onChange: (v: string) => void; error?: string }) {
  const { t } = usePosTranslation();
  const [counting, setCounting] = React.useState(false);
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <div className="flex flex-wrap gap-2">
        <Input
          id={id}
          inputMode="decimal"
          dir="ltr"
          aria-invalid={!!error}
          className={cn("max-w-56", touch.comfortable)}
          placeholder="0.00"
          value={value}
          onChange={(e) => onChange(e.target.value)}
        />
        <Button type="button" variant="outline" className={touch.comfortable} aria-expanded={counting} onClick={() => setCounting((c) => !c)}>
          <Coins /> {t(counting ? "payment.shift.countHide" : "payment.shift.countShow")}
        </Button>
      </div>
      <p className={cn("text-xs", error ? "font-medium text-destructive" : "text-muted-foreground")}>{error ?? hint}</p>
      {counting ? <DrawerCount onTotal={(total) => onChange(total.toFixed(2))} /> : null}
    </div>
  );
}

function Row({ label, value, strong, tone }: { label: string; value: string; strong?: boolean; tone?: string }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong ? "text-base font-bold" : "text-sm")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span className={tone}>{value}</span>
    </div>
  );
}

function ShiftScreen() {
  const { t, language } = usePosTranslation();
  /** "1 receipt", "23 receipts"; Arabic has its own forms for 1, 2, 3 to 10 and 11 and up. */
  const receiptsLabel = (n: number) => t(`payment.count.receipts.${new Intl.PluralRules(language).select(n)}`, { n });
  const reasonText = (r: string, n: string) =>
    n ? t("payment.shift.reasonLine", { reason: t(`payment.shift.reason.${r}`), note: n }) : t("payment.shift.reasonOnly", { reason: t(`payment.shift.reason.${r}`) });
  /** A difference said in words: "Short by 30.00", "Over by 100.00", "Matches". */
  const diffLabel = (d: number) => (d === 0 ? t("payment.shift.matches") : t(d < 0 ? "payment.shift.short" : "payment.shift.over", { amount: money(Math.abs(d)) }));
  const money = useMoney();
  const tries = usePinTries();
  const approval = useManagerApproval(tries);
  const [phase, setPhase] = React.useState<Phase>({ kind: "closed" });
  const [startRaw, setStartRaw] = React.useState("");
  const [startTouched, setStartTouched] = React.useState(false);
  const [closing, setClosing] = React.useState(false);
  const [countedRaw, setCountedRaw] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [confirming, setConfirming] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const start = parseAmount(startRaw);
  const startError = startTouched && start === null ? t(startRaw.trim() ? "payment.shift.badAmount" : "payment.shift.needStart") : undefined;

  if (phase.kind === "closed") {
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>{t("payment.shift.openTitle")}</CardTitle>
          <CardDescription>{t("payment.shift.openDesc", { cashier: pick(BILL.cashier, language) })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <CashField
            id="start-cash"
            label={t("payment.shift.startCash")}
            hint={t("payment.shift.startHint")}
            value={startRaw}
            onChange={(v) => {
              setStartRaw(v);
              setStartTouched(true);
            }}
            error={startError}
          />
          <Button
            className={cn("w-full sm:w-auto", touch.primary)}
            onClick={() => {
              setStartTouched(true);
              if (start !== null) setPhase({ kind: "open", start });
            }}
          >
            {t("payment.shift.open")}
          </Button>
        </CardContent>
      </Card>
    );
  }

  if (phase.kind === "done") {
    const expected = cents(phase.start + DEMO_SHIFT.cashSales + DEMO_SHIFT.cashTips - DEMO_SHIFT.cashRefunds);
    const diff = cents(phase.counted - expected);
    return (
      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" /> {t("payment.shift.doneTitle", { time: phase.at })}
          </CardTitle>
          <CardDescription>{t("payment.shift.doneDesc", { cashier: pick(BILL.cashier, language) })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Row label={t("payment.shift.expected")} value={money(expected)} />
          <Row label={t("payment.shift.counted")} value={money(phase.counted)} />
          <Row label={t("payment.shift.difference")} value={diffLabel(diff)} strong />
          {phase.reason ? <p className="text-sm">{reasonText(phase.reason, phase.note)}</p> : null}
          {phase.approvedBy ? <p className="text-sm">{t("payment.shift.approvedBy", { name: pick(phase.approvedBy, language) })}</p> : null}
          <div className="flex flex-wrap gap-2 pt-3">
            <Button variant="outline" className={touch.comfortable} onClick={() => notify.success(t("payment.shift.reportSent"))}>
              <Printer /> {t("payment.shift.printReport")}
            </Button>
            <Button
              variant="ghost"
              className={touch.comfortable}
              onClick={() => {
                setPhase({ kind: "closed" });
                setStartRaw("");
                setStartTouched(false);
                setCountedRaw("");
                setReason("");
                setNote("");
                approval.setPin("");
              }}
            >
              {t("payment.shift.openNext")}
            </Button>
          </div>
        </CardContent>
      </Card>
    );
  }

  // the shift is open
  const expected = cents(phase.start + DEMO_SHIFT.cashSales + DEMO_SHIFT.cashTips - DEMO_SHIFT.cashRefunds);
  const counted = parseAmount(countedRaw);
  const diff = counted === null ? null : cents(counted - expected);
  const needsReason = diff !== null && diff !== 0;
  const needsManager = diff !== null && Math.abs(diff) > MANAGER_LIMIT;
  const reasonMissing = needsReason && (!reason || (reason === "other" && !note.trim()));

  function tryClose() {
    setError(null);
    if (counted === null) return setError(t(countedRaw.trim() ? "payment.shift.badAmount" : "payment.shift.needCount"));
    if (reasonMissing) return setError(t("payment.shift.needReason"));
    setConfirming(true);
  }

  function closeShift() {
    if (phase.kind !== "open" || counted === null) return;
    let approvedBy: Text | null = null;
    if (needsManager) {
      const result = approval.check();
      if ("error" in result) return setError(result.error);
      approvedBy = result.name;
    }
    setConfirming(false);
    setPhase({ kind: "done", start: phase.start, counted, reason: needsReason ? reason : null, note: note.trim(), approvedBy, at: "22:10" });
  }

  return (
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
      <Card>
        <CardHeader>
          <CardTitle>{t("payment.shift.openNow", { time: DEMO_SHIFT.openedAt })}</CardTitle>
          <CardDescription>{t("payment.shift.openBy", { cashier: pick(BILL.cashier, language) })}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-2">
          <Row label={t("payment.shift.startedWith")} value={money(phase.start)} />
          <Separator />
          <p className="pt-1 text-xs font-medium text-muted-foreground">{t("payment.shift.salesSoFar", { receipts: receiptsLabel(DEMO_SHIFT.receipts) })}</p>
          <Row label={t("payment.method.cash")} value={money(DEMO_SHIFT.cashSales)} />
          <Row label={t("payment.method.card")} value={money(DEMO_SHIFT.card)} />
          <Row label={t("payment.method.wallet")} value={money(DEMO_SHIFT.wallet)} />
          <Row label={t("payment.shift.tipsCash")} value={money(DEMO_SHIFT.cashTips)} />
          <Row label={t("payment.shift.refundsCash", { n: DEMO_SHIFT.cancelled })} value={money(-DEMO_SHIFT.cashRefunds)} />
          <div className="flex flex-wrap gap-2 pt-3">
            <Button asChild className={touch.comfortable}>
              <Link href="/preview/payment/pay">
                <CreditCard /> {t("payment.shift.takePayment")}
              </Link>
            </Button>
            {!closing ? (
              <Button variant="outline" className={touch.comfortable} onClick={() => setClosing(true)}>
                <Wallet /> {t("payment.shift.startClose")}
              </Button>
            ) : null}
          </div>
        </CardContent>
      </Card>

      {closing ? (
        <Card>
          <CardHeader>
            <CardTitle>{t("payment.shift.closeTitle")}</CardTitle>
            <CardDescription>{t("payment.shift.closeDesc")}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            {/* expected cash, line by line, so the cashier can see where the number comes from */}
            <div className="space-y-1.5 rounded-xl bg-muted/40 p-3">
              <Row label={t("payment.shift.startedWith")} value={money(phase.start)} />
              <Row label={t("payment.shift.cashSales")} value={money(DEMO_SHIFT.cashSales)} />
              <Row label={t("payment.shift.tipsCash")} value={money(DEMO_SHIFT.cashTips)} />
              <Row label={t("payment.shift.refundsCash", { n: DEMO_SHIFT.cancelled })} value={money(-DEMO_SHIFT.cashRefunds)} />
              <Separator />
              <Row label={t("payment.shift.expected")} value={money(expected)} strong />
            </div>
            <CashField
              id="counted-cash"
              label={t("payment.shift.counted")}
              hint={t("payment.shift.countedHint")}
              value={countedRaw}
              onChange={(v) => {
                setCountedRaw(v);
                setError(null);
              }}
            />
            {diff !== null ? (
              <div
                className={cn(
                  "rounded-xl border p-3 text-center",
                  diff === 0 ? "border-success/30 bg-success/[0.06]" : diff < 0 ? "border-destructive/30 bg-destructive/[0.06]" : "border-warning/30 bg-warning/[0.06]",
                )}
              >
                <p className="text-xs text-muted-foreground">{t("payment.shift.difference")}</p>
                <p className="text-2xl font-bold">{diffLabel(diff)}</p>
              </div>
            ) : null}
            {needsReason ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="diff-reason">{t("payment.shift.reasonLabel")}</Label>
                  <Select
                    value={reason}
                    onValueChange={(v) => {
                      setReason(v);
                      setError(null);
                    }}
                  >
                    <SelectTrigger id="diff-reason" className={`${touch.comfortable} data-[size=default]:h-12`}>
                      <SelectValue placeholder={t("payment.shift.reasonPick")} />
                    </SelectTrigger>
                    <SelectContent>
                      {REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {t(`payment.shift.reason.${r}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label htmlFor="diff-note">{t(reason === "other" ? "payment.shift.noteRequired" : "payment.shift.noteOptional")}</Label>
                  <Textarea id="diff-note" rows={2} maxLength={200} value={note} onChange={(e) => {
                      setNote(e.target.value);
                      setError(null);
                    }}
                  />
                </div>
                {needsManager ? <p className="text-xs font-medium">{t("payment.shift.managerRule", { limit: money(MANAGER_LIMIT) })}</p> : null}
              </div>
            ) : null}
            {error && !confirming ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
            <div className="flex flex-wrap gap-2">
              <Button className={touch.primary} onClick={tryClose}>
                {t("payment.shift.close")}
              </Button>
              <Button variant="ghost" className={touch.comfortable} onClick={() => setClosing(false)}>
                {t("common.cancel")}
              </Button>
            </div>
          </CardContent>
        </Card>
      ) : null}

      {/* closing can't be undone: say what will be recorded before it is */}
      <Dialog open={confirming} onOpenChange={(o) => {
          setConfirming(o);
          setError(null);
        }}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("payment.shift.confirmTitle")}</DialogTitle>
            <DialogDescription>{t("payment.shift.confirmDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Row label={t("payment.shift.expected")} value={money(expected)} />
            <Row label={t("payment.shift.counted")} value={counted === null ? "—" : money(counted)} />
            <Row label={t("payment.shift.difference")} value={diff === null ? "—" : diffLabel(diff)} strong />
            {needsReason && reason ? <p className="text-sm">{reasonText(reason, note.trim())}</p> : null}
          </div>
          {needsManager ? (
            <ManagerPinField note={t("payment.shift.managerRule", { limit: money(MANAGER_LIMIT) })} pin={approval.pin} locked={approval.locked} onChange={approval.setPin} />
          ) : null}
          {error ? <p className="text-sm font-medium text-destructive">{error}</p> : null}
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button className={touch.control} onClick={closeShift}>
              {t("payment.shift.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function ShiftPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.payment"
      back={{ href: "/preview/payment", label: t("payment.backToHub") }}
      next={{ href: "/preview/payment/pay", label: t("payment.hub.pay") }}
      title={t("payment.shift.title")}
      subtitle={t("payment.shift.subtitle")}
      emptyIcon={Wallet}
      emptyTitle={t("payment.shift.emptyTitle")}
      emptyDesc={t("payment.shift.emptyDesc")}
      width="max-w-6xl"
    >
      <ShiftScreen />
    </PreviewPage>
  );
}
