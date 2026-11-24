"use client";

import * as React from "react";
import { CloudUpload, ReceiptText } from "lucide-react";
import { Badge, EmptyState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { receiptTotals, TODAY_RECEIPTS, useMoney, type ReceiptData } from "../../payment/_parts";
import { PENDING, StateView, useScreenState } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.1 Tax e-receipt submission with retry. The cashier's list of */
/* today's receipts, as on the E6 receipts screen: no tax steps, only */
/* a small icon on a receipt that is still waiting to be sent. The    */
/* branch keeps retrying on its own. Demo data only.                  */
/* ------------------------------------------------------------------ */

function ReceiptsScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const state = useScreenState();

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("payment.receipts.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={ReceiptText} title={t("payment.receipts.emptyTitle")} description={t("payment.receipts.emptyDesc")} />;

  const receipts = [...TODAY_RECEIPTS].reverse();
  const where = (r: ReceiptData) => {
    const order = r.order ?? { type: "DineIn" as const, number: "1042", table: "7" };
    return order.type === "DineIn" ? t("payment.receipts.whereTable", { table: order.table ?? "", number: order.number }) : t(`payment.receipts.where${order.type}`, { number: order.number });
  };
  const methods = (r: ReceiptData) => [...new Set(r.payments.map((p) => t(`payment.method.${p.method}`)))].join(" + ");

  return (
    <div className="space-y-3">
      <ul className="space-y-2">
        {receipts.map((r) => {
          const cancelled = Boolean(r.cancelled);
          const pending = PENDING.has(r.receiptNo);
          return (
            <li
              key={r.receiptNo}
              className={cn("flex min-h-16 items-center gap-3 rounded-xl border bg-card px-4 py-3", cancelled ? "border-destructive/40 bg-destructive/[0.03]" : "border-border/70")}
            >
              <div className="min-w-0 flex-1">
                <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                  <span dir="ltr">{r.receiptNo}</span>
                  {/* POS-8.1: the only sign of tax on the cashier's screen */}
                  {pending ? (
                    <span title={t("tax.receipts.pending")} className="inline-flex text-muted-foreground">
                      <CloudUpload className="size-4" aria-hidden />
                      <span className="sr-only">{t("tax.receipts.pending")}</span>
                    </span>
                  ) : null}
                  {cancelled ? <Badge variant="destructive">{t("payment.receipts.cancelledBadge")}</Badge> : null}
                </p>
                <p className="truncate text-xs text-muted-foreground">
                  <span dir="ltr">{r.time.slice(-5)}</span> · {where(r)} · {methods(r)}
                </p>
              </div>
              <span className={cn("text-sm font-bold", cancelled && "text-muted-foreground line-through")}>{money(receiptTotals(r).totals.due)}</span>
            </li>
          );
        })}
      </ul>
      {/* what the icon means, said once under the list */}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <CloudUpload className="size-3.5 shrink-0" aria-hidden /> {t("tax.receipts.legend")}
      </p>
    </div>
  );
}

export default function TaxReceiptsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.tax"
      back={{ href: "/preview/tax", label: t("tax.backToHub") }}
      next={{ href: "/preview/tax/failed", label: t("tax.failed.title") }}
      title={t("tax.receipts.title")}
      subtitle={t("tax.receipts.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <ReceiptsScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
