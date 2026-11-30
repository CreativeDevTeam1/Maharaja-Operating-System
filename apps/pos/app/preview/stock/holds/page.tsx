"use client";

import * as React from "react";
import Link from "next/link";
import { Hourglass } from "lucide-react";
import { Button, EmptyState, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { useBranchQuery } from "@/app/admin/admin-query";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type SentOrder } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { useDay, useGate, useName, useSkuQty } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.2 Open holds, against stockApi. Holds still open more than   */
/* 12 hours after the order was sent (abandoned checks). Nothing      */
/* resolves a hold on its own: the manager opens the order and marks  */
/* it served or cancels it.                                            */
/* ------------------------------------------------------------------ */

const loadOpenHolds = () => stockApi.listOpenHolds(12);

function HoldsScreen() {
  const { t } = usePosTranslation();
  const clock = useClock();
  const day = useDay();
  const name = useName();
  const qty = useSkuQty();
  const query = useBranchQuery(loadOpenHolds);
  const allowed = usePosCan(can("stock.read"));
  const { view, empty } = useGate({
    query,
    allowed,
    errorTitle: t("stock.holds.errorTitle"),
    loading: Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-28 w-full rounded-xl" />),
  });
  if (view) return view;

  const old = empty ? [] : (query.data ?? []);
  if (old.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={Hourglass} title={t("stock.holds.emptyTitle")} description={t("stock.holds.emptyDesc")} />;

  const where = (o: SentOrder) => (o.table ? t("payment.receipts.whereTable", { table: o.table, number: o.orderNumber }) : t("payment.receipts.whereTakeaway", { number: o.orderNumber }));

  return (
    <ul className="space-y-2">
      {old.map((order) => (
        <li key={order.orderId} className="flex flex-wrap items-start gap-3 rounded-xl border border-warning/40 bg-card px-4 py-3">
          <div className="min-w-0 flex-1 space-y-1">
            <p className="text-sm font-semibold">{where(order)}</p>
            {order.lines.map((l) => {
              // what this line holds; a no-break space keeps a quantity on the same line as its ingredient on a narrow screen
              const held = l.held.map((h) => `${name(h)}\u00a0${qty(h.qty, h).replaceAll(" ", "\u00a0")}`).join(" · ");
              return (
                <div key={l.lineId} className="text-sm">
                  <p>
                    {l.qty} × {name(l)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stock.holds.held", { items: held })}</p>
                </div>
              );
            })}
            <p className="text-xs font-medium text-warning-foreground">{t("stock.holds.since", { day: day(order.sentAtUtc), time: clock(order.sentAtUtc) })}</p>
          </div>
          <Button asChild variant="outline" className={touch.comfortable}>
            <Link href={`/preview/stock/serve?order=${order.orderNumber}`}>{t("stock.holds.open")}</Link>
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
