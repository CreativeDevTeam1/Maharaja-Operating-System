"use client";

import * as React from "react";
import { useSearchParams } from "next/navigation";
import { CheckCheck, Printer, Utensils } from "lucide-react";
import { Badge, Button, EmptyState, notify, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { IN_KITCHEN, menuItem, pick, serveLines, StateView, useScreenState, useServed, type SentOrder } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.2 Served at the counter. Orders sent to the kitchen, line by */
/* line. Served, per line or for the whole order, uses up the held    */
/* ingredients; printing the guest check counts as served for every   */
/* line still in the kitchen. Demo data only.                          */
/* ------------------------------------------------------------------ */

function ServeScreen() {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const state = useScreenState();
  const focus = useSearchParams().get("order");
  const isServed = useServed();

  React.useEffect(() => {
    if (focus) document.getElementById(`order-${focus}`)?.scrollIntoView({ block: "center" });
  }, [focus]);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-36 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.serve.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={Utensils} title={t("stock.serve.emptyTitle")} description={t("stock.serve.emptyDesc")} />;

  const where = (o: SentOrder) => (o.table ? t("payment.receipts.whereTable", { table: o.table, number: o.number }) : t("payment.receipts.whereTakeaway", { number: o.number }));
  const day = (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long" });
  const name = (itemId: string) => pick(menuItem(itemId).name, language);

  function serveLine(line: { id: string; itemId: string }) {
    serveLines([line.id]);
    notify.success(t("stock.serve.lineDone", { item: name(line.itemId) }));
  }
  function serveAll(order: SentOrder) {
    serveLines(order.lines.map((l) => l.id));
    notify.success(t("stock.serve.orderDone", { number: order.number }));
  }

  return (
    <div className="space-y-3">
      {IN_KITCHEN.map((order) => {
        const left = order.lines.filter((l) => !isServed(l.id));
        return (
          <div key={order.number} id={`order-${order.number}`} className={cn("space-y-3 rounded-xl border bg-card p-4", focus === order.number ? "border-primary ring-2 ring-primary/20" : "border-border/70")}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-sm font-semibold">{where(order)}</p>
                <p className="text-xs text-muted-foreground">{t("stock.serve.sentAt", { day: day(order.sentAt), time: clock(order.sentAt) })}</p>
              </div>
              {left.length ? (
                <Button variant="outline" className={touch.comfortable} onClick={() => serveAll(order)}>
                  <CheckCheck /> {t("stock.serve.all")}
                </Button>
              ) : (
                <Badge variant="success">{t("stock.serve.served")}</Badge>
              )}
            </div>
            <ul className="space-y-2">
              {order.lines.map((l) => {
                const done = isServed(l.id);
                return (
                  <li key={l.id} className="flex flex-wrap items-center gap-3 rounded-lg border border-border/60 px-3 py-2">
                    <span className="min-w-0 flex-1 text-sm">
                      {l.qty} × {name(l.itemId)}
                    </span>
                    <Badge variant={done ? "success" : "secondary"}>{done ? t("stock.serve.served") : t("stock.serve.inKitchen")}</Badge>
                    {!done ? (
                      <Button size="sm" className={touch.control} onClick={() => serveLine(l)}>
                        {t("stock.serve.served")}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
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
