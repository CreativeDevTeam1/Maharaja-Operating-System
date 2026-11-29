"use client";

import * as React from "react";
import Link from "next/link";
import { Hourglass } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { menuItem, OLD_ORDERS, pick, portionNeeds, StateView, stockItem, useQty, useScreenState, useServed, type SentOrder } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.2 Open holds. Holds still open more than 12 hours after the  */
/* order was sent (abandoned checks). Nothing resolves a hold on its  */
/* own: the manager opens the order and marks it served or cancels it. */
/* Demo data only.                                                    */
/* ------------------------------------------------------------------ */

function HoldsScreen() {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const qty = useQty();
  const state = useScreenState();
  const isServed = useServed();

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-28 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.holds.errorTitle")} />;

  // a served line is no longer held; an order with nothing left on hold leaves the list
  const old =
    state === "empty"
      ? []
      : OLD_ORDERS.map((o) => ({ ...o, lines: o.lines.filter((l) => !isServed(l.id)) }))
          .filter((o) => o.lines.length > 0);
  if (old.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={Hourglass} title={t("stock.holds.emptyTitle")} description={t("stock.holds.emptyDesc")} />;

  const where = (o: SentOrder) => (o.table ? t("payment.receipts.whereTable", { table: o.table, number: o.number }) : t("payment.receipts.whereTakeaway", { number: o.number }));
  const day = (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long" });

  return (
    <ul className="space-y-2">
      {old.map((order) => (
        <li key={order.number} className="flex flex-wrap items-start gap-3 rounded-xl border border-warning/40 bg-card px-4 py-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{where(order)}</p>
            {order.lines.map((l) => {
              const item = menuItem(l.itemId);
              // what this line holds: each ingredient times the line's quantity; a no-break space keeps
              // a quantity on the same line as its ingredient on a narrow screen
              const held = portionNeeds(item)
                .map((n) => `${pick(stockItem(n.stockId).name, language)}\u00a0${qty(n.qty * l.qty, stockItem(n.stockId).unit).replaceAll(" ", "\u00a0")}`)
                .join(" · ");
              return (
                <div key={l.id} className="text-sm">
                  <p>
                    {l.qty} × {pick(item.name, language)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stock.holds.held", { items: held })}</p>
                </div>
              );
            })}
            <p className="text-xs font-medium text-warning-foreground">{t("stock.holds.since", { day: day(order.sentAt), time: clock(order.sentAt) })}</p>
          </div>
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href={`/preview/stock/serve?order=${order.number}`}>{t("stock.holds.open")}</Link>
          </Button>
        </li>
      ))}
    </ul>
  );
}

export default function HoldsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.stock" back={{ href: "/preview/stock", label: t("stock.backToHub") }} next={{ href: "/preview/stock/spoilage", label: t("stock.spoil.title") }} title={t("stock.holds.title")} subtitle={t("stock.holds.subtitle")} width="max-w-4xl">
      <React.Suspense>
        <HoldsScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
