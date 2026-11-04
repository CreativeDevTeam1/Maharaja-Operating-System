"use client";

import * as React from "react";
import { Info, RotateCcw } from "lucide-react";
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
} from "@maharaja/ui";
import type { Station } from "@/lib/menu-api";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { ORDER, stationKey, Ticket, type Text } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.4 Reprint control. The Reprint button exists only for roles   */
/* the permission matrix allows; a reprint is marked COPY on paper and */
/* written to the audit log. The role switch is a review aid only.     */
/* Demo data only.                                                     */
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

export default function ReprintPreview() {
  const { t, language } = usePosTranslation();
  const [role, setRole] = React.useState<Role>("cashier");
  const [confirming, setConfirming] = React.useState<Station | null>(null);
  const [copies, setCopies] = React.useState<Partial<Record<Station, number>>>({});
  const [lastCopy, setLastCopy] = React.useState<Copy | null>(null);
  const current = ROLES.find((r) => r.id === role)!;

  function reprint(station: Station) {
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
              {SENT.map(({ station, time }) => (
                <li key={station} className="flex flex-wrap items-center justify-between gap-3 py-3">
                  <div>
                    <p className="text-sm font-semibold">
                      #{ORDER.number} · {t(stationKey(station))}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {t("kitchen.reprint.sentAt", { table: ORDER.table, time })}
                      {copies[station] ? ` · ${t("kitchen.reprint.copies", { n: copies[station] })}` : ""}
                    </p>
                  </div>
                  {/* hidden, not disabled, for roles without reprint permission (POS-4.4) */}
                  {current.canReprint ? (
                    <Button variant="outline" className={touch.control} onClick={() => setConfirming(station)}>
                      <RotateCcw /> {t("kitchen.reprint.button")}
                    </Button>
                  ) : null}
                </li>
              ))}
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
