"use client";

import * as React from "react";
import Link from "next/link";
import { CalendarCheck, CheckCircle2, Circle, Printer, RefreshCw, XCircle } from "lucide-react";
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
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { cents, closeDay, dayTotals, OPEN_CHECKS, parseAmount, pick, safeBalance, SHIFTS, settleOpenChecks, StateView, useDay, useMoney, useScreenState } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.3 Day close and daily reset. A checklist: no open checks, no */
/* open shifts, the safe counted. The day closes only when all three  */
/* are done, and the screen says what starts over tomorrow.           */
/* Demo data only.                                                    */
/* ------------------------------------------------------------------ */

const REASONS = ["countError", "notRecorded", "other"] as const;

function Row({ label, value, strong }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={cn("flex items-center justify-between gap-3", strong ? "text-base font-bold" : "text-sm")}>
      <span className={strong ? "" : "text-muted-foreground"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

/** One line of the checklist: done, blocked, or still to do. */
function Check({ status, title, children }: { status: "done" | "blocked" | "todo"; title: string; children?: React.ReactNode }) {
  const { t } = usePosTranslation();
  const Icon = status === "done" ? CheckCircle2 : status === "blocked" ? XCircle : Circle;
  return (
    <li className={cn("rounded-xl border p-4", status === "blocked" && "border-destructive/30 bg-destructive/[0.04]", status === "done" && "border-success/30 bg-success/[0.04]")}>
      <div className="flex items-start gap-3">
        <Icon className={cn("mt-0.5 size-5 shrink-0", status === "done" ? "text-success" : status === "blocked" ? "text-destructive" : "text-muted-foreground")} aria-hidden />
        <div className="min-w-0 flex-1 space-y-2">
          <p className="text-sm font-semibold">
            {title} <span className="sr-only">· {t(`day.close.status.${status}`)}</span>
          </p>
          {children}
        </div>
      </div>
    </li>
  );
}

function CloseScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const day = useDay();
  const [countedRaw, setCountedRaw] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [confirming, setConfirming] = React.useState(false);
  const diffLabel = (d: number) => (d === 0 ? t("payment.shift.matches") : t(d < 0 ? "payment.shift.short" : "payment.shift.over", { amount: money(Math.abs(d)) }));
  const date = new Date().toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

  if (state === "loading") return <StateView state="loading" errorTitle="" loading={<Skeleton className="h-96 w-full max-w-3xl rounded-xl" />} />;
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("day.close.errorTitle")} />;
  // the empty state of this screen: today is already closed
  if (state === "empty")
    return (
      <EmptyState
        className="rounded-xl border bg-card p-10"
        icon={CalendarCheck}
        title={t("day.close.emptyTitle")}
        description={t("day.close.emptyDesc")}
        action={
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href="/preview/day/report">
              <Printer /> {t("day.close.toSlip")}
            </Link>
          </Button>
        }
      />
    );

  const expected = safeBalance();
  const counted = parseAmount(countedRaw);
  const diff = counted === null ? null : cents(counted - expected);
  const needsReason = diff !== null && diff !== 0;
  const countDone = counted !== null && (!needsReason || (reason !== "" && (reason !== "other" || note.trim() !== "")));
  const openShifts = SHIFTS.filter((s) => !s.closedAt);
  const checksDone = day.openChecks === 0;
  const shiftsDone = openShifts.length === 0;
  const ready = checksDone && shiftsDone && countDone;
  const missing = [!checksDone && t("day.close.missing.checks"), !shiftsDone && t("day.close.missing.shifts"), !countDone && t("day.close.missing.count")].filter(Boolean).join(t("day.close.missing.join"));
  const totals = dayTotals();

  if (day.closedAt) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" /> {t("day.close.doneTitle", { time: day.closedAt })}
          </CardTitle>
          <CardDescription>{date}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* POS-7.3 daily reset: what starts over with the next business day */}
          <div className="space-y-1.5 rounded-xl bg-muted/40 p-4 text-sm">
            <p className="font-semibold">{t("day.close.resetTitle")}</p>
            <p>{t("day.close.reset.safe", { amount: money(day.safeCounted ?? expected) })}</p>
            <p>{t("day.close.reset.shifts")}</p>
            <p>{t("day.close.reset.soldOut")}</p>
            <p>{t("day.close.reset.receipts")}</p>
          </div>
          <Button asChild className={touch.primary}>
            <Link href="/preview/day/report">
              <Printer /> {t("day.close.toSlip")}
            </Link>
          </Button>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card className="max-w-3xl">
      <CardHeader>
        <CardTitle>{t("day.close.checklistTitle", { date })}</CardTitle>
        <CardDescription>{t("day.close.checklistDesc")}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-4">
        <ul className="space-y-3">
          {/* 1. no open checks */}
          <Check status={checksDone ? "done" : "blocked"} title={checksDone ? t("day.close.checks.done") : t("day.close.checks.blocked", { n: day.openChecks })}>
            {!checksDone ? (
              <>
                <ul className="text-sm">
                  {OPEN_CHECKS.map((c) => (
                    <li key={c.number}>
                      {t("day.close.checks.row", { table: c.table, number: c.number })} · {money(c.total)}
                    </li>
                  ))}
                </ul>
                <Button asChild variant="outline" className={touch.control}>
                  <Link href="/preview/tables">{t("day.close.checks.go")}</Link>
                </Button>
              </>
            ) : null}
          </Check>

          {/* 2. no open shifts */}
          <Check status={shiftsDone ? "done" : "blocked"} title={shiftsDone ? t("day.close.shifts.done", { n: SHIFTS.length }) : t("day.close.shifts.blocked", { n: openShifts.length })}>
            <ul className="text-sm text-muted-foreground">
              {SHIFTS.map((s) => (
                <li key={s.id}>
                  {t("day.close.shifts.row", { till: pick(s.till, language), cashier: pick(s.cashier, language), time: s.closedAt ?? "—" })} · {diffLabel(cents(s.counted - s.expected))}
                </li>
              ))}
            </ul>
          </Check>

          {/* 3. the safe counted against what should be there */}
          <Check status={countDone ? "done" : "todo"} title={t("day.close.count.title")}>
            <Row label={t("day.close.count.expected")} value={money(expected)} />
            <div className="space-y-1.5">
              <Label htmlFor="safe-counted">{t("day.close.count.counted")}</Label>
              <Input id="safe-counted" dir="ltr" inputMode="decimal" placeholder="0.00" className={cn("max-w-56 bg-card", touch.comfortable)} value={countedRaw} onChange={(e) => setCountedRaw(e.target.value)} />
              {countedRaw.trim() && counted === null ? <p className="text-xs font-medium text-destructive">{t("day.amountBad")}</p> : null}
            </div>
            {diff !== null ? <Row label={t("payment.shift.difference")} value={diffLabel(diff)} strong /> : null}
            {needsReason ? (
              <div className="space-y-3">
                <div className="space-y-1.5">
                  <Label htmlFor="safe-reason">{t("day.close.count.reasonLabel")}</Label>
                  <Select value={reason} onValueChange={setReason}>
                    <SelectTrigger id="safe-reason" className={`bg-card ${touch.comfortable} data-[size=default]:h-12`}>
                      <SelectValue placeholder={t("payment.shift.reasonPick")} />
                    </SelectTrigger>
                    <SelectContent>
                      {REASONS.map((r) => (
                        <SelectItem key={r} value={r}>
                          {t(`day.close.count.reason.${r}`)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
                {reason === "other" ? (
                  <div className="space-y-1.5">
                    <Label htmlFor="safe-note">{t("payment.receipts.noteRequired")}</Label>
                    <Textarea id="safe-note" rows={2} maxLength={200} className="bg-card" value={note} onChange={(e) => setNote(e.target.value)} />
                  </div>
                ) : null}
              </div>
            ) : null}
          </Check>
        </ul>

        <Separator />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button className={touch.primary} disabled={!ready} onClick={() => setConfirming(true)}>
              <CalendarCheck /> {t("day.close.closeButton")}
            </Button>
            {/* the checks and shifts are read again from the branch; in this demo a re-check finds the checks settled */}
            {!checksDone || !shiftsDone ? (
              <Button variant="outline" className={touch.comfortable} onClick={settleOpenChecks}>
                <RefreshCw /> {t("day.close.recheck")}
              </Button>
            ) : null}
          </div>
          {!ready ? <p className="text-xs font-medium">{t("day.close.missing.lead", { list: missing })}</p> : null}
        </div>
      </CardContent>

      <Dialog open={confirming} onOpenChange={setConfirming}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("day.close.confirmTitle", { date })}</DialogTitle>
            <DialogDescription>{t("day.close.confirmDesc")}</DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <Row label={t("day.report.sales")} value={money(totals.sales)} />
            <Row label={t("day.report.expenses")} value={money(totals.expenses)} />
            <Row label={t("day.close.count.expected")} value={money(expected)} />
            <Row label={t("day.close.count.counted")} value={counted === null ? "—" : money(counted)} />
            <Row label={t("payment.shift.difference")} value={diff === null ? "—" : diffLabel(diff)} strong />
          </div>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>
                {t("common.cancel")}
              </Button>
            </DialogClose>
            <Button
              className={touch.control}
              onClick={() => {
                setConfirming(false);
                if (counted !== null) closeDay(counted);
              }}
            >
              {t("day.close.confirm")}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </Card>
  );
}

export default function ClosePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.day"
      back={{ href: "/preview/day", label: t("day.backToHub") }}
      next={{ href: "/preview/day/report", label: t("day.hub.report") }}
      title={t("day.close.title")}
      subtitle={t("day.close.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <CloseScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
