"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { CircleAlert, CircleCheck, CloudUpload, Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { BILL, type ReceiptData } from "../payment/_parts";

/* ------------------------------------------------------------------ */
/* POS-E8 shared parts: tax e-receipts and the daily summary package. */
/* Demo data only, built on the E6 design's receipts.                 */
/* ------------------------------------------------------------------ */

/** POS-8.2: receipts the branch gave up sending after its own retries, and why the last try failed. */
export const FAILED = [
  { receiptNo: "R-000453", reason: "noResponse" },
  { receiptNo: "R-000454", reason: "offline" },
] as const;

/** POS-8.1: where a receipt is with the tax authority. */
export type TaxStatus = "sent" | "waiting" | "failed";
/** The newest receipts, still being sent on their own. */
const WAITING = new Set(["R-000456", "R-000457"]);
export function taxStatus(receiptNo: string): TaxStatus {
  if (FAILED.some((f) => f.receiptNo === receiptNo)) return "failed";
  return WAITING.has(receiptNo) ? "waiting" : "sent";
}

const STATUS_ICON = {
  sent: { icon: CircleCheck, className: "text-success", label: "tax.receipts.sent" },
  waiting: { icon: CloudUpload, className: "text-muted-foreground", label: "tax.receipts.pending" },
  failed: { icon: CircleAlert, className: "text-destructive", label: "tax.receipts.failed" },
} as const;

/** The small icon next to a receipt number; its meaning is read out and shown on hover. */
export function TaxStatusIcon({ status, size = "size-4" }: { status: TaxStatus; size?: string }) {
  const { t } = usePosTranslation();
  const { icon: Icon, className, label } = STATUS_ICON[status];
  return (
    <span title={t(label)} className={cn("inline-flex", className)}>
      <Icon className={size} aria-hidden />
      <span className="sr-only">{t(label)}</span>
    </span>
  );
}

const LEGEND: Record<TaxStatus, string> = { sent: "tax.receipts.legendSent", waiting: "tax.receipts.legend", failed: "tax.receipts.legendFailed" };

/** What each receipt icon means, said once under a receipts list. */
export function TaxStatusLegend() {
  const { t } = usePosTranslation();
  return (
    <ul className="space-y-1 text-xs text-muted-foreground">
      {(["sent", "waiting", "failed"] as TaxStatus[]).map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <TaxStatusIcon status={s} size="size-3.5" /> {t(LEGEND[s])}
        </li>
      ))}
    </ul>
  );
}

/** POS-8.3: each day's summary package, newest first; today's waits for the day close. */
export const PACKAGES = [
  { daysAgo: 0, status: "waiting", sentAt: null },
  { daysAgo: 1, status: "sent", sentAt: "23:48" },
  { daysAgo: 2, status: "sent", sentAt: "23:41" },
  { daysAgo: 3, status: "sent", sentAt: "23:55" },
  { daysAgo: 4, status: "sent", sentAt: "23:37" },
  { daysAgo: 5, status: "sent", sentAt: "23:50" },
  { daysAgo: 6, status: "sent", sentAt: "23:44" },
] as const;
/** Demo: this receipt fails once more on the first Retry, so the screen can show that message too. */
export const FAILS_ONCE_MORE = "R-000454";

/** "Table 5 · order #1040", "Takeaway · order #1038": where a receipt's order came from, as on the E6 receipts list. */
export function useWhere() {
  const { t } = usePosTranslation();
  return (r: ReceiptData) => {
    const order = r.order ?? { type: "DineIn" as const, number: BILL.order, table: BILL.table };
    return order.type === "DineIn" ? t("payment.receipts.whereTable", { table: order.table ?? "", number: order.number }) : t(`payment.receipts.where${order.type}`, { number: order.number });
  };
}

/* --------------------------------- states --------------------------------- */

export type ScreenState = "ready" | "loading" | "empty" | "error" | "denied";
const STATES: ScreenState[] = ["loading", "empty", "error", "denied"];

/** The design's states, opened from the hub with ?state= so the client can see each one. */
export function useScreenState(): ScreenState {
  const raw = useSearchParams().get("state");
  return STATES.find((s) => s === raw) ?? "ready";
}

/** Loading, error and no-permission look the same on every E8 screen; empty is the screen's own. */
export function StateView({ state, errorTitle, loading }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode }) {
  const { t } = usePosTranslation();
  const router = useRouter();
  const pathname = usePathname();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? <Skeleton className="h-64 w-full rounded-xl" />}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={() => router.replace(pathname)} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("tax.deniedDesc")} />;
}
