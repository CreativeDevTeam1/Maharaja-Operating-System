"use client";

import * as React from "react";
import { Clock, PrinterX, RefreshCw, ReceiptText, TriangleAlert } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  ErrorState,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { channelKey, DEFAULT_LANGUAGE, DEFAULT_SETUP, ORDER, pick, PRINTERS, stationKey, Ticket, type TicketOrder } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.2 Ticket routing and print queue. A mixed order splits into   */
/* one ticket per station; a ticket for an offline printer waits in    */
/* the queue and retries, it is never lost. Demo data only.            */
/* ------------------------------------------------------------------ */

const ROUTED = (["Kitchen", "Bar"] as const).map((station) => ({
  station,
  lines: ORDER.lines.filter((l) => l.station === station),
  printer: PRINTERS.find((p) => p.id === DEFAULT_SETUP[station])!,
  // each station prints in its own configured language, set on the Printers & stations screen
  ticketLang: DEFAULT_LANGUAGE[station],
}));

/** Two more demo orders, so the ticket can be checked for every order type, not only dine-in. */
const OTHER_TYPES: { order: TicketOrder; lines: typeof ORDER.lines }[] = [
  {
    order: { number: "1043", type: "Takeaway", customer: { en: "Mona Adel", ar: "منى عادل" }, time: "13:45" },
    lines: [{ qty: 1, name: { en: "Butter chicken", ar: "زبدة فراخ" }, size: { en: "Large", ar: "كبير" }, station: "Kitchen" }, { qty: 2, name: { en: "Garlic naan", ar: "خبز نان بالثوم" }, station: "Kitchen" }],
  },
  {
    order: { number: "1044", type: "Delivery", customer: { en: "Karim Hassan", ar: "كريم حسن" }, time: "13:47" },
    lines: [{ qty: 2, name: { en: "Chicken tikka", ar: "تكا فراخ" }, note: { en: "Extra spicy", ar: "حار زيادة" }, station: "Kitchen" }],
  },
];

type StationId = (typeof ROUTED)[number]["station"];
type JobStatus = "printed" | "waiting" | "failed";
type Job = { status: JobStatus; attempts: number; since: number; printerId: string };

/** After this many failed retries on the same printer, the ticket is marked Failed. Demo data only. */
const MAX_ATTEMPTS = 3;

/** `failed`: start with the offline printer's ticket already past its retries, to review the failure. */
function initialJobs(failed: boolean): Record<StationId, Job> {
  const jobs = {} as Record<StationId, Job>;
  for (const { station, printer } of ROUTED) {
    const status: JobStatus = printer.online ? "printed" : failed ? "failed" : "waiting";
    jobs[station] = { status, attempts: status === "failed" ? MAX_ATTEMPTS : 0, since: Date.now(), printerId: printer.id };
  }
  return jobs;
}

export default function TicketsPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.kitchen"
      back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }}
      next={{ href: "/preview/kitchen/unavailable", label: t("kitchen.hub.unavailable") }}
      title={t("kitchen.tickets.title")}
      subtitle={t("kitchen.tickets.subtitle")}
      emptyIcon={ReceiptText}
      emptyTitle={t("kitchen.tickets.emptyTitle")}
      emptyDesc={t("kitchen.tickets.emptyDesc")}
      width="max-w-7xl"
      // "couldn't load this screen" is not the failure that matters on a busy line: a ticket that didn't print is
      extraState={{ label: t("kitchen.tickets.failedState"), content: <TicketsScreen failed /> }}
    >
      <TicketsScreen />
    </PreviewPage>
  );
}

function TicketsScreen({ failed = false }: { failed?: boolean }) {
  const { t, language } = usePosTranslation();
  const [jobs, setJobs] = React.useState<Record<StationId, Job>>(() => initialJobs(failed));
  const [now, setNow] = React.useState(() => Date.now());

  // ticks every second so the "waiting Xs" text stays live. Demo data only.
  React.useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, []);

  const waitSeconds = (since: number) => Math.max(0, Math.floor((now - since) / 1000));

  const retry = (station: StationId) => {
    setJobs((prev) => {
      const job = prev[station];
      const printer = PRINTERS.find((p) => p.id === job.printerId);
      const attempts = job.attempts + 1;
      if (printer?.online) return { ...prev, [station]: { ...job, attempts, status: "printed" } };
      return { ...prev, [station]: { ...job, attempts, status: attempts >= MAX_ATTEMPTS ? "failed" : "waiting" } };
    });
  };

  const printOnAnother = (station: StationId, printerId: string) => {
    setJobs((prev) => ({ ...prev, [station]: { ...prev[station], status: "printed", printerId, since: Date.now() } }));
  };

  // a ticket that didn't print means a station that never got the order: say so at the top, with the fix
  const failedJobs = ROUTED.filter(({ station }) => jobs[station].status === "failed");

  return (
    <>
      {failedJobs.map(({ station, lines }) => {
        const job = jobs[station];
        const printer = PRINTERS.find((p) => p.id === job.printerId)!;
        const others = PRINTERS.filter((p) => p.online && p.id !== job.printerId);
        return (
          <ErrorState
            key={station}
            icon={PrinterX}
            className="mb-5 p-6"
            title={t("kitchen.tickets.failedTitle", { ticket: `#${ORDER.number} · ${t(stationKey(station))}` })}
            description={
              <>
                {t("kitchen.tickets.failedImpact", { max: MAX_ATTEMPTS, printer: pick(printer.name, language), station: t(stationKey(station)) })}{" "}
                <span className="font-semibold text-foreground">{lines.map((l) => `${l.qty}× ${pick(l.name, language)}`).join("، ")}</span>
              </>
            }
            action={
              <>
                <Button variant="outline" className={touch.control} onClick={() => retry(station)}>
                  <RefreshCw /> {t("common.retry")}
                </Button>
                {others.length > 0 ? (
                  <Select onValueChange={(v) => printOnAnother(station, v)}>
                    <SelectTrigger aria-label={t("kitchen.tickets.printOnAnother")} className={`w-48 bg-background ${touch.control}`}>
                      <SelectValue placeholder={t("kitchen.tickets.printOnAnother")} />
                    </SelectTrigger>
                    <SelectContent>
                      {others.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          {pick(p.name, language)}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : null}
              </>
            }
          />
        );
      })}
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* the order as the cashier sent it, with the station each line goes to */}
        <Card>
          <CardHeader>
            <CardTitle className="flex flex-wrap items-center gap-2">
              {t("kitchen.tickets.sentOrder", { number: ORDER.number, table: ORDER.table })}
              <Badge variant="secondary">{t(channelKey(ORDER.type))}</Badge>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {ORDER.lines.map((l, i) => (
                <li key={i} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span>
                    <span dir="ltr" className="font-semibold">
                      {l.qty}×
                    </span>{" "}
                    {pick(l.name, language)}
                    {l.size ? ` · ${pick(l.size, language)}` : ""}
                    {l.note ? <span className="block text-xs text-muted-foreground">{pick(l.note, language)}</span> : null}
                  </span>
                  <Badge variant="outline">{t(stationKey(l.station))}</Badge>
                </li>
              ))}
            </ul>
            <p className="mt-3 text-xs text-muted-foreground">{t("kitchen.tickets.routingNote")}</p>
          </CardContent>
        </Card>

        {/* the print queue: one job per station ticket */}
        <Card>
          <CardHeader>
            <CardTitle>{t("kitchen.tickets.queue")}</CardTitle>
          </CardHeader>
          <CardContent>
            <Table layout="content">
              <TableHeader>
                <TableRow>
                  <TableHead>{t("kitchen.tickets.ticket")}</TableHead>
                  <TableHead>{t("kitchen.tickets.printer")}</TableHead>
                  <TableHead>{t("common.status")}</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {ROUTED.map(({ station }) => {
                  const job = jobs[station];
                  const printer = PRINTERS.find((p) => p.id === job.printerId)!;
                  const otherOnline = PRINTERS.filter((p) => p.online && p.id !== job.printerId);
                  return (
                    <TableRow key={station}>
                      <TableCell className="font-medium">
                        #{ORDER.number} · {t(stationKey(station))}
                      </TableCell>
                      <TableCell>
                        {pick(printer.name, language)}
                        {job.printerId !== DEFAULT_SETUP[station] ? (
                          <p className="text-xs text-muted-foreground">{t("kitchen.tickets.printedVia", { printer: pick(printer.name, language) })}</p>
                        ) : null}
                      </TableCell>
                      <TableCell>
                        {job.status === "printed" ? (
                          <Badge variant="success">{t("kitchen.tickets.printed")}</Badge>
                        ) : (
                          <div className="space-y-2">
                            {job.status === "waiting" ? (
                              <>
                                <Badge variant="warning">
                                  <Clock /> {t("kitchen.tickets.waiting")}
                                </Badge>
                                <p className="max-w-56 text-xs whitespace-normal text-muted-foreground">
                                  {t("kitchen.tickets.waitingSince", { seconds: String(waitSeconds(job.since)) })} ·{" "}
                                  {t("kitchen.tickets.attempt", { n: String(job.attempts), max: String(MAX_ATTEMPTS) })}
                                </p>
                              </>
                            ) : (
                              <>
                                <Badge variant="destructive">
                                  <TriangleAlert /> {t("kitchen.tickets.failed")}
                                </Badge>
                                <p className="max-w-56 text-xs whitespace-normal text-muted-foreground">
                                  {t("kitchen.tickets.failedNote", { max: String(MAX_ATTEMPTS) })}
                                </p>
                              </>
                            )}
                            <div className="flex flex-wrap items-center gap-2">
                              <Button variant="outline" className={touch.control} onClick={() => retry(station)}>
                                <RefreshCw /> {t("common.retry")}
                              </Button>
                              {otherOnline.length > 0 ? (
                                <Select onValueChange={(v) => printOnAnother(station, v)}>
                                  <SelectTrigger aria-label={t("kitchen.tickets.printOnAnother")} className={`w-40 ${touch.control}`}>
                                    <SelectValue placeholder={t("kitchen.tickets.printOnAnother")} />
                                  </SelectTrigger>
                                  <SelectContent>
                                    {otherOnline.map((p) => (
                                      <SelectItem key={p.id} value={p.id}>
                                        {pick(p.name, language)}
                                      </SelectItem>
                                    ))}
                                  </SelectContent>
                                </Select>
                              ) : null}
                            </div>
                          </div>
                        )}
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* each station prints in its own configured language (set on Printers & stations) */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t("kitchen.tickets.printedTickets")}</h2>
        <p className="text-xs text-muted-foreground">{t("kitchen.tickets.languageNote")}</p>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-6 rounded-xl bg-muted/40 p-6">
        {ROUTED.map(({ station, lines, ticketLang }) => (
          <div key={station} className="flex flex-col items-center gap-2">
            <Ticket station={station} lines={lines} language={ticketLang} />
            <Badge variant="outline">
              {t(stationKey(station))} · {t(ticketLang === "ar" ? "kitchen.tickets.arabic" : "kitchen.tickets.english")}
            </Badge>
          </div>
        ))}
      </div>

      {/* the order type prints on every ticket, so the kitchen knows whether to plate it or pack it */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t("kitchen.tickets.otherTypes")}</h2>
        <p className="text-xs text-muted-foreground">{t("kitchen.tickets.otherTypesNote")}</p>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-6 rounded-xl bg-muted/40 p-6">
        {OTHER_TYPES.map(({ order, lines }) => (
          <div key={order.number} className="flex flex-col items-center gap-2">
            <Ticket station="Kitchen" lines={lines} order={order} language={DEFAULT_LANGUAGE.Kitchen} />
            <Badge variant="outline">{t(channelKey(order.type))}</Badge>
          </div>
        ))}
      </div>
    </>
  );
}
