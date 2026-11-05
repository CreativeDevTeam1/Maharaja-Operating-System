"use client";

import * as React from "react";
import { Clock, PrinterX, RefreshCw, TriangleAlert } from "lucide-react";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, ErrorState, notify, Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { printingApi, type PrintJob, type PrintedOrder, type PosPrinter } from "@/lib/printing-api";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { channelKey, stationKey, Ticket, ticketOrder, type TicketLine } from "../_parts";

// ponytail: the server only knows Waiting/Printed and keeps retrying; "failed" is this screen's alarm, move it server-side if other screens need it
const MAX_ATTEMPTS = 3;
const isFailed = (job: PrintJob) => job.status === "Waiting" && job.attempts >= MAX_ATTEMPTS;

export default function TicketsPreview() {
  const { t, language } = usePosTranslation();
  const [ticketLang, setTicketLang] = React.useState<"ar" | "en">(language);
  const [jobs, setJobs] = React.useState<PrintJob[]>([]);
  const [printers, setPrinters] = React.useState<PosPrinter[]>([]);
  const [orders, setOrders] = React.useState<Record<string, PrintedOrder>>({});
  const [busy, setBusy] = React.useState<string | null>("load");

  const load = React.useCallback(async () => {
    setBusy("load");
    try {
      const [nextJobs, nextPrinters] = await Promise.all([printingApi.listJobs(), printingApi.listPrinters()]);
      const orderIds = [...new Set(nextJobs.flatMap((job) => job.orderId ? [job.orderId] : []))];
      const nextOrders = await Promise.all(orderIds.map((id) => printingApi.getOrder(id)));
      setJobs(nextJobs.filter((job) => job.orderId));
      setPrinters(nextPrinters);
      setOrders(Object.fromEntries(nextOrders.map((order) => [order.id, order])));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }, [t]);

  React.useEffect(() => {
    // The queue is synchronized from the printing API when this screen opens.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void load();
  }, [load]);

  async function retry(job: PrintJob) {
    setBusy(job.id);
    try {
      const updated = await printingApi.retry(job.id);
      setJobs((rows) => rows.map((row) => row.id === updated.id ? updated : row));
      notify.success(t(updated.status === "Printed" ? "kitchen.tickets.printed" : "kitchen.tickets.waiting"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  const ticketLines = (job: PrintJob): TicketLine[] => (orders[job.orderId ?? ""]?.lines ?? [])
    .filter((line) => line.station === job.station)
    .map((line) => ({ qty: line.quantity, station: line.station, name: { en: line.itemNameEn, ar: line.itemNameAr }, size: { en: line.sizeNameEn, ar: line.sizeNameAr } }));

  const ticketName = (job: PrintJob) => `#${orders[job.orderId ?? ""]?.number ?? "—"} · ${t(stationKey(job.station))}`;

  return <PreviewPage appNameKey="nav.kitchen" back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }} next={{ href: "/preview/kitchen/unavailable", label: t("kitchen.hub.unavailable") }} title={t("kitchen.tickets.title")} subtitle={t("kitchen.tickets.subtitle")} width="max-w-7xl">
    {/* a ticket that didn't print means a station that never got the order: say so at the top, with the fix */}
    {jobs.filter(isFailed).map((job) => <ErrorState
      key={job.id}
      icon={PrinterX}
      className="mb-5 p-6"
      title={t("kitchen.tickets.failedTitle", { ticket: ticketName(job) })}
      description={<>
        {t("kitchen.tickets.failedImpact", { max: MAX_ATTEMPTS, printer: printers.find((row) => row.id === job.printerId)?.name ?? "—", station: t(stationKey(job.station)) })}{" "}
        <span className="font-semibold text-foreground">{ticketLines(job).map((line) => `${line.qty}× ${language === "ar" ? line.name.ar : line.name.en}`).join("، ")}</span>
      </>}
      action={<Button variant="outline" className={touch.control} loading={busy === job.id} onClick={() => retry(job)}><RefreshCw /> {t("common.retry")}</Button>}
    />)}
    <Card><CardHeader><CardTitle>{t("kitchen.tickets.queue")}</CardTitle></CardHeader><CardContent>
      {busy === "load" ? <p className="text-sm text-muted-foreground">{t("common.loading")}</p> : null}
      {busy !== "load" && jobs.length === 0 ? <div className="p-6 text-center"><p className="font-semibold">{t("kitchen.tickets.emptyTitle")}</p><p className="text-sm text-muted-foreground">{t("kitchen.tickets.emptyDesc")}</p></div> : null}
      {jobs.length ? <Table layout="content"><TableHeader><TableRow><TableHead>{t("kitchen.tickets.ticket")}</TableHead><TableHead>{t("kitchen.tickets.printer")}</TableHead><TableHead>{t("common.status")}</TableHead><TableHead /></TableRow></TableHeader><TableBody>{jobs.map((job) => {
        const order = orders[job.orderId ?? ""];
        const printer = printers.find((row) => row.id === job.printerId);
        return <TableRow key={job.id}><TableCell className="font-medium">{ticketName(job)}{order ? <> <Badge variant="secondary">{t(channelKey(order.channel))}</Badge></> : null}</TableCell><TableCell>{printer?.name ?? "—"}</TableCell><TableCell>{job.status === "Printed" ? <Badge variant="success">{t("kitchen.tickets.printed")}</Badge> : isFailed(job) ? <div className="space-y-1"><Badge variant="destructive"><TriangleAlert /> {t("kitchen.tickets.failed")}</Badge><p className="max-w-72 text-xs whitespace-normal text-muted-foreground">{t("kitchen.tickets.failedNote", { max: MAX_ATTEMPTS })}</p></div> : <div className="space-y-1"><Badge variant="warning"><Clock /> {t("kitchen.tickets.waiting")}</Badge><p className="max-w-72 text-xs whitespace-normal text-muted-foreground">{job.lastError ?? t("kitchen.tickets.waitingNote")} · {t("kitchen.tickets.attempt", { n: job.attempts, max: MAX_ATTEMPTS })}</p></div>}</TableCell><TableCell>{job.status === "Waiting" ? <Button size="sm" variant="outline" loading={busy === job.id} onClick={() => retry(job)}>{t("common.retry")}</Button> : null}</TableCell></TableRow>;
      })}</TableBody></Table> : null}
    </CardContent></Card>
    {jobs.length ? <><div className="mt-6 flex flex-wrap items-center justify-between gap-3"><h2 className="text-sm font-semibold">{t("kitchen.tickets.printedTickets")}</h2><div className="flex items-center gap-1.5"><span className="text-xs text-muted-foreground">{t("kitchen.tickets.ticketLanguage")}</span>{(["ar", "en"] as const).map((value) => <Button key={value} variant={ticketLang === value ? "default" : "outline"} aria-pressed={ticketLang === value} onClick={() => setTicketLang(value)}>{t(`kitchen.tickets.${value === "ar" ? "arabic" : "english"}`)}</Button>)}</div></div><div className="mt-3 flex flex-wrap justify-center gap-6 rounded-xl bg-muted/40 p-6">{jobs.map((job) => {
      const order = orders[job.orderId ?? ""];
      return order ? <Ticket key={job.id} station={job.station} lines={ticketLines(job)} language={ticketLang} order={ticketOrder(order, job.createdAtUtc)} copy={job.isCopy ? { by: { en: "Manager", ar: "المدير" }, time: new Date(job.createdAtUtc).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }), count: job.copyNumber } : undefined} /> : null;
    })}</div></> : null}
  </PreviewPage>;
}
