"use client";

import * as React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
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

/** POS-8.1: today's receipts the tax authority hasn't received yet: the newest, still being sent, and the failed ones. */
export const PENDING = new Set<string>(["R-000456", "R-000457", ...FAILED.map((f) => f.receiptNo)]);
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
