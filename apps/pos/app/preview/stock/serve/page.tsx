"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { CheckCheck, Printer, Utensils } from "lucide-react";
import { Badge, Button, EmptyState, notify, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { attempt, useBranchQuery } from "@/app/admin/admin-query";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type SentOrder } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { useDay, useGate, useName } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.2 Served at the counter, against stockApi. Orders sent to    */
/* the kitchen, line by line. Served, per line or for the whole       */
/* order, uses up the held ingredients; printing the guest check      */
/* counts as served for every line still in the kitchen.              */
/* ------------------------------------------------------------------ */

function ServeScreen() {
  const { t } = usePosTranslation();
  const clock = useClock();
  const day = useDay();
  const name = useName();
  const focus = useSearchParams().get("order");
  const query = useBranchQuery(stockApi.listInKitchen);
  const allowed = usePosCan(can("order.create"));
  const [busy, setBusy] = React.useState<string | null>(null);
  const { view, empty } = useGate({
    query,
    allowed,
    errorTitle: t("stock.serve.errorTitle"),
    loading: Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-36 w-full rounded-xl" />),
  });

  const orders = empty ? [] : (query.data ?? []);
  React.useEffect(() => {
    if (focus && orders.length) document.getElementById(`order-${focus}`)?.scrollIntoView({ block: "center" });
  }, [focus, orders.length]);

  if (view) return view;
  if (orders.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={Utensils} title={t("stock.serve.emptyTitle")} description={t("stock.serve.emptyDesc")} />;

  const where = (o: SentOrder) => (o.table ? t("payment.receipts.whereTable", { table: o.table, number: o.orderNumber }) : t("payment.receipts.whereTakeaway", { number: o.orderNumber }));

  async function serve(order: SentOrder, lineId?: string) {
    setBusy(lineId ?? order.orderId);
    const result = await attempt(() => stockApi.serve(order.orderId, lineId ? [lineId] : []));
    setBusy(null);
    if (!result.ok) return;
    query.setData(orders.map((o) => (o.orderId === order.orderId ? result.value : o)));
    const line = order.lines.find((l) => l.lineId === lineId);
    notify.success(line ? t("stock.serve.lineDone", { item: name(line) }) : t("stock.serve.orderDone", { number: order.orderNumber }));
  }

  return (
    <div className="space-y-3">
      {orders.map((order) => {
        const left = order.lines.filter((l) => !l.served);
        return (
          <div key={order.orderId} id={`order-${order.orderNumber}`} className={cn("space-y-3 rounded-xl border bg-card p-4", focus === order.orderNumber ? "border-primary ring-2 ring-primary/20" : "border-border/70")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{where(order)}</p>
                <p className="text-xs text-muted-foreground">{t("stock.serve.sentAt", { day: day(order.sentAtUtc), time: clock(order.sentAtUtc) })}</p>
              </div>
              {left.length ? (
                <Button variant="outline" className={touch.comfortable} loading={busy === order.orderId} loadingText={t("stock.serve.all")} disabled={busy !== null} onClick={() => serve(order)}>
                  <CheckCheck /> {t("stock.serve.all")}
                </Button>
              ) : (
                <Badge variant="success">{t("stock.serve.served")}</Badge>
              )}
            </div>
            <ul className="space-y-2">
              {order.lines.map((l) => (
                <li key={l.lineId} className="flex flex-wrap items-center gap-3 rounded-lg border border-border/60 px-3 py-2">
                  <span className="min-w-0 flex-1 text-sm">
                    {l.qty} × {name(l)}
                  </span>
                  <Badge variant={l.served ? "success" : "secondary"}>{l.served ? t("stock.serve.served") : t("stock.serve.inKitchen")}</Badge>
                  {!l.served ? (
                    <Button size="sm" className={touch.control} loading={busy === l.lineId} loadingText={t("stock.serve.served")} disabled={busy !== null} onClick={() => serve(order, l.lineId)}>
                      {t("stock.serve.served")}
                    </Button>
                  ) : null}
                </li>
              ))}
            </ul>
          </div>
        );
      })}
      {/* the other way a line is served: printing the guest check */}
      <p className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <Printer className="size-3.5 shrink-0" aria-hidden /> {t("stock.serve.printNote")}
      </p>
    </div>
  );
}

export default function ServePreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.stock"
      back={{ href: "/preview/stock", label: t("stock.backToHub") }}
      next={{ href: "/preview/stock/branch", label: t("stock.branch.title") }}
      title={t("stock.serve.title")}
      subtitle={t("stock.serve.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <ServeScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
