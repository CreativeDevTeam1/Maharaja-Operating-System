"use client";

import * as React from "react";
import { Send, TriangleAlert, Utensils } from "lucide-react";
import { Badge, Button, Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogClose, EmptyState, notify, Skeleton } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { menuItem, pick, shortages, StateView, stockItem, TO_SEND, useQty, useScreenState, type SentOrder } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-9.2 Not enough stock on send. Sending an order holds the       */
/* ingredients of its lines; when any stock item is short, the whole  */
/* send is refused with every short item, what it needs and what is   */
/* available. Demo data only.                                         */
/* ------------------------------------------------------------------ */

function SendScreen() {
  const { t, language } = usePosTranslation();
  const qty = useQty();
  const state = useScreenState();
  const [sent, setSent] = React.useState<string[]>([]);
  const [refused, setRefused] = React.useState<SentOrder | null>(null);
  const [sending, setSending] = React.useState<string | null>(null);

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 2 }, (_, i) => (
          <Skeleton key={i} className="h-40 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("stock.send.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={Utensils} title={t("stock.send.emptyTitle")} description={t("stock.send.emptyDesc")} />;

  const where = (o: SentOrder) => (o.table ? t("payment.receipts.whereTable", { table: o.table, number: o.number }) : t("payment.receipts.whereTakeaway", { number: o.number }));
  const short = refused ? shortages(refused.lines) : [];

  async function send(order: SentOrder) {
    setSending(order.number);
    await new Promise((r) => setTimeout(r, 700));
    setSending(null);
    // POS-9.2: the whole send is refused when any stock item is short
    if (shortages(order.lines).length) return setRefused(order);
    setSent((s) => [...s, order.number]);
    notify.success(t("stock.send.sent", { number: order.number }));
  }

  return (
    <div className="space-y-3">
      {TO_SEND.map((order) => {
        const isSent = sent.includes(order.number);
        return (
          <div key={order.number} className="space-y-3 rounded-xl border border-border/70 bg-card p-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-sm font-semibold">{where(order)}</p>
              {isSent ? <Badge variant="success">{t("order.sentItems")}</Badge> : null}
            </div>
            <ul className="space-y-1 text-sm">
              {order.lines.map((l) => (
                <li key={l.id}>
                  {l.qty} × {pick(menuItem(l.itemId).name, language)}
                </li>
              ))}
            </ul>
            {!isSent ? (
              <Button className={touch.comfortable} loading={sending === order.number} loadingText={t("order.send")} disabled={sending !== null} onClick={() => send(order)}>
                <Send /> {t("order.send")}
              </Button>
            ) : null}
          </div>
        );
      })}

      {/* POS-9.2: why the send was refused, every short stock item with what it needs and what is available */}
      <Dialog open={refused !== null} onOpenChange={(o) => !o && setRefused(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <TriangleAlert className="size-5 text-destructive" aria-hidden /> {t("stock.send.refusedTitle")}
            </DialogTitle>
            <DialogDescription>{t("stock.send.refusedDesc")}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-2">
            {short.map((s) => {
              const item = stockItem(s.stockId);
              return (
                <li key={s.stockId} className="rounded-xl border border-destructive/30 bg-destructive/[0.04] p-3 text-sm">
                  <p className="font-semibold">{pick(item.name, language)}</p>
                  <p className="text-muted-foreground">{t("stock.send.needAvailable", { need: qty(s.need, item.unit), available: qty(s.available, item.unit) })}</p>
                </li>
              );
            })}
          </ul>
          <DialogFooter>
            <DialogClose asChild>
              <Button className={touch.comfortable}>{t("common.close")}</Button>
            </DialogClose>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

export default function SendPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.stock"
      back={{ href: "/preview/stock", label: t("stock.backToHub") }}
      next={{ href: "/preview/stock/serve", label: t("stock.serve.title") }}
      title={t("stock.send.title")}
      subtitle={t("stock.send.subtitle")}
      width="max-w-4xl"
    >
      <React.Suspense>
        <SendScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
