"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info, Printer, TriangleAlert } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Label,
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
import { DEFAULT_BACKUP, DEFAULT_LANGUAGE, DEFAULT_SETUP, pick, PRINTERS, STATIONS, stationKey } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.1 Printer and station setup per branch. Four fixed stations;  */
/* each gets one printer and a test print. Demo data only.             */
/* ------------------------------------------------------------------ */

type Result = { ok: boolean; message: string };

export default function PrintersPreview() {
  const { t, language } = usePosTranslation();
  const [setup, setSetup] = React.useState(DEFAULT_SETUP);
  const [saved, setSaved] = React.useState(DEFAULT_SETUP);
  // each station can name a backup printer, used if its own printer is offline when we save
  const [backup, setBackup] = React.useState(DEFAULT_BACKUP);
  const [savedBackup, setSavedBackup] = React.useState(DEFAULT_BACKUP);
  // each station prints its tickets in its own language (POS-4.2); the Tickets screen reads this
  const [lang, setLang] = React.useState(DEFAULT_LANGUAGE);
  const [savedLang, setSavedLang] = React.useState(DEFAULT_LANGUAGE);
  const [busy, setBusy] = React.useState<Station | null>(null);
  const [results, setResults] = React.useState<Partial<Record<Station, Result>>>({});
  // stations we're about to save with an offline printer and no backup; non-empty opens the warning dialog
  const [warnStations, setWarnStations] = React.useState<Station[]>([]);
  const dirty = STATIONS.some(
    ({ id }) => setup[id] !== saved[id] || backup[id] !== savedBackup[id] || lang[id] !== savedLang[id],
  );

  function test(station: Station) {
    const printer = PRINTERS.find((p) => p.id === setup[station])!;
    setBusy(station);
    setResults((r) => ({ ...r, [station]: undefined }));
    // the demo answers after a short wait, like a real printer would
    window.setTimeout(() => {
      const name = pick(printer.name, language);
      setResults((r) => ({
        ...r,
        [station]: printer.online
          ? { ok: true, message: t("kitchen.printers.testSent", { printer: name }) }
          : { ok: false, message: t("kitchen.printers.testOffline", { printer: name }) },
      }));
      setBusy(null);
    }, 900);
  }

  function doSave() {
    setSaved(setup);
    setSavedBackup(backup);
    setSavedLang(lang);
    notify.success(t("common.saved"));
    setWarnStations([]);
  }

  function save() {
    const atRisk = STATIONS.filter(({ id }) => {
      const printer = PRINTERS.find((p) => p.id === setup[id])!;
      return !printer.online && !backup[id];
    }).map(({ id }) => id);
    if (atRisk.length > 0) {
      setWarnStations(atRisk);
      return;
    }
    doSave();
  }

  return (
    <PreviewPage
      appNameKey="nav.kitchen"
      back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }}
      next={{ href: "/preview/kitchen/tickets", label: t("kitchen.hub.tickets") }}
      title={t("kitchen.printers.title")}
      subtitle={t("kitchen.printers.subtitle")}
      emptyIcon={Printer}
      emptyTitle={t("kitchen.printers.emptyTitle")}
      emptyDesc={t("kitchen.printers.emptyDesc")}
    >
      <div role="note" className="mb-4 flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
        <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
        <p>
          {t("kitchen.printers.routingNote")}{" "}
          <Link href="/preview/menu/categories" className="font-semibold text-primary underline-offset-4 hover:underline">
            {t("menu.hub.categories")}
          </Link>
        </p>
      </div>

      <Card>
        <CardContent className="divide-y divide-border p-0">
          {STATIONS.map(({ id, icon: Icon }) => {
            const printer = PRINTERS.find((p) => p.id === setup[id])!;
            const result = results[id];
            return (
              <div key={id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_240px_auto] sm:items-center">
                <div className="flex items-start gap-3">
                  <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                    <Icon className="size-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{t(stationKey(id))}</p>
                    <p className="text-xs text-muted-foreground">{t(`${stationKey(id)}Desc`)}</p>
                  </div>
                </div>
                <div className="space-y-1">
                  <Select value={setup[id]} onValueChange={(v) => {
                      setSetup((s) => ({ ...s, [id]: v }));
                      // an old test result belongs to the old printer
                      setResults((r) => ({ ...r, [id]: undefined }));
                    }}>
                    <SelectTrigger aria-label={t("kitchen.printers.printerFor", { station: t(stationKey(id)) })} className={`w-full ${touch.comfortable} data-[size=default]:h-12`}>
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {PRINTERS.map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <span
                            aria-hidden
                            className={`inline-block size-2 shrink-0 rounded-full ${p.online ? "bg-success" : "bg-danger"}`}
                          />
                          {pick(p.name, language)} <span dir="ltr" className="text-xs text-muted-foreground">{p.address}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Badge variant={printer.online ? "success" : "destructive"}>
                    {t(printer.online ? "kitchen.printers.online" : "kitchen.printers.offline")}
                  </Badge>
                </div>
                <Button variant="outline" className={touch.control} loading={busy === id} onClick={() => test(id)}>
                  {t("kitchen.printers.test")}
                </Button>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
                  <Label htmlFor={`backup-${id}`} className="text-xs font-medium text-muted-foreground">
                    {t("kitchen.printers.backup")}
                  </Label>
                  <Select
                    value={backup[id] || "none"}
                    onValueChange={(v) => setBackup((b) => ({ ...b, [id]: v === "none" ? "" : v }))}
                  >
                    <SelectTrigger
                      id={`backup-${id}`}
                      aria-label={t("kitchen.printers.backupFor", { station: t(stationKey(id)) })}
                      className={`w-56 ${touch.comfortable}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">{t("kitchen.printers.noBackup")}</SelectItem>
                      {PRINTERS.filter((p) => p.id !== setup[id]).map((p) => (
                        <SelectItem key={p.id} value={p.id}>
                          <span
                            aria-hidden
                            className={`inline-block size-2 shrink-0 rounded-full ${p.online ? "bg-success" : "bg-danger"}`}
                          />
                          {pick(p.name, language)} <span dir="ltr" className="text-xs text-muted-foreground">{p.address}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  {!printer.online && !backup[id] ? (
                    <span className="flex items-center gap-1 text-xs text-danger-foreground">
                      <TriangleAlert className="size-3.5 shrink-0" /> {t("kitchen.printers.offlineNoBackup")}
                    </span>
                  ) : null}
                </div>
                <div className="flex flex-wrap items-center gap-2 sm:col-span-3">
                  <Label htmlFor={`lang-${id}`} className="text-xs font-medium text-muted-foreground">
                    {t("kitchen.printers.ticketLanguage")}
                  </Label>
                  <Select value={lang[id]} onValueChange={(v: "ar" | "en") => setLang((s) => ({ ...s, [id]: v }))}>
                    <SelectTrigger
                      id={`lang-${id}`}
                      aria-label={t("kitchen.printers.ticketLanguageFor", { station: t(stationKey(id)) })}
                      className={`w-40 ${touch.control}`}
                    >
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="ar">{t("kitchen.tickets.arabic")}</SelectItem>
                      <SelectItem value="en">{t("kitchen.tickets.english")}</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                {result ? (
                  <p
                    role="status"
                    className={`flex items-start gap-1.5 text-sm sm:col-span-3 ${result.ok ? "text-success-foreground" : "text-danger-foreground"}`}
                  >
                    {result.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0" /> : <TriangleAlert className="mt-0.5 size-4 shrink-0" />}
                    {result.message}
                  </p>
                ) : null}
              </div>
            );
          })}
        </CardContent>
      </Card>

      <div className="mt-4 flex flex-wrap items-center justify-end gap-2">
        <span className="text-xs text-muted-foreground">{t(dirty ? "menu.settings.unsaved" : "menu.settings.lastSaved")}</span>
        <Button variant="outline" className={touch.control} disabled={!dirty} onClick={() => setSetup(saved)}>
          {t("common.cancel")}
        </Button>
        <Button className={touch.control} disabled={!dirty} onClick={save}>
          {t("common.save")}
        </Button>
      </div>

      <Dialog open={warnStations.length > 0} onOpenChange={(open) => !open && setWarnStations([])}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("kitchen.printers.saveWarningTitle")}</DialogTitle>
            <DialogDescription>{t("kitchen.printers.saveWarningDesc")}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-sm">
            {warnStations.map((id) => (
              <li key={id} className="flex items-center gap-1.5">
                <TriangleAlert className="size-3.5 shrink-0 text-danger-foreground" />
                {t(stationKey(id))}
              </li>
            ))}
          </ul>
          <DialogFooter>
            <DialogClose asChild>
              <Button variant="outline" className={touch.control}>{t("common.cancel")}</Button>
            </DialogClose>
            <Button className={touch.control} onClick={doSave}>{t("kitchen.printers.saveAnyway")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
