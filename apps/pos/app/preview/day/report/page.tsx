"use client";

import * as React from "react";
import Link from "next/link";
import { Banknote, CalendarCheck, Coins, HandCoins, Landmark, Printer, ReceiptText, Scale } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import { Button, EmptyState, KpiCard, KpiCardGrid, notify, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { dayApi, type DayReport } from "@/lib/day-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { StateView, useMoney } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-7.4 Day-close slip and first reports. Simple summary cards on  */
/* screen, and the slip as it comes out of the 80 mm printer, with the */
/* day's totals at the top. Every number is the server's.             */
/* ------------------------------------------------------------------ */

function DaySlip({ report }: { report: DayReport }) {
  const { t } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  const date = new Date(`${report.businessDate}T00:00:00`).toLocaleDateString("en-GB", { day: "2-digit", month: "2-digit", year: "numeric" });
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
        {row(t("day.report.sales"), money(report.sales), true)}
        {row(t("day.slip.cash"), money(report.cash))}
        {row(t("day.slip.card"), money(report.card))}
        {row(t("day.slip.wallet"), money(report.wallet))}
        {row(t("day.report.tips"), money(report.tips))}
        {row(t("day.report.expenses"), money(-report.expensesTotal))}
        {row(t("day.slip.safeEnd"), money(report.safe.closing), true)}
      </div>
      <div className="mt-3 space-y-1 text-sm">
        {row(t("day.slip.receipts"), String(report.receipts))}
        {row(t("day.slip.cancelled", { n: report.cancelledReceipts }), money(-report.cancelledAmount))}
        {row(t("day.slip.discounts"), money(-report.discounts))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.shifts")}</p>
        {report.shifts.map((s, i) => (
          <div key={i}>{row(`${s.drawerName} · ${s.cashierName}`, money(s.difference))}</div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.expensesTitle")}</p>
        {report.expenses.map((e, i) => (
          <div key={i}>{row(t(`day.expenses.category.${e.category.toLowerCase()}`), money(e.amount))}</div>
        ))}
      </div>
      <div className="mt-3 space-y-1 border-t border-black pt-2 text-sm">
        <p className="text-xs font-bold">{t("day.slip.safeTitle")}</p>
        {row(t("day.slip.safeOpening"), money(report.safe.opening))}
        {row(t("day.slip.safeIn"), money(report.safe.totalIn))}
        {row(t("day.slip.safeOut"), money(-report.safe.totalOut))}
        {report.safe.countDifference !== null ? row(t("day.slip.safeCountDiff"), money(report.safe.countDifference)) : null}
        {row(t("day.slip.safeEnd"), money(report.safe.closing), true)}
      </div>
      {/* who closed the day, only once it is closed */}
      <p className="mt-4 text-center text-xs">{report.closed ? t("day.slip.closedBy", { name: report.closed.closedByName, time: clock(report.closed.closedAtUtc) }) : t("day.slip.preview")}</p>
    </div>
  );
}

function ReportScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  /** undefined while loading. */
  const [report, setReport] = React.useState<DayReport | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  /** The branch has no business day yet (never opened), so there is nothing to show. */
  const [noDay, setNoDay] = React.useState(false);
  const [printing, setPrinting] = React.useState(false);

  const load = React.useCallback(() => {
    setLoadError(false);
    setNoDay(false);
    setReport(undefined);
    dayApi.getReport().then(setReport, (e) => (e instanceof ApiError && e.code === "NO_BUSINESS_DAY" ? setNoDay(true) : setLoadError(true)));
  }, []);
  React.useEffect(load, [load]);

  async function print() {
    setPrinting(true);
    try {
      await dayApi.printSlip();
      notify.success(t("day.report.printed"));
    } catch (e) {
      notify.error(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setPrinting(false);
    }
  }

  if (loadError) return <StateView state="error" errorTitle={t("day.report.errorTitle")} onRetry={load} />;
  if (noDay)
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
  if (!report)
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

  return (
    <div className="space-y-5">
      {/* POS-7.4: simple summary cards on screen */}
      <KpiCardGrid>
        <KpiCard icon={Banknote} label={t("day.report.sales")} value={money(report.sales)} />
        <KpiCard icon={ReceiptText} label={t("day.report.receipts")} value={String(report.receipts)} sub={t("day.report.cancelledSub", { n: report.cancelledReceipts })} />
        <KpiCard icon={HandCoins} label={t("day.report.tips")} value={money(report.tips)} />
        <KpiCard icon={Coins} label={t("day.report.expenses")} value={money(report.expensesTotal)} />
        <KpiCard icon={Landmark} label={t("day.report.safe")} value={money(report.safe.closing)} />
        {/* every cash difference of the day: the shifts' drawers, and the safe count at the close */}
        <KpiCard icon={Scale} label={t("day.report.cashDifference")} value={money(report.cashDifference)} tone={report.cashDifference === 0 ? undefined : "warning"} />
      </KpiCardGrid>

      <div className="grid gap-5 md:grid-cols-[auto_minmax(0,1fr)]">
        <div className="flex justify-center rounded-xl bg-muted/50 p-4">
          <DaySlip report={report} />
        </div>
        <div className="space-y-3">
          {!report.closed ? <p className="rounded-xl border border-warning/30 bg-warning/[0.06] p-3 text-sm">{t("day.report.notClosed")}</p> : null}
          <Button className={touch.comfortable} disabled={printing} onClick={print}>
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
