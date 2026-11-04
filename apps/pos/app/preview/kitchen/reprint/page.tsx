"use client";

import * as React from "react";
import { Clock, Info, RefreshCw, RotateCcw } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  notify,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import type { Station } from "@/lib/menu-api";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { DEFAULT_SETUP, ORDER, pick, PRINTERS, stationKey, Ticket, type Text } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.4 Reprint control. The Reprint button exists only for roles   */
/* the permission matrix allows; a reprint is marked COPY on paper and */
/* written to the audit log. A ticket still waiting in the print queue */
/* was never printed, so it gets Retry or another printer, never a     */
/* reprint (that would print twice when the printer is back). The role */
/* switch is a review aid only. Demo data only.                        */
/* ------------------------------------------------------------------ */

type Role = "cashier" | "manager";
const ROLES: { id: Role; canReprint: boolean; user: Text }[] = [
  { id: "cashier", canReprint: false, user: { en: "Ahmed Samir", ar: "أحمد سمير" } },
  { id: "manager", canReprint: true, user: { en: "Mona Kamal", ar: "منى كمال" } },
];

const SENT: { station: Station; time: string }[] = [
  { station: "Kitchen", time: "13:42" },
  { station: "Bar", time: "13:42" },
];

type Copy = { station: Station; count: number; by: Text; time: string };

// why the ticket is printed again: the audit log already has who and when, this is the why
const REASONS = ["paperJam", "lost", "kitchenAsked"] as const;
type Reason = (typeof REASONS)[number];

export default function ReprintPreview() {
  const { t, language } = usePosTranslation();
  const [role, setRole] = React.useState<Role>("cashier");
  const [confirming, setConfirming] = React.useState<Station | null>(null);
  const [copies, setCopies] = React.useState<Partial<Record<Station, number>>>({});
  const [lastCopy, setLastCopy] = React.useState<Copy | null>(null);
  const [reason, setReason] = React.useState<Reason | null>(null);
  const [reasonError, setReasonError] = React.useState(false);
  const [reasons, setReasons] = React.useState<Partial<Record<Station, Reason>>>({});
  // a waiting ticket sent to another printer instead (same as on the Tickets screen)
  const [rerouted, setRerouted] = React.useState<Partial<Record<Station, string>>>({});
  const current = ROLES.find((r) => r.id === role)!;
  // the station's printer, or the one it was sent to instead; a ticket on a printer that's off is still waiting
  const printerOf = (station: Station) => PRINTERS.find((p) => p.id === (rerouted[station] ?? DEFAULT_SETUP[station]))!;

  function retry(station: Station) {
    const printer = printerOf(station);
    if (printer.online) return;
    notify.warning(t("kitchen.reprint.stillOff", { printer: pick(printer.name, language) }));
  }

  function ask(station: Station) {
    setReason(null);
    setReasonError(false);
    setConfirming(station);
  }

  function reprint(station: Station) {
    if (!reason) return setReasonError(true);
    setReasons((r) => ({ ...r, [station]: reason }));
    const count = (copies[station] ?? 0) + 1;
    setCopies((c) => ({ ...c, [station]: count }));
    setLastCopy({ station, count, by: current.user, time: "13:55" });
    setConfirming(null);
    notify.success(t("kitchen.reprint.done"));
  }

  return (
    <PreviewPage
      appNameKey="nav.kitchen"
      back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }}
      title={t("kitchen.reprint.title")}
      subtitle={t("kitchen.reprint.subtitle")}
      emptyIcon={RotateCcw}
      emptyTitle={t("kitchen.reprint.emptyTitle")}
      emptyDesc={t("kitchen.reprint.emptyDesc")}
      width="max-w-7xl"
    >
      {/* review aid: see the screen as a role that may or may not reprint */}
      <div role="group" aria-label={t("kitchen.reprint.viewAs")} className="mb-4 flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-1.5">
        <span className="px-2 text-xs font-medium text-muted-foreground">{t("kitchen.reprint.viewAs")}</span>
        {ROLES.map((r) => (
          <Button key={r.id} size="sm" variant={role === r.id ? "default" : "ghost"} aria-pressed={role === r.id} onClick={() => setRole(r.id)}>
            {t(`kitchen.reprint.role.${r.id}`)}
          </Button>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1fr)_auto]">
        <Card>
          <CardHeader>
            <CardTitle>{t("kitchen.reprint.sentTickets")}</CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="divide-y divide-border">
              {SENT.map(({ station, time }) => {
                const printer = printerOf(station);
                const waiting = !printer.online;
                const others = PRINTERS.filter((p) => p.online && p.id !== printer.id);
                return (
                  <li key={station} className="flex flex-wrap items-center justify-between gap-3 py-3">
                    <div className="space-y-1">
                      <p className="flex flex-wrap items-center gap-2 text-sm font-semibold">
                        #{ORDER.number} · {t(stationKey(station))}
                        {waiting ? (
                          <Badge variant="warning">
                            <Clock /> {t("kitchen.tickets.waiting")}
                          </Badge>
                        ) : null}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {t(waiting ? "kitchen.reprint.notPrinted" : "kitchen.reprint.sentAt", { table: ORDER.table, time })}
                        {rerouted[station] ? ` · ${t("kitchen.tickets.printedVia", { printer: pick(printer.name, language) })}` : ""}
                        {copies[station] ? ` · ${t("kitchen.reprint.copies", { n: copies[station] })}` : ""}
                        {reasons[station] ? ` · ${t(`kitchen.reprint.reason.${reasons[station]}`)}` : ""}
                      </p>
                      {waiting ? <p className="max-w-80 text-xs text-muted-foreground">{t("kitchen.reprint.waitingNote")}</p> : null}
                    </div>
                    {/* never printed: Retry or another printer, never Reprint, or it prints twice when the printer is back */}
                    {waiting ? (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button variant="outline" className={touch.control} onClick={() => retry(station)}>
                          <RefreshCw /> {t("common.retry")}
                        </Button>
                        {others.length > 0 ? (
                          <Select
                            onValueChange={(id) => {
                              setRerouted((r) => ({ ...r, [station]: id }));
                              notify.success(t("kitchen.tickets.printedVia", { printer: pick(PRINTERS.find((p) => p.id === id)!.name, language) }));
                            }}
                          >
                            <SelectTrigger aria-label={t("kitchen.tickets.printOnAnother")} className={`w-44 ${touch.control}`}>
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
                      </div>
                    ) : current.canReprint ? (
                      /* hidden, not disabled, for roles without reprint permission (POS-4.4) */
                      <Button variant="outline" className={touch.control} onClick={() => ask(station)}>
                        <RotateCcw /> {t("kitchen.reprint.button")}
                      </Button>
                    ) : null}
                  </li>
                );
              })}
            </ul>
            {!current.canReprint ? (
              <p className="mt-3 flex items-start gap-1.5 text-xs text-muted-foreground">
                <Info className="mt-0.5 size-3.5 shrink-0" /> {t("kitchen.reprint.noPermission")}
              </p>
            ) : null}
          </CardContent>
        </Card>

        <div className="space-y-2">
          <p className="text-sm font-semibold">{t("kitchen.reprint.preview")}</p>
          {lastCopy ? (
            <div className="flex justify-center rounded-xl bg-muted/40 p-6">
              <Ticket
                station={lastCopy.station}
                lines={ORDER.lines.filter((l) => l.station === lastCopy.station)}
                language={language}
                copy={{ by: lastCopy.by, time: lastCopy.time, count: lastCopy.count }}
              />
            </div>
          ) : (
            <p className="max-w-72 rounded-xl border border-dashed p-6 text-center text-xs text-muted-foreground">{t("kitchen.reprint.previewEmpty")}</p>
          )}
        </div>
      </div>

      <Dialog open={confirming !== null} onOpenChange={(o) => !o && setConfirming(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>{t("kitchen.reprint.confirmTitle")}</DialogTitle>
            <DialogDescription>
              {t("kitchen.reprint.confirmDesc", { ticket: confirming ? `#${ORDER.number} · ${t(stationKey(confirming))}` : "" })}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-1.5">
            <p id="reprint-reason" className="text-sm font-medium">
              {t("kitchen.reprint.reasonLabel")}
            </p>
            <div role="radiogroup" aria-labelledby="reprint-reason" className="grid gap-2">
              {REASONS.map((r) => (
                <Button
                  key={r}
                  role="radio"
                  aria-checked={reason === r}
                  variant={reason === r ? "default" : "outline"}
                  className={`justify-start ${touch.control}`}
                  onClick={() => {
                    setReason(r);
                    setReasonError(false);
                  }}
                >
                  {t(`kitchen.reprint.reason.${r}`)}
                </Button>
              ))}
            </div>
            {reasonError ? (
              <p role="alert" className="text-xs text-danger-foreground">
                {t("kitchen.reprint.needReason")}
              </p>
            ) : null}
          </div>
          <Badge variant="warning" className="w-fit">
            {t("kitchen.reprint.markedCopy")}
          </Badge>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>{t("common.cancel")}</Button>
            </DialogClose>
            <Button className={touch.control} onClick={() => confirming && reprint(confirming)}>{t("kitchen.reprint.button")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
