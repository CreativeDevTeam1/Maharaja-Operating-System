"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, RefreshCw } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import { Button, EmptyState, notify, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { taxApi, type FailedReceipt } from "@/lib/tax-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock, useMoney } from "../../payment/_parts";
import { StateView } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.2 Failed receipts list. Receipts the server couldn't send to */
/* the tax authority after its own retries, each with why and a Retry */
/* button. A receipt that goes through leaves the list. Data from     */
/* taxApi (mock until the E8 endpoints exist).                        */
/* ------------------------------------------------------------------ */

/** "NoResponse" -> the design's "noResponse" text. */
const reasonKey = (reason: string) => `tax.failed.reason.${reason.charAt(0).toLowerCase()}${reason.slice(1)}`;

function FailedScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const clock = useClock();
  /** undefined while loading. */
  const [rows, setRows] = React.useState<FailedReceipt[] | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);
  const [sending, setSending] = React.useState<string | null>(null);

  const load = React.useCallback(() => {
    setLoadError(false);
    setRows(undefined);
    taxApi.listFailed().then(setRows, () => setLoadError(true));
  }, []);
  React.useEffect(load, [load]);

  if (loadError) return <StateView state="error" errorTitle={t("tax.failed.errorTitle")} onRetry={load} />;
  if (!rows)
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      />
    );
  if (rows.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={CircleCheck} title={t("tax.failed.emptyTitle")} description={t("tax.failed.emptyDesc")} />;

  const where = (r: FailedReceipt) =>
    r.channel === "DineIn" ? t("payment.receipts.whereTable", { table: r.table ?? "", number: r.orderNumber }) : t(`payment.receipts.where${r.channel}`, { number: r.orderNumber });

  async function retry(r: FailedReceipt) {
    setSending(r.receiptId);
    try {
      await taxApi.retry(r.receiptId);
      setRows((all) => all?.filter((x) => x.receiptId !== r.receiptId));
      // the earlier "couldn't send" message for this receipt is no longer true
      notify.dismiss(`tax-retry-${r.receiptId}`);
      notify.success(t("tax.failed.sent", { number: r.receiptNumber }));
    } catch (e) {
      if (e instanceof ApiError && e.code === "TAX_SEND_FAILED") {
        const reason = (e.details as { reason?: string } | undefined)?.reason ?? r.reason;
        notify.error(t("tax.failed.failedAgain", { number: r.receiptNumber, reason: t(reasonKey(reason)) }), { id: `tax-retry-${r.receiptId}` });
      } else notify.error(e instanceof Error && e.message ? e.message : t("state.errorDesc"));
    } finally {
      setSending(null);
    }
  }

  return (
    <ul className="space-y-2">
      {rows.map((r) => (
        <li key={r.receiptId} className="flex flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
          <div className="min-w-0 flex-1 basis-56">
            <p className="text-sm font-semibold">
              <span dir="ltr">{r.receiptNumber}</span>
            </p>
            <p className="truncate text-xs text-muted-foreground">
              <span dir="ltr">{clock(r.issuedAtUtc)}</span> · {where(r)}
            </p>
            {/* why the last automatic try failed */}
            <p className="mt-1 flex items-center gap-1.5 text-xs font-medium text-destructive">
              <CircleAlert className="size-3.5 shrink-0" aria-hidden /> {t(reasonKey(r.reason))}
            </p>
          </div>
          <span className="text-sm font-bold">{money(r.totalPaid)}</span>
          <Button variant="outline" className={touch.comfortable} loading={sending === r.receiptId} loadingText={t("tax.failed.retry")} disabled={sending !== null} onClick={() => retry(r)}>
            <RefreshCw /> {t("tax.failed.retry")}
          </Button>
        </li>
      ))}
    </ul>
  );
}

export default function TaxFailedPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.tax"
      back={{ href: "/preview/tax", label: t("tax.backToHub") }}
      next={{ href: "/preview/day/close", label: t("day.close.title") }}
      title={t("tax.failed.title")}
      subtitle={t("tax.failed.subtitle")}
      width="max-w-4xl"
    >
      <FailedScreen />
    </PreviewPage>
  );
}
