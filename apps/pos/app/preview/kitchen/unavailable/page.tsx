"use client";

import * as React from "react";
import { Ban, Repeat, XCircle } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, notify, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { menuApi, type MenuItem, type MenuPrice } from "@/lib/menu-api";
import { priceFor } from "@/lib/order-api";
import { printingApi, type PrintedOrder, type PrintedOrderLine } from "@/lib/printing-api";
import { usePosTranslation } from "@/lib/use-pos-translation";

export default function UnavailablePreview() {
  const { t, language } = usePosTranslation();
  const [items, setItems] = React.useState<MenuItem[]>([]);
  const [prices, setPrices] = React.useState<MenuPrice[]>([]);
  const [order, setOrder] = React.useState<PrintedOrder | null>(null);
  const [line, setLine] = React.useState<PrintedOrderLine | null>(null);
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

  async function confirm() {
    if (!line || !order) return;
    setBusy(true);
    try {
      if (choice === "cancel") {
        setOrder(await printingApi.cancelLine(order.id, line.id));
      } else if (choice === "soldOut") {
        const item = items.find((row) => row.id === line.itemId);
        if (item) await setSoldOut(item, true);
        setOrder(await printingApi.cancelLine(order.id, line.id));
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

  const kitchenLines = order?.lines.filter((row) => row.station === "Kitchen") ?? [];
  const substitutes = items.filter((item) => !item.isSoldOut && item.id !== line?.itemId
    && item.sizes.some((size) => size.isActive && order && priceFor(prices, item, size.id, order.channel, order.appCode) !== null));

  return <PreviewPage appNameKey="nav.kitchen" back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }} next={{ href: "/preview/kitchen/reprint", label: t("kitchen.hub.reprint") }} title={t("kitchen.unavailable.title")} subtitle={t("kitchen.unavailable.subtitle")} width="max-w-7xl">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_380px]"><Card><CardHeader><CardTitle>{t("kitchen.unavailable.grid")}</CardTitle></CardHeader><CardContent><div className="grid grid-cols-2 gap-3 sm:grid-cols-3">{items.map((item) => <button key={item.id} type="button" disabled={item.isSoldOut} className={cn("relative flex min-h-24 flex-col justify-between rounded-xl border p-3 text-start", item.isSoldOut ? "cursor-not-allowed border-dashed bg-muted/40 text-muted-foreground grayscale" : "border-border/70 bg-card shadow-xs")}><span className={cn("text-sm font-semibold", item.isSoldOut && "line-through")}>{name(item)}</span>{item.isSoldOut ? <Badge variant="secondary" className="w-fit"><Ban /> {t("kitchen.unavailable.soldOut")}</Badge> : null}</button>)}</div><div className="mt-4 space-y-2"><p className="text-xs font-medium text-muted-foreground">{t("kitchen.unavailable.soldOutList")}</p>{items.filter((item) => item.isSoldOut).map((item) => <div key={item.id} className="flex items-center justify-between rounded-lg border px-2 py-1 text-sm"><span>{name(item)}</span><Button size="sm" variant="ghost" onClick={() => setSoldOut(item, false)}>{t("kitchen.unavailable.availableAgain")}</Button></div>)}</div></CardContent></Card>
      <Card><CardHeader><CardTitle>{order ? t("kitchen.tickets.sentOrder", { number: order.number, table: order.table ?? "—" }) : t("kitchen.tickets.emptyTitle")}</CardTitle></CardHeader><CardContent>{kitchenLines.length ? <ul className="divide-y divide-border">{kitchenLines.map((row) => <li key={row.id} className="flex items-center justify-between gap-2 py-3"><span className="text-sm font-medium"><span dir="ltr">{row.quantity}×</span> {language === "ar" ? row.itemNameAr : row.itemNameEn}</span><Button variant="outline" onClick={() => { setLine(row); setSubstituteId(""); }}>{t("kitchen.cant.open")}</Button></li>)}</ul> : <p className="text-sm text-muted-foreground">{t("kitchen.tickets.emptyDesc")}</p>}</CardContent></Card></div>
    <Dialog open={line !== null} onOpenChange={(open) => !open && setLine(null)}><DialogContent><DialogHeader><DialogTitle>{t("kitchen.cant.title", { item: line ? (language === "ar" ? line.itemNameAr : line.itemNameEn) : "" })}</DialogTitle><DialogDescription>{t("kitchen.cant.desc")}</DialogDescription></DialogHeader><div className="grid gap-2">{([['cancel', XCircle], ['substitute', Repeat], ['soldOut', Ban]] as const).map(([id, Icon]) => <Button key={id} variant={choice === id ? "default" : "outline"} className="justify-start" onClick={() => setChoice(id)}><Icon /> {t(`kitchen.cant.${id}`)}</Button>)}</div>{choice === "substitute" ? <div className="space-y-3 rounded-xl border p-3"><div className="space-y-1.5"><Label>{t("kitchen.cant.pickSubstitute")}</Label><Select value={substituteId} onValueChange={setSubstituteId}><SelectTrigger><SelectValue placeholder={t("kitchen.cant.needSubstitute")} /></SelectTrigger><SelectContent>{substitutes.map((item) => <SelectItem key={item.id} value={item.id}>{name(item)}</SelectItem>)}</SelectContent></Select></div><div className="space-y-1.5"><Label htmlFor="approver">{t("approval.approver")}</Label><Input id="approver" dir="ltr" value={approver} onChange={(event) => setApprover(event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="pin">{t("approval.pin")}</Label><Input id="pin" dir="ltr" type="password" inputMode="numeric" maxLength={6} value={pin} onChange={(event) => setPin(event.target.value)} /></div></div> : null}<DialogFooter><DialogClose asChild><Button variant="outline">{t("common.cancel")}</Button></DialogClose><Button loading={busy} disabled={choice === "substitute" && (!substituteId || !approver.trim() || pin.length < 4)} onClick={confirm}>{t("kitchen.cant.confirm")}</Button></DialogFooter></DialogContent></Dialog>
  </PreviewPage>;
}
