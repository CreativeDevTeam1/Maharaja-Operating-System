"use client";

import * as React from "react";
import { Clock, Info, RefreshCw, RotateCcw } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, notify } from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { PreviewPage } from "@/components/preview-page";
import { can, usePosCan } from "@/lib/auth";
import { printingApi, type PrintJob, type PrintedOrder } from "@/lib/printing-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { stationKey, Ticket, ticketOrder, type TicketLine } from "../_parts";

export default function ReprintPreview() {
  const { t, language } = usePosTranslation();
  const { session } = useSession();
  const canReprint = usePosCan(can("kitchen.reprint"));
  const [jobs, setJobs] = React.useState<PrintJob[]>([]);
  const [orders, setOrders] = React.useState<Record<string, PrintedOrder>>({});
  const [confirming, setConfirming] = React.useState<PrintJob | null>(null);
  const [lastCopy, setLastCopy] = React.useState<PrintJob | null>(null);
  const [busy, setBusy] = React.useState(false);
  const [retrying, setRetrying] = React.useState<string | null>(null);

  React.useEffect(() => {
    void (async () => {
      try {
        const nextJobs = (await printingApi.listJobs()).filter((job) => job.orderId);
        const ids = [...new Set(nextJobs.map((job) => job.orderId!))];
        const nextOrders = await Promise.all(ids.map((id) => printingApi.getOrder(id)));
        setJobs(nextJobs);
        setOrders(Object.fromEntries(nextOrders.map((order) => [order.id, order])));
      } catch (error) {
        notify.error(error instanceof Error ? error.message : t("common.error"));
      }
    })();
  }, [t]);

  async function reprint() {
    if (!confirming) return;
    setBusy(true);
    try {
      const copy = await printingApi.reprint(confirming.id);
      setJobs((rows) => [copy, ...rows]);
      setLastCopy(copy);
      setConfirming(null);
      notify.success(t("kitchen.reprint.done"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(false);
    }
  }

  async function retry(job: PrintJob) {
    setRetrying(job.id);
    try {
      const updated = await printingApi.retry(job.id);
      setJobs((rows) => rows.map((row) => row.id === updated.id ? updated : row));
      if (updated.status === "Printed") notify.success(t("kitchen.tickets.printed"));
      else notify.warning(updated.lastError ?? t("kitchen.tickets.waiting"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setRetrying(null);
    }
  }

  const linesFor = (job: PrintJob): TicketLine[] => (orders[job.orderId ?? ""]?.lines ?? []).filter((line) => line.station === job.station).map((line) => ({ qty: line.quantity, station: line.station, name: { en: line.itemNameEn, ar: line.itemNameAr }, size: { en: line.sizeNameEn, ar: line.sizeNameAr } }));
  const previewOrder = lastCopy ? orders[lastCopy.orderId ?? ""] : null;

  return <PreviewPage appNameKey="nav.kitchen" back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }} title={t("kitchen.reprint.title")} subtitle={t("kitchen.reprint.subtitle")} width="max-w-7xl">
    <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto]"><Card><CardHeader><CardTitle>{t("kitchen.reprint.sentTickets")}</CardTitle></CardHeader><CardContent>
      {jobs.length === 0 ? <p className="text-sm text-muted-foreground">{t("kitchen.tickets.emptyDesc")}</p> : <ul className="divide-y divide-border">{jobs.map((job) => {
        const order = orders[job.orderId ?? ""];
        return <li key={job.id} className="flex flex-wrap items-center justify-between gap-3 py-3"><div className="space-y-1"><p className="flex flex-wrap items-center gap-2 text-sm font-semibold">#{order?.number ?? "—"} · {t(stationKey(job.station))}{job.status === "Waiting" ? <Badge variant="warning"><Clock /> {t("kitchen.tickets.waiting")}</Badge> : null}</p><p className="text-xs text-muted-foreground">{new Date(job.createdAtUtc).toLocaleString()} {job.isCopy ? `· ${t("kitchen.ticket.copy")} ${job.copyNumber}` : ""}</p>{job.status === "Waiting" ? <p className="max-w-80 text-xs text-muted-foreground">{t("kitchen.reprint.waitingNote")}</p> : null}</div>{/* never printed: a reprint would print it twice once the printer is back */}{job.status === "Waiting" ? <Button variant="outline" loading={retrying === job.id} onClick={() => retry(job)}><RefreshCw /> {t("common.retry")}</Button> : canReprint ? <Button variant="outline" onClick={() => setConfirming(job)}><RotateCcw /> {t("kitchen.reprint.button")}</Button> : null}</li>;
      })}</ul>}
      {!canReprint ? <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground"><Info className="mt-0.5 size-3.5 shrink-0" /> {t("kitchen.reprint.noPermission")}</p> : null}
    </CardContent></Card><div className="space-y-2"><p className="text-sm font-semibold">{t("kitchen.reprint.preview")}</p>{lastCopy && previewOrder ? <div className="flex justify-center rounded-xl bg-muted/40 p-6"><Ticket station={lastCopy.station} lines={linesFor(lastCopy)} language={language} order={ticketOrder(previewOrder, lastCopy.createdAtUtc)} copy={{ by: { en: session?.user.name ?? "Manager", ar: session?.user.name ?? "المدير" }, time: new Date(lastCopy.createdAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), count: lastCopy.copyNumber }} /></div> : <p className="max-w-72 rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">{t("kitchen.reprint.previewEmpty")}</p>}</div></div>
    <Dialog open={confirming !== null} onOpenChange={(open) => !open && setConfirming(null)}><DialogContent className="max-w-sm"><DialogHeader><DialogTitle>{t("kitchen.reprint.confirmTitle")}</DialogTitle><DialogDescription>{t("kitchen.reprint.confirmDesc", { ticket: confirming ? `#${orders[confirming.orderId ?? ""]?.number ?? "—"} · ${t(stationKey(confirming.station))}` : "" })}</DialogDescription></DialogHeader><Badge variant="warning" className="w-fit">{t("kitchen.reprint.markedCopy")}</Badge><DialogFooter><DialogClose asChild><Button variant="outline">{t("common.cancel")}</Button></DialogClose><Button loading={busy} onClick={reprint}>{t("kitchen.reprint.button")}</Button></DialogFooter></DialogContent></Dialog>
  </PreviewPage>;
}
