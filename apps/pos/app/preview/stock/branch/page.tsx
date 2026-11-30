"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Hourglass, Warehouse } from "lucide-react";
import { Badge, Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { useBranchQuery } from "@/app/admin/admin-query";
import { can, usePosCan } from "@/lib/auth";
import { stockApi, type MovementKind, type SkuRef, type StockBalance, type StockMovement } from "@/lib/stock-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { useGate, useName, useSkuQty } from "../_live";

/* ------------------------------------------------------------------ */
/* POS-9.2 Branch stock, against stockApi. Each stock item's on hand, */
/* on hold, available and in transit (consumables too: they're       */
/* ordered like any item, POS-9.4), its movement history, and the     */
/* open holds older than 12 hours.                                     */
/* ------------------------------------------------------------------ */

const KIND_KEY: Record<MovementKind, string> = { Receipt: "receipt", Consumed: "consumed", OrderWaste: "orderWaste", Spoilage: "spoilage", CountDifference: "count" };

/** The movement history of one stock item, newest first, with the balance after each movement. */
function HistoryDialog({ item, onClose }: { item: SkuRef; onClose: () => void }) {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const qty = useSkuQty();
  const name = useName();
  const [rows, setRows] = React.useState<StockMovement[] | "error" | null>(null);
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let live = true;
    stockApi.listMovements(item.skuId).then(
      (list) => live && setRows(list),
      () => live && setRows("error"),
    );
    return () => {
      live = false;
    };
  }, [item.skuId, attempt]);

  const date = (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
  const num = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 3, signDisplay: "exceptZero" }).format(n);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("stock.branch.historyTitle", { name: name(item) })}</DialogTitle>
          <DialogDescription>{t("stock.branch.historyDesc")}</DialogDescription>
        </DialogHeader>
        {rows === null ? (
          <Skeleton className="h-48 w-full rounded-xl" />
        ) : rows === "error" ? (
          <ErrorState
            className="rounded-xl border p-6"
            title={t("stock.count.errorTitle")}
            description={t("state.errorDesc")}
            retryLabel={t("common.retry")}
            onRetry={() => {
              setRows(null);
              setAttempt((n) => n + 1);
            }}
          />
        ) : rows.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("stock.branch.historyEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
            {rows.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold">
                    {t(`stock.branch.kind.${KIND_KEY[m.kind]}`)}
                    {m.reference ? <span className="font-normal text-muted-foreground"> · {t(m.kind === "Receipt" ? "stock.branch.refRequest" : "stock.branch.refOrder", { ref: m.reference })}</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {date(m.atUtc)} · <span dir="ltr">{clock(m.atUtc)}</span> · {m.byName}
                  </p>
                </div>
                <div className="shrink-0 text-end">
                  <p className={cn("text-sm font-semibold", m.qty < 0 ? "text-destructive" : "text-success-foreground")}>
                    <bdi dir="ltr">{num(m.qty)}</bdi> {language === "ar" ? item.unitNameAr : item.unitNameEn}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stock.branch.after", { qty: qty(m.balanceAfter, item) })}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" className={touch.comfortable}>
              {t("common.close")}
            </Button>
          </DialogClose>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/** The balances and how many orders are held too long, in one load. */
const loadBranch = async () => {
  const [balances, holds] = await Promise.all([stockApi.listBalances(), stockApi.listOpenHolds(12)]);
  return { balances, oldHolds: holds.length };
};

function BranchStockScreen() {
  const { t } = usePosTranslation();
  const qty = useSkuQty();
  const name = useName();
  const query = useBranchQuery(loadBranch);
  const allowed = usePosCan(can("stock.read"));
  const [open, setOpen] = React.useState<StockBalance | null>(null);
  const { view, empty } = useGate({
    query,
    allowed,
    errorTitle: t("stock.count.errorTitle"),
    loading: Array.from({ length: 5 }, (_, i) => <Skeleton key={i} className="h-20 w-full rounded-xl" />),
  });
  if (view) return view;

  const items = empty ? [] : (query.data?.balances ?? []).filter((s) => s.onHand > 0 || s.inTransit > 0);
  if (items.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={Warehouse} title={t("stock.branch.emptyTitle")} description={t("stock.branch.emptyDesc")} />;
  const oldHolds = query.data?.oldHolds ?? 0;

  return (
    <div className="space-y-3">
      {/* POS-9.2: holds nothing resolves on its own, on the stock screen where the manager sees them */}
      {oldHolds ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/[0.08] px-4 py-3">
          <p className="flex items-center gap-2 text-sm">
            <Hourglass className="size-4 shrink-0" aria-hidden /> {t("stock.branch.oldHolds", { n: oldHolds })}
          </p>
          <Button asChild variant="outline" className={touch.control}>
            <Link href="/preview/stock/holds">{t("stock.branch.openHolds")}</Link>
          </Button>
        </div>
      ) : null}

      <ul className="space-y-2">
        {items.map((s) => {
          const figure = (label: string, value: number, strong = false) => (
            <div>
              <dt className="text-xs text-muted-foreground">{label}</dt>
              <dd className={cn(strong && "font-semibold")}>{qty(value, s)}</dd>
            </div>
          );
          return (
            <li key={s.skuId}>
              <button
                type="button"
                onClick={() => setOpen(s)}
                aria-label={t("stock.branch.historyTitle", { name: name(s) })}
                className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-start transition-colors hover:border-primary"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {name(s)} <Badge variant="secondary">{t(`menu.stock.type.${s.classification.toLowerCase()}`)}</Badge>
                  </p>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                    {figure(t("stock.branch.onHand"), s.onHand)}
                    {figure(t("stock.branch.onHold"), s.onHold)}
                    {figure(t("stock.branch.available"), s.available, true)}
                    {figure(t("stock.branch.inTransit"), s.inTransit)}
                  </dl>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("stock.branch.note")}</p>

      {open ? <HistoryDialog key={open.skuId} item={open} onClose={() => setOpen(null)} /> : null}
    </div>
  );
}

export default function BranchStockPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.stock"
      back={{ href: "/preview/stock", label: t("stock.backToHub") }}
      next={{ href: "/preview/stock/holds", label: t("stock.holds.title") }}
      title={t("stock.branch.title")}
      subtitle={t("stock.branch.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <BranchStockScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
