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
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Skeleton,
  Textarea,
} from "@maharaja/ui";
import { ApiError } from "@maharaja/api/errors";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { dayApi, type DayCloseStatus, type DayReport } from "@/lib/day-api";
import { taxApi, type DailyPackage } from "@/lib/tax-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { PackageCard, type PackageStatus } from "../../tax/_parts";
import { cents, parseAmount, StateView, useMoney } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.3 Day close and daily reset. A checklist: no open checks, no */
/* open shifts, the safe counted. The day closes only when all three  */
/* are done, and the screen says what starts over tomorrow. The       */
/* server says what is still open and closes the day.                 */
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
  const clock = useClock();
  /** undefined while loading. */
  const [status, setStatus] = React.useState<DayCloseStatus | undefined>(undefined);
  const [report, setReport] = React.useState<DayReport | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  /** True once the day was closed from this screen, so it shows what starts over; opened already closed, it says so. */
  const [justClosed, setJustClosed] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [countedRaw, setCountedRaw] = React.useState("");
  const [reason, setReason] = React.useState("");
  const [note, setNote] = React.useState("");
  const [confirming, setConfirming] = React.useState(false);
  /** POS-8.3 (E8): today's summary package for the tax authority; null when it couldn't be read (the day close still works). */
  const [pkg, setPkg] = React.useState<DailyPackage | null>(null);
  const diffLabel = (d: number) => (d === 0 ? t("payment.shift.matches") : t(d < 0 ? "payment.shift.short" : "payment.shift.over", { amount: money(Math.abs(d)) }));

  const load = React.useCallback(() => {
    setLoadError(false);
    setStatus(undefined);
    Promise.all([dayApi.getDayClose(), dayApi.getReport()]).then(
      ([s, r]) => {
        setStatus(s);
        setReport(r);
      },
      () => setLoadError(true),
    );
  }, []);
  React.useEffect(load, [load]);

  const loadPackage = React.useCallback(() => {
    taxApi.getTodayPackage().then(setPkg, () => setPkg(null));
  }, []);
  React.useEffect(loadPackage, [loadPackage]);
  // a built package is on its way to the tax authority: look again until it is sent
  React.useEffect(() => {
    if (pkg?.status !== "Built") return;
    const id = setTimeout(loadPackage, 3000);
    return () => clearTimeout(id);
  }, [pkg, loadPackage]);
  const packageCard = pkg ? <PackageCard status={pkg.status.toLowerCase() as PackageStatus} sentAt={pkg.sentAtUtc ? clock(pkg.sentAtUtc) : null} /> : null;

  /** Reads the checks, shifts and safe again, keeping what was typed. */
  async function recheck() {
    setBusy(true);
    try {
      setStatus(await dayApi.getDayClose());
    } catch {
      notify.error(t("state.errorDesc"));
    } finally {
      setBusy(false);
    }
  }

  if (loadError) return <StateView state="error" errorTitle={t("day.close.errorTitle")} onRetry={load} />;
  if (!status || !report) return <StateView state="loading" errorTitle="" loading={<Skeleton className="h-96 w-full max-w-3xl rounded-xl" />} />;
  // the empty state of this screen: today is already closed
  if (status.closed && !justClosed)
    return (
      <div className="space-y-4">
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
        {packageCard}
      </div>
    );

  // the business day being closed, as the server says (after midnight it is still yesterday's)
  const date = new Date(`${status.businessDate}T00:00:00`).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
  const expected = status.expectedSafe;
  const counted = parseAmount(countedRaw);
  const diff = counted === null ? null : cents(counted - expected);
  const needsReason = diff !== null && diff !== 0;
  const countDone = counted !== null && (!needsReason || (reason !== "" && (reason !== "other" || note.trim() !== "")));
  const openShifts = status.shifts.filter((s) => !s.closedAtUtc);
  const checksDone = status.openChecks.length === 0;
  const shiftsDone = openShifts.length === 0;
  const ready = checksDone && shiftsDone && countDone;
  const missing = [!checksDone && t("day.close.missing.checks"), !shiftsDone && t("day.close.missing.shifts"), !countDone && t("day.close.missing.count")].filter(Boolean).join(t("day.close.missing.join"));

  async function close() {
    if (counted === null || busy) return;
    setBusy(true);
    try {
      const closed = await dayApi.closeDay({ safeCounted: counted, reason: needsReason ? reason : undefined, note: needsReason && note.trim() ? note.trim() : undefined });
      setJustClosed(true);
      setStatus((s) => (s ? { ...s, closed } : s));
      setConfirming(false);
      // closing the day builds today's package
      loadPackage();
    } catch (e) {
      setConfirming(false);
      // something changed since the screen loaded (a check opened, the day closed elsewhere): show it as it is now
      if (e instanceof ApiError && (e.code === "DAY_HAS_OPEN_CHECKS_OR_SHIFTS" || e.code === "DAY_ALREADY_CLOSED")) await recheck();
      else notify.error(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setBusy(false);
    }
  }

  if (status.closed) {
    return (
      <Card className="max-w-3xl">
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <CheckCircle2 className="size-5 text-success" /> {t("day.close.doneTitle", { time: clock(status.closed.closedAtUtc) })}
          </CardTitle>
          <CardDescription>{date}</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {packageCard}
          {/* POS-7.3 daily reset: what starts over with the next business day */}
          <div className="space-y-1.5 rounded-xl bg-muted/40 p-4 text-sm">
            <p className="font-semibold">{t("day.close.resetTitle")}</p>
            <p>{t("day.close.reset.safe", { amount: money(status.closed.safeCounted) })}</p>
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
          <Check status={checksDone ? "done" : "blocked"} title={checksDone ? t("day.close.checks.done") : t("day.close.checks.blocked", { n: status.openChecks.length })}>
            {!checksDone ? (
              <>
                <ul className="text-sm">
                  {status.openChecks.map((c) => (
                    <li key={c.orderId}>
                      {t("day.close.checks.row", { table: c.table ?? "", number: c.number })} · {money(c.total)}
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
          <Check status={shiftsDone ? "done" : "blocked"} title={shiftsDone ? t("day.close.shifts.done", { n: status.shifts.length }) : t("day.close.shifts.blocked", { n: openShifts.length })}>
            <ul className="text-sm text-muted-foreground">
              {status.shifts.map((s) => (
                <li key={s.id}>
                  {t("day.close.shifts.row", { till: s.drawerName, cashier: s.cashierName, time: s.closedAtUtc ? clock(s.closedAtUtc) : "—" })}
                  {s.difference !== null ? ` · ${diffLabel(s.difference)}` : ""}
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

        {packageCard}
        <Separator />
        <div className="space-y-2">
          <div className="flex flex-wrap gap-2">
            <Button className={touch.primary} disabled={!ready} onClick={() => setConfirming(true)}>
              <CalendarCheck /> {t("day.close.closeButton")}
            </Button>
            {/* the checks and shifts are read again from the branch */}
            {!checksDone || !shiftsDone ? (
              <Button variant="outline" className={touch.comfortable} disabled={busy} onClick={recheck}>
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
            <Row label={t("day.report.sales")} value={money(report.sales)} />
            <Row label={t("day.report.expenses")} value={money(report.expensesTotal)} />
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
            <Button className={touch.control} disabled={busy} onClick={close}>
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
