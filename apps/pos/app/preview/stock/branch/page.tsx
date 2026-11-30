"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronRight, Hourglass, Warehouse } from "lucide-react";
import { Badge, Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, EmptyState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { AVAILABLE, IN_TRANSIT, LINKABLE_ITEMS, MOVEMENTS, OLD_ORDERS, ON_HAND, onHold, pick, StateView, stockItem, useQty, useScreenState, type StockItem } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.2 Branch stock. Each stock item's on hand, on hold,          */
/* available and in transit (consumables too: they're ordered like    */
/* any item, POS-9.4), its movement history, and the open holds older */
/* than 12 hours. Demo data only.                                     */
/* ------------------------------------------------------------------ */

/** One stock item's movements, newest first, each with the balance it left: a running total from the oldest. */
function historyOf(stockId: string) {
  const oldestFirst = MOVEMENTS.filter((m) => m.stockId === stockId).sort((a, b) => Date.parse(a.atUtc) - Date.parse(b.atUtc));
  return oldestFirst.map((m, i) => ({ ...m, after: oldestFirst.slice(0, i + 1).reduce((sum, x) => sum + x.qty, 0) })).reverse();
}

/** The movement history of one stock item, newest first, with the balance after each movement. */
function HistoryDialog({ item, onClose }: { item: StockItem; onClose: () => void }) {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  const qty = useQty();
  const rows = historyOf(item.id);
  const date = (iso: string) => new Date(iso).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });
  const num = (n: number) => new Intl.NumberFormat("en-US", { maximumFractionDigits: 3, signDisplay: "exceptZero" }).format(n);

  return (
    <Dialog open onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-2xl">
        <DialogHeader>
          <DialogTitle>{t("stock.branch.historyTitle", { name: pick(item.name, language) })}</DialogTitle>
          <DialogDescription>{t("stock.branch.historyDesc")}</DialogDescription>
        </DialogHeader>
        {rows.length === 0 ? (
          <p className="rounded-xl border border-dashed p-6 text-center text-sm text-muted-foreground">{t("stock.branch.historyEmpty")}</p>
        ) : (
          <ul className="divide-y divide-border/60 rounded-xl border border-border/70">
            {rows.map((m) => (
              <li key={m.id} className="flex items-start justify-between gap-3 px-4 py-3">
                <div className="min-w-0 space-y-0.5">
                  <p className="text-sm font-semibold">
                    {t(`stock.branch.kind.${m.kind}`)}
                    {m.ref ? <span className="font-normal text-muted-foreground"> · {t(m.kind === "receipt" ? "stock.branch.refRequest" : "stock.branch.refOrder", { ref: m.ref })}</span> : null}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {date(m.atUtc)} · <span dir="ltr">{clock(m.atUtc)}</span> · {m.byName}
                  </p>
                </div>
                <div className="shrink-0 text-end">
                  <p className={cn("text-sm font-semibold", m.qty < 0 ? "text-destructive" : "text-success-foreground")}>
                    <bdi dir="ltr">{num(m.qty)}</bdi> {t(`stock.unit.${item.unit}`)}
                  </p>
                  <p className="text-xs text-muted-foreground">{t("stock.branch.after", { qty: qty(m.after, item.unit) })}</p>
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

function BranchStockScreen() {
  const { t, language } = usePosTranslation();
  const qty = useQty();
  const state = useScreenState();
  const [openId, setOpenId] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 5 }, (_, i) => (
          <Skeleton key={i} className="h-20 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.count.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={Warehouse} title={t("stock.branch.emptyTitle")} description={t("stock.branch.emptyDesc")} />;

  const items = LINKABLE_ITEMS.filter((s) => (ON_HAND[s.id] ?? 0) > 0 || (IN_TRANSIT[s.id] ?? 0) > 0);
  const open = openId ? stockItem(openId) : null;

  return (
    <div className="space-y-3">
      {/* POS-9.2: holds nothing resolves on its own, on the stock screen where the manager sees them */}
      {OLD_ORDERS.length ? (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-warning/40 bg-warning/[0.08] px-4 py-3">
          <p className="flex items-center gap-2 text-sm">
            <Hourglass className="size-4 shrink-0" aria-hidden /> {t("stock.branch.oldHolds", { n: OLD_ORDERS.length })}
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
              <dd className={cn(strong && "font-semibold")}>{qty(value, s.unit)}</dd>
            </div>
          );
          return (
            <li key={s.id}>
              <button
                type="button"
                onClick={() => setOpenId(s.id)}
                aria-label={t("stock.branch.historyTitle", { name: pick(s.name, language) })}
                className="flex w-full items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3 text-start transition-colors hover:border-primary"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                    {pick(s.name, language)} <Badge variant="secondary">{t(`menu.stock.type.${s.type}`)}</Badge>
                  </p>
                  <dl className="grid grid-cols-2 gap-x-4 gap-y-1 text-sm sm:grid-cols-4">
                    {figure(t("stock.branch.onHand"), ON_HAND[s.id] ?? 0)}
                    {figure(t("stock.branch.onHold"), onHold(s.id))}
                    {figure(t("stock.branch.available"), AVAILABLE[s.id] ?? ON_HAND[s.id] ?? 0, true)}
                    {figure(t("stock.branch.inTransit"), IN_TRANSIT[s.id] ?? 0)}
                  </dl>
                </div>
                <ChevronRight className="size-4 shrink-0 text-muted-foreground rtl:rotate-180" />
              </button>
            </li>
          );
        })}
      </ul>
      <p className="text-xs text-muted-foreground">{t("stock.branch.note")}</p>

      {open ? <HistoryDialog key={open.id} item={open} onClose={() => setOpenId(null)} /> : null}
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
