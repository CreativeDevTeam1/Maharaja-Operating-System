"use client";

import * as React from "react";
import { Clock, ReceiptText } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@maharaja/ui";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { DEFAULT_SETUP, ORDER, pick, PRINTERS, stationKey, Ticket } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.2 Ticket routing and print queue. A mixed order splits into   */
/* one ticket per station; a ticket for an offline printer waits in    */
/* the queue and retries, it is never lost. Demo data only.            */
/* ------------------------------------------------------------------ */

const ROUTED = (["Kitchen", "Bar"] as const).map((station) => ({
  station,
  lines: ORDER.lines.filter((l) => l.station === station),
  printer: PRINTERS.find((p) => p.id === DEFAULT_SETUP[station])!,
}));

export default function TicketsPreview() {
  const { t, language } = usePosTranslation();
  const [ticketLang, setTicketLang] = React.useState<"ar" | "en">(language);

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
    >
      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
        {/* the order as the cashier sent it, with the station each line goes to */}
        <Card>
          <CardHeader>
            <CardTitle>{t("kitchen.tickets.sentOrder", { number: ORDER.number, table: ORDER.table })}</CardTitle>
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
                {ROUTED.map(({ station, printer }) => (
                  <TableRow key={station}>
                    <TableCell className="font-medium">
                      #{ORDER.number} · {t(stationKey(station))}
                    </TableCell>
                    <TableCell>{pick(printer.name, language)}</TableCell>
                    <TableCell>
                      {printer.online ? (
                        <Badge variant="success">{t("kitchen.tickets.printed")}</Badge>
                      ) : (
                        <div className="space-y-1">
                          <Badge variant="warning">
                            <Clock /> {t("kitchen.tickets.waiting")}
                          </Badge>
                          <p className="max-w-56 text-xs whitespace-normal text-muted-foreground">{t("kitchen.tickets.waitingNote")}</p>
                        </div>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>

      {/* the printed tickets, in either language */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold">{t("kitchen.tickets.printedTickets")}</h2>
        <div role="group" aria-label={t("kitchen.tickets.ticketLanguage")} className="flex items-center gap-1.5">
          <span className="text-xs text-muted-foreground">{t("kitchen.tickets.ticketLanguage")}</span>
          {(["ar", "en"] as const).map((l) => (
            <Button key={l} variant={ticketLang === l ? "default" : "outline"} className={touch.control} aria-pressed={ticketLang === l} onClick={() => setTicketLang(l)}>
              {t(l === "ar" ? "kitchen.tickets.arabic" : "kitchen.tickets.english")}
            </Button>
          ))}
        </div>
      </div>
      <div className="mt-3 flex flex-wrap justify-center gap-6 rounded-xl bg-muted/40 p-6">
        {ROUTED.map(({ station, lines }) => (
          <Ticket key={station} station={station} lines={lines} language={ticketLang} />
        ))}
      </div>
    </PreviewPage>
  );
}
