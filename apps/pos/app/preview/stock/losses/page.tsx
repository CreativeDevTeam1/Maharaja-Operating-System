"use client";

import * as React from "react";
import { TrendingDown } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type LossPeriod, type LossRow, type LossSource } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useMoney } from "../../payment/_parts";
import { StateView, useScreenState } from "../_parts";
import { useName, useSkuQty } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.6 Loss view, against stockApi. For a period: waste from      */
/* orders, spoilage and expiry, and count differences, each in        */
/* quantity and EGP by stock item, with a total.                       */
/* ------------------------------------------------------------------ */

const PERIODS: { key: string; period: LossPeriod }[] = [
  { key: "today", period: "Today" },
  { key: "week", period: "Last7Days" },
  { key: "month", period: "Last30Days" },
];
const SOURCES: { key: string; source: LossSource }[] = [
  { key: "orders", source: "OrderWaste" },
  { key: "spoilage", source: "Spoilage" },
  { key: "counts", source: "CountDifference" },
];
const cents = (n: number) => Math.round(n * 100) / 100;

function LossesScreen() {
  const { t } = usePosTranslation();
  const money = useMoney();
  const qty = useSkuQty();
  const name = useName();
  const state = useScreenState();
  const allowed = usePosCan(can("stock.read"));
  const [period, setPeriod] = React.useState<LossPeriod>("Today");
  /** undefined while loading. */
  const [rows, setRows] = React.useState<LossRow[] | "error" | undefined>(undefined);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    if (state !== "ready" || !allowed) return;
    let live = true;
    stockApi.listLosses(period).then(
      (list) => live && setRows(list),
      () => live && setRows("error"),
    );
    return () => {
      live = false;
    };
  }, [period, attempt, state, allowed]);

  const skeleton = Array.from({ length: 3 }, (_, i) => <Skeleton key={i} className="h-40 w-full rounded-xl" />);
  if (state === "loading") return <StateView state="loading" errorTitle="" loading={skeleton} />;
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.losses.errorTitle")} />;
  if (state !== "empty" && !allowed) return <StateView state="denied" errorTitle={t("stock.losses.errorTitle")} />;

  const list = state === "empty" ? [] : rows;
  const sections = SOURCES.map(({ key, source }) => {
    const mine = Array.isArray(list) ? list.filter((r) => r.source === source) : [];
    return { key, rows: mine, subtotal: cents(mine.reduce((s, r) => s + r.cost, 0)) };
  });
  const total = cents(sections.reduce((s, x) => s + x.subtotal, 0));

  return (
    <div className="space-y-4">
      <div role="radiogroup" aria-label={t("stock.losses.period")} className="flex flex-wrap gap-2">
        {PERIODS.map((p) => (
          <Button key={p.key} type="button" role="radio" aria-checked={period === p.period} variant={period === p.period ? "default" : "outline"} className={touch.control} onClick={() => {
              setRows(undefined);
              setPeriod(p.period);
            }}>
            {t(`stock.losses.period.${p.key}`)}
          </Button>
        ))}
      </div>

      {list === undefined ? (
        <div className="space-y-3">{skeleton}</div>
      ) : list === "error" ? (
        <ErrorState className="rounded-xl border bg-card p-10" title={t("stock.losses.errorTitle")} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={() => {
            setRows(undefined);
            setAttempt((n) => n + 1);
          }} />
      ) : list.length === 0 ? (
        <EmptyState className="rounded-xl border bg-card p-10" icon={TrendingDown} title={t("stock.losses.emptyTitle")} description={t("stock.losses.emptyDesc")} />
      ) : (
        <>
          {sections.map(({ key, rows: mine, subtotal }) => (
            <Card key={key}>
              <CardHeader>
                <CardTitle className="text-base">{t(`stock.losses.source.${key}`)}</CardTitle>
              </CardHeader>
              <CardContent>
                {mine.length === 0 ? (
                  <p className="text-sm text-muted-foreground">{t("stock.losses.none")}</p>
                ) : (
                  <ul className="divide-y divide-border/60">
                    {mine.map((r) => (
                      <li key={r.skuId} className="flex items-center justify-between gap-3 py-2 text-sm">
                        <span className="min-w-0">
                          {name(r)} · {qty(r.qty, r)}
                        </span>
                        <span className="shrink-0 font-medium">{money(r.cost)}</span>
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
