"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, RefreshCw } from "lucide-react";
import { Button, EmptyState, notify, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { receiptTotals, TODAY_RECEIPTS, useMoney, type ReceiptData } from "../../payment/_parts";
import { FAILED, FAILS_ONCE_MORE, StateView, useScreenState } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.2 Failed receipts list. Receipts the branch couldn't send to */
/* the tax authority after its own retries, each with why and a Retry */
/* button. A receipt that goes through leaves the list. Demo data only.*/
/* ------------------------------------------------------------------ */

function FailedScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();
  const [left, setLeft] = React.useState<string[]>(() => FAILED.map((f) => f.receiptNo));
  const [sending, setSending] = React.useState<string | null>(null);
  const triedOnce = React.useRef(new Set<string>());

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("tax.failed.errorTitle")} />;

  const rows = state === "empty" ? [] : FAILED.filter((f) => left.includes(f.receiptNo));
  if (rows.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={CircleCheck} title={t("tax.failed.emptyTitle")} description={t("tax.failed.emptyDesc")} />;

  const receipt = (no: string) => TODAY_RECEIPTS.find((r) => r.receiptNo === no) as ReceiptData;
  const where = (r: ReceiptData) => {
    const order = r.order ?? { type: "DineIn" as const, number: "1042", table: "7" };
    return order.type === "DineIn" ? t("payment.receipts.whereTable", { table: order.table ?? "", number: order.number }) : t(`payment.receipts.where${order.type}`, { number: order.number });
  };

  async function retry(no: string, reason: string) {
    setSending(no);
    await new Promise((r) => setTimeout(r, 900));
    setSending(null);
    // demo: one receipt fails once more, then goes through on the next try
    if (no === FAILS_ONCE_MORE && !triedOnce.current.has(no)) {
      triedOnce.current.add(no);
      notify.error(t("tax.failed.failedAgain", { number: no, reason: t(`tax.failed.reason.${reason}`) }), { id: `tax-retry-${no}` });
      return;
    }
    setLeft((l) => l.filter((x) => x !== no));
    // the earlier "couldn't send" message for this receipt is no longer true
    notify.dismiss(`tax-retry-${no}`);
    notify.success(t("tax.failed.sent", { number: no }));
  }

  return (
    <ul className="space-y-2">
      {rows.map((f) => {
        const r = receipt(f.receiptNo);
        return (
          <li key={f.receiptNo} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
            <div className="min-w-0 flex-1 basis-56">
              <p className="text-sm font-semibold">
                <span dir="ltr">{f.receiptNo}</span>
              </p>
              <p className="truncate text-xs text-muted-foreground">
                <span dir="ltr">{r.time.slice(-5)}</span> · {where(r)}
              </p>
              {/* why the last automatic try failed */}
              <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-destructive">
                <CircleAlert className="size-3.5 shrink-0" aria-hidden /> {t(`tax.failed.reason.${f.reason}`)}
              </p>
            </div>
            <span className="text-sm font-bold">{money(receiptTotals(r).totals.due)}</span>
            <Button variant="outline" className={touch.comfortable} loading={sending === f.receiptNo} disabled={sending !== null} onClick={() => retry(f.receiptNo, f.reason)}>
              <RefreshCw /> {t("tax.failed.retry")}
            </Button>
          </li>
        );
      })}
    </ul>
  );
}

export default function TaxFailedPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.tax"
      back={{ href: "/preview/tax", label: t("tax.backToHub") }}
      next={{ href: "/preview/tax/close", label: t("tax.package.screenTitle") }}
      title={t("tax.failed.title")}
      subtitle={t("tax.failed.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <FailedScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
