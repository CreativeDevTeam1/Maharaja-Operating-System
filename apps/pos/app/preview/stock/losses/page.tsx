"use client";

import * as React from "react";
import { TrendingDown } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "../../payment/_parts";
import { cents, lineCost, LOSS_SOURCES, LOSSES, pick, StateView, stockItem, useQty, useScreenState, type LossSource } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.6 Loss view. For a period: waste from orders, spoilage and   */
/* expiry, and count differences, each in quantity and EGP by stock   */
/* item, with a total. Demo data only.                                 */
/* ------------------------------------------------------------------ */

const PERIODS = { today: 1, week: 7, month: 30 } as const;
type Period = keyof typeof PERIODS;

function LossesScreen() {
  const { t, language } = usePosTranslation();
  const money = useMoney();
  const qty = useQty();
  const state = useScreenState();
  const [period, setPeriod] = React.useState<Period>("today");

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.losses.errorTitle")} />;

  const inPeriod = state === "empty" ? [] : LOSSES.filter((l) => l.daysAgo < PERIODS[period]);
  /** One row per stock item within a source, quantities added up. */
  const bySource = (source: LossSource) => {
    const sum = new Map<string, number>();
    for (const l of inPeriod.filter((x) => x.source === source)) sum.set(l.stockId, (sum.get(l.stockId) ?? 0) + l.qty);
    return [...sum].map(([stockId, q]) => ({ stockId, qty: q, value: lineCost(stockId, q) }));
  };
  const sections = LOSS_SOURCES.map((source) => {
    const rows = bySource(source);
    return { source, rows, subtotal: cents(rows.reduce((s, r) => s + r.value, 0)) };
  });
  const total = cents(sections.reduce((s, x) => s + x.subtotal, 0));

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={t("stock.losses.period")} className="flex flex-wrap gap-2">
        {(Object.keys(PERIODS) as Period[]).map((p) => (
          <Button key={p} type="button" role="radio" aria-checked={period === p} variant={period === p ? "default" : "outline"} className={touch.control} onClick={() => setPeriod(p)}>
            {t(`stock.losses.period.${p}`)}
          </Button>
        ))}
      </div>

      {inPeriod.length === 0 ? (
        <EmptyState className="rounded-xl border bg-card p-10" icon={TrendingDown} title={t("stock.losses.emptyTitle")} description={t("stock.losses.emptyDesc")} />
      ) : (
        <>
          {sections.map(({ source, rows, subtotal }) => (
            <Card key={source}>
              <CardHeader>
                <CardTitle className="text-base">{t(`stock.losses.source.${source}`)}</CardTitle>
              </CardHeader>
              <CardContent>
                {rows.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("stock.losses.none")}</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {rows.map((r) => (
                      <li key={r.stockId} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="min-w-0">
                          {pick(stockItem(r.stockId).name, language)} · {qty(r.qty, stockItem(r.stockId).unit)}
                        </span>
                        <span className="shrink-0 font-medium">{money(r.value)}</span>
                      </li>
                    ))}
                    <li className="flex items-center justify-between gap-3 pt-2 text-sm font-semibold">
                      <span>{t("stock.losses.subtotal")}</span>
                      <span>{money(subtotal)}</span>
                    </li>
                  </ul>
                )}
              </CardContent>
            </Card>
          ))}
          <div className="flex items-center justify-between gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-base font-bold">
            <span>{t("stock.losses.total")}</span>
            <span>{money(total)}</span>
          </div>
        </>
      )}
    </div>
  );
}

export default function LossesPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage appNameKey="nav.stock" back={{ href: "/preview/stock", label: t("stock.backToHub") }} title={t("stock.losses.title")} subtitle={t("stock.losses.subtitle")} width="max-w-4xl">
      <React.Suspense>
        <LossesScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
