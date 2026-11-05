"use client";

import * as React from "react";
import { Ban, Minus, Plus, Repeat, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, notify, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { menuApi, type MenuItem, type MenuPrice } from "@/lib/menu-api";
import { priceFor } from "@/lib/order-api";
import { printingApi, type PrintedOrder, type PrintedOrderLine } from "@/lib/printing-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { STATIONS, stationKey } from "../_parts";

/** A bill change with its sign: +25.00, −185.00. Isolated left-to-right so Arabic text keeps the sign before the number. */
const signed = (n: number) => `\u2066${n > 0 ? "+" : n < 0 ? "−" : ""}${Math.abs(n).toFixed(2)}\u2069`;

export default function UnavailablePreview() {
  const { t, language } = usePosTranslation();
  const [items, setItems] = React.useState<MenuItem[]>([]);
  const [prices, setPrices] = React.useState<MenuPrice[]>([]);
  const [order, setOrder] = React.useState<PrintedOrder | null>(null);
  const [line, setLine] = React.useState<PrintedOrderLine | null>(null);
  // part of a line can be affected: 1 of 2 tikka can't be made, the other one can
  const [count, setCount] = React.useState(1);
  const [choice, setChoice] = React.useState<"cancel" | "substitute" | "soldOut">("soldOut");
  const [substituteId, setSubstituteId] = React.useState("");
  const [approver, setApprover] = React.useState("");
  const [pin, setPin] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const name = (item: Pick<MenuItem, "nameEn" | "nameAr">) => language === "ar" ? item.nameAr : item.nameEn;

  const load = React.useCallback(async () => {
    try {
      const [nextItems, jobs] = await Promise.all([menuApi.listItems(), printingApi.listJobs()]);
      const activeItems = nextItems.filter((item) => item.isActive);
      setItems(activeItems);
      setPrices((await Promise.all(activeItems.map((item) => menuApi.listPrices(item.id)))).flat());
      const orderId = jobs.find((job) => job.orderId)?.orderId;
      setOrder(orderId ? await printingApi.getOrder(orderId) : null);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    }
  }, [t]);

  React.useEffect(() => {
    // Availability is synchronized from the menu and printing APIs when this screen opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function setSoldOut(item: MenuItem, isSoldOut: boolean) {
    try {
      const updated = await menuApi.setSoldOut(item.id, isSoldOut);
      setItems((rows) => rows.map((row) => row.id === updated.id ? updated : row));
      notify.success(t("kitchen.cant.logged"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    }
  }

  const priceOf = (item: MenuItem) => {
    const size = order && item.sizes.find((row) => row.isActive && priceFor(prices, item, row.id, order.channel, order.appCode) !== null);
    return order && size ? priceFor(prices, item, size.id, order.channel, order.appCode) : null;
  };

  async function confirm() {
    if (!line || !order) return;
    const cancelLine = () => count < line.quantity
      ? printingApi.reduceLine(order.id, line.id, line.quantity - count)
      : printingApi.cancelLine(order.id, line.id);
    setBusy(true);
    try {
      if (choice === "cancel") {
        setOrder(await cancelLine());
      } else if (choice === "soldOut") {
        const item = items.find((row) => row.id === line.itemId);
        if (item) await setSoldOut(item, true);
        setOrder(await cancelLine());
      } else {
        const replacement = items.find((row) => row.id === substituteId);
        const size = replacement?.sizes.find((row) => row.isActive && priceFor(prices, replacement, row.id, order.channel, order.appCode) !== null);
        if (!replacement || !size || !approver.trim() || pin.length < 4) return;
        const approval = await printingApi.requestSubstitutionApproval(line.id, approver, pin);
        setOrder(await printingApi.substitute(order.id, line.id, replacement.id, size.id, approval.approvalId));
      }
      setLine(null);
      setPin("");
      notify.success(t("kitchen.cant.logged"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  const orderLines = order?.lines ?? [];
  // a substitute comes from the same station: a drink for a drink, a dish for a dish
  const substitutes = items.filter((item) => !item.isSoldOut && item.id !== line?.itemId && item.station === line?.station
    && item.sizes.some((size) => size.isActive && order && priceFor(prices, item, size.id, order.channel, order.appCode) !== null));

  // what the choice does to the bill: a cancel takes the items off, a substitute charges the difference
  const substitute = items.find((row) => row.id === substituteId);
  const substitutePrice = substitute ? priceOf(substitute) : null;
  const billChange = !line ? null : choice !== "substitute" ? -count * line.unitPrice
    : substitutePrice === null ? null : line.quantity * (substitutePrice - line.unitPrice);

  return <PreviewPage appNameKey="nav.kitchen" back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }} next={{ href: "/preview/kitchen/reprint", label: t("kitchen.hub.reprint") }} title={t("kitchen.unavailable.title")} subtitle={t("kitchen.unavailable.subtitle")} width="max-w-7xl">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]"><Card><CardHeader><CardTitle>{t("kitchen.unavailable.grid")}</CardTitle></CardHeader><CardContent>{STATIONS.filter(({ id }) => items.some((item) => item.station === id)).map(({ id }) => <section key={id} className="mt-4 first:mt-0" aria-label={t(stationKey(id))}><h3 className="mb-2 text-xs font-semibold text-muted-foreground">{t(stationKey(id))}</h3><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.filter((item) => item.station === id).map((item) => <button key={item.id} type="button" disabled={item.isSoldOut} className={cn("relative flex min-h-24 flex-col justify-between rounded-xl border p-3 text-start", item.isSoldOut ? "cursor-not-allowed border-dashed bg-muted/40 text-muted-foreground grayscale" : "border-border/70 bg-card shadow-xs")}><span className={cn("text-sm font-semibold", item.isSoldOut && "line-through")}>{name(item)}</span>{item.isSoldOut ? <Badge variant="secondary" className="w-fit"><Ban /> {t("kitchen.unavailable.soldOut")}</Badge> : null}</button>)}</div></section>)}<div className="mt-4 space-y-2"><p className="text-xs font-medium text-muted-foreground">{t("kitchen.unavailable.soldOutList")}</p>{items.filter((item) => item.isSoldOut).map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg border px-2 py-1 text-sm"><span>{name(item)}</span><Button size="sm" variant="ghost" onClick={() => setSoldOut(item, false)}>{t("kitchen.unavailable.availableAgain")}</Button></div>)}<p className="text-xs text-muted-foreground">{t("kitchen.unavailable.everyTerminal")}</p></div></CardContent></Card>
      <Card><CardHeader><CardTitle>{order ? t("kitchen.tickets.sentOrder", { number: order.number, table: order.table ?? "—" }) : t("kitchen.tickets.emptyTitle")}</CardTitle></CardHeader><CardContent>{orderLines.length ? <ul className="divide-y divide-border">{orderLines.map((row) => <li key={row.id} className="flex items-center justify-between gap-2 py-3"><div className="flex flex-wrap items-center gap-2"><span className="text-sm font-medium"><span dir="ltr">{row.quantity}×</span> {language === "ar" ? row.itemNameAr : row.itemNameEn}</span><Badge variant="outline">{t(stationKey(row.station))}</Badge></div><Button variant="outline" onClick={() => { setLine(row); setCount(row.quantity); setSubstituteId(""); }}>{t("kitchen.cant.open")}</Button></li>)}</ul> : <p className="text-sm text-muted-foreground">{t("kitchen.tickets.emptyDesc")}</p>}</CardContent></Card></div>
    <Dialog open={line !== null} onOpenChange={(open) => !open && setLine(null)}><DialogContent><DialogHeader><DialogTitle>{t("kitchen.cant.title", { item: line ? (language === "ar" ? line.itemNameAr : line.itemNameEn) : "" })}</DialogTitle><DialogDescription>{t("kitchen.cant.desc")}</DialogDescription></DialogHeader>{line && line.quantity > 1 && choice !== "substitute" ? <div className="flex items-center justify-between gap-3"><Label id="cant-count">{t("kitchen.cant.howMany")}</Label><div role="group" aria-labelledby="cant-count" className="flex items-center gap-2"><Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.fewer")} disabled={count <= 1} onClick={() => setCount((n) => n - 1)}><Minus /></Button><span className="min-w-16 text-center text-sm font-semibold" aria-live="polite">{t("kitchen.cant.countOf", { n: count, qty: line.quantity })}</span><Button variant="outline" size="icon" className={touch.control} aria-label={t("kitchen.cant.more")} disabled={count >= line.quantity} onClick={() => setCount((n) => n + 1)}><Plus /></Button></div></div> : null}<div className="grid gap-2">{([['cancel', XCircle], ['substitute', Repeat], ['soldOut', Ban]] as const).map(([id, Icon]) => <Button key={id} variant={choice === id ? "default" : "outline"} className="justify-start" onClick={() => setChoice(id)}><Icon /> {t(`kitchen.cant.${id}`)}</Button>)}</div>{choice === "substitute" ? <div className="space-y-3 rounded-xl border p-3"><div className="space-y-1.5"><Label>{t("kitchen.cant.pickSubstitute")}</Label><Select value={substituteId} onValueChange={setSubstituteId}><SelectTrigger><SelectValue placeholder={t("kitchen.cant.needSubstitute")} /></SelectTrigger><SelectContent>{substitutes.map((item) => <SelectItem key={item.id} value={item.id}>{name(item)}{line && priceOf(item) !== null ? <span dir="ltr" className="text-xs text-muted-foreground"> {signed(priceOf(item)! - line.unitPrice)}</span> : null}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1.5"><Label htmlFor="approver">{t("approval.approver")}</Label><Input id="approver" dir="ltr" value={approver} onChange={(event) => setApprover(event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="pin">{t("approval.pin")}</Label><Input id="pin" dir="ltr" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(event) => setPin(event.target.value)} /></div></div> : null}{billChange !== null ? <div className="space-y-0.5 text-sm"><p className="font-semibold">{t("kitchen.cant.billChange")} <span dir="ltr">{signed(billChange)}</span></p>{choice === "substitute" && line ? <p className="text-xs text-muted-foreground">{t("kitchen.cant.noticeChange", { station: t(stationKey(line.station)) })}</p> : null}</div> : null}<DialogFooter><DialogClose asChild><Button variant="outline">{t("common.cancel")}</Button></DialogClose><Button loading={busy} disabled={choice === "substitute" && (!substituteId || !approver.trim() || pin.length < 4)} onClick={confirm}>{t("kitchen.cant.confirm")}</Button></DialogFooter></DialogContent></Dialog>
  </PreviewPage>;
}
