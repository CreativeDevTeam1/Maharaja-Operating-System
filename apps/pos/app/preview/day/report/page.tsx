"use client";

import * as React from "react";
import Link from "next/link";
import { Banknote, CalendarCheck, Coins, HandCoins, Landmark, Printer, ReceiptText, Scale } from "lucide-react";
import { Button, EmptyState, KpiCard, KpiCardGrid, notify, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { cents, dayTotals, MANAGER, pick, SAFE_OPENING, safeBalance, SHIFTS, StateView, useDay, useMoney, useScreenState } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.4 Day-close slip and first reports. Simple summary cards on  */
/* screen, and the slip as it comes out of the 80 mm printer, with the */
/* day's totals at the top. Demo data only.                           */
/* ------------------------------------------------------------------ */

function DaySlip() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const day = useDay();
  const totals = dayTotals();
  const balance = day.safeCounted ?? safeBalance();
  const countDiff = day.safeCounted === null ? null : cents(day.safeCounted - safeBalance());
  const into = cents(day.moves.filter((m) => m.amount > 0).reduce((s, m) => s + m.amount, 0));
  const out = cents(day.moves.filter((m) => m.amount < 0).reduce((s, m) => s - m.amount, 0));
  const date = new Date().toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
  const row = (label: string, value: string, strong = false) => (
    <div className={cn("flex justify-between gap-3", strong ? "text-base font-black" : "text-sm")}>
      <span>{label}</span>
      <span dir="ltr">{value}</span>
    </div>
  );
  return (
    <div aria-label={t("day.slip.label")} className="w-80 shrink-0 rounded-md bg-white p-4 font-sans text-black shadow-md ring-1 ring-black/10">
      <p className="text-center text-lg font-black">{t("payment.receipt.brand")}</p>
      <p className="text-center text-xs">{t("payment.receipt.branch")}</p>
      <p className="mt-2 text-center text-base font-black tracking-wide">{t("day.slip.title")}</p>
      <p dir="ltr" className="text-center text-xs">
        {date}
      </p>
      {/* POS-7.4: the totals first, before any detail */}
      <div className="mt-3 space-y-1 border-y-2 border-dashed border-black py-2">
        {row(t("day.report.sales"), money(totals.sales), true)}
        {row(t("day.slip.cash"), money(totals.cash))}
        {row(t("day.slip.card"), money(totals.card))}
        {row(t("day.slip.wallet"), money(totals.wallet))}
        {row(t("day.report.tips"), money(totals.tips))}
        {row(t("day.report.expenses"), money(-totals.expenses))}
        {row(t("day.slip.safeEnd"), money(balance), true)}
      </div>
      <div className="mt-3 space-y-1 text-sm">
        {row(t("day.slip.receipts"), String(totals.receipts))}
        {row(t("day.slip.cancelled", { n: totals.cancelled }), money(-totals.cancelledAmount))}
        {row(t("day.slip.discounts"), money(-totals.discounts))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.shifts")}</p>
        {SHIFTS.map((s) => (
          <div key={s.id}>
            {row(`${pick(s.till, language)} · ${pick(s.cashier, language)}`, money(cents(s.counted - s.expected)))}
          </div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.expensesTitle")}</p>
        {day.expenses.map((e) => (
          <div key={e.id}>{row(t(`day.expenses.category.${e.category}`), money(e.amount))}</div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.safeTitle")}</p>
        {row(t("day.slip.safeOpening"), money(SAFE_OPENING))}
        {row(t("day.slip.safeIn"), money(into))}
        {row(t("day.slip.safeOut"), money(-out))}
        {countDiff !== null ? row(t("day.slip.safeCountDiff"), money(countDiff)) : null}
        {row(t("day.slip.safeEnd"), money(balance), true)}
      </div>
      {/* who closed the day, only once it is closed */}
      <p className="mt-4 text-center text-xs">{day.closedAt ? t("day.slip.closedBy", { name: pick(MANAGER, language), time: day.closedAt }) : t("day.slip.preview")}</p>
    </div>
  );
}

function ReportScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const day = useDay();

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={
          <>
            <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {Array.from({ length: 6 }, (_, i) => (
                <Skeleton key={i} className="h-24 w-full rounded-xl" />
              ))}
            </div>
            <Skeleton className="h-[480px] w-80 rounded-xl" />
          </>
        }
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("day.report.errorTitle")} />;
  if (state === "empty")
    return (
      <EmptyState
        className="rounded-xl border bg-card p-10"
        icon={CalendarCheck}
        title={t("day.report.emptyTitle")}
        description={t("day.report.emptyDesc")}
        action={
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href="/preview/day/close">{t("day.hub.close")}</Link>
          </Button>
        }
      />
    );

  const totals = dayTotals();
  // every cash difference of the day: the shifts' drawers, and the safe count at the close
  const cashDifference = cents(totals.cashDifference + (day.safeCounted === null ? 0 : day.safeCounted - safeBalance()));
  return (
    <div className="space-y-5">
      {/* POS-7.4: simple summary cards on screen */}
      <KpiCardGrid>
        <KpiCard icon={Banknote} label={t("day.report.sales")} value={money(totals.sales)} />
        <KpiCard icon={ReceiptText} label={t("day.report.receipts")} value={String(totals.receipts)} sub={t("day.report.cancelledSub", { n: totals.cancelled })} />
        <KpiCard icon={HandCoins} label={t("day.report.tips")} value={money(totals.tips)} />
        <KpiCard icon={Coins} label={t("day.report.expenses")} value={money(totals.expenses)} />
        <KpiCard icon={Landmark} label={t("day.report.safe")} value={money(day.safeCounted ?? safeBalance())} />
        <KpiCard icon={Scale} label={t("day.report.cashDifference")} value={money(cashDifference)} tone={cashDifference === 0 ? undefined : "warning"} />
      </KpiCardGrid>

      <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex justify-center rounded-xl bg-muted/50 p-4">
          <DaySlip />
        </div>
        <div className="space-y-3">
          {!day.closedAt ? <p className="rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">{t("day.report.notClosed")}</p> : null}
          <Button className={touch.comfortable} onClick={() => notify.success(t("day.report.printed"))}>
            <Printer /> {t("day.report.print")}
          </Button>
          <p className="text-xs text-muted-foreground">{t("payment.receiptPage.printedOn")}</p>
        </div>
      </div>
    </div>
  );
}

export default function ReportPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.day"
      back={{ href: "/preview/day", label: t("day.backToHub") }}
      title={t("day.report.title")}
      subtitle={t("day.report.subtitle")}
      width="max-w-6xl"
    >
      <React.Suspense>
        <ReportScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
