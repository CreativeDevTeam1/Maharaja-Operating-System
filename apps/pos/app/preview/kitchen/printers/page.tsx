"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info, TriangleAlert } from "lucide-react";
import { Badge, Button, Card, CardContent, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Input, Label, notify, Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@maharaja/ui";
import type { Station } from "@/lib/menu-api";
import { can, usePosCan } from "@/lib/auth";
import { printingApi, type PosPrinter } from "@/lib/printing-api";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { STATIONS, stationKey } from "../_parts";

type Result = { ok: boolean; message: string };
const emptySetup = (): Record<Station, string> => ({ Cashier: "", Kitchen: "", Bar: "", Pickup: "" });

export default function PrintersPreview() {
  const { t } = usePosTranslation();
  const canManage = usePosCan(can("kitchen.printers.manage"));
  const [printers, setPrinters] = React.useState<PosPrinter[]>([]);
  const [setup, setSetup] = React.useState(emptySetup);
  const [saved, setSaved] = React.useState(emptySetup);
  const [busy, setBusy] = React.useState<string | null>("load");
  const [results, setResults] = React.useState<Partial<Record<Station, Result>>>({});
  const [name, setName] = React.useState("");
  const [address, setAddress] = React.useState("");
  // stations about to be saved onto an offline printer; non-empty opens the warning dialog
  const [warnStations, setWarnStations] = React.useState<Station[]>([]);
  const dirty = STATIONS.some(({ id }) => setup[id] && setup[id] !== saved[id]);

  const load = React.useCallback(async () => {
    setBusy("load");
    try {
      const [nextPrinters, assignments] = await Promise.all([printingApi.listPrinters(), printingApi.listAssignments()]);
      const next = emptySetup();
      assignments.forEach((row) => { next[row.station] = row.printerId; });
      setPrinters(nextPrinters);
      setSetup(next);
      setSaved(next);
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }, [t]);

  React.useEffect(() => { void load(); }, [load]);

  async function test(station: Station) {
    const printer = printers.find((row) => row.id === setup[station]);
    if (!printer) return;
    setBusy(station);
    try {
      const job = await printingApi.test(printer.id);
      setResults((rows) => ({ ...rows, [station]: { ok: job.status === "Printed", message: t(job.status === "Printed" ? "kitchen.printers.testSent" : "kitchen.printers.testOffline", { printer: printer.name }) } }));
    } catch (error) {
      setResults((rows) => ({ ...rows, [station]: { ok: false, message: error instanceof Error ? error.message : t("common.error") } }));
    } finally {
      setBusy(null);
    }
  }

  function save() {
    const atRisk = STATIONS.filter(({ id }) => {
      const printer = printers.find((row) => row.id === setup[id]);
      return setup[id] !== saved[id] && printer && !printer.isOnline;
    }).map(({ id }) => id);
    if (atRisk.length > 0) setWarnStations(atRisk);
    else void doSave();
  }

  async function doSave() {
    setWarnStations([]);
    setBusy("save");
    try {
      await Promise.all(STATIONS.filter(({ id }) => setup[id] && setup[id] !== saved[id]).map(({ id }) => printingApi.assign(id, setup[id])));
      setSaved({ ...setup });
      notify.success(t("common.saved"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  async function addPrinter() {
    if (!name.trim() || !address.trim()) return;
    setBusy("add");
    try {
      const printer = await printingApi.createPrinter({ name: name.trim(), address: address.trim(), isOnline: true, isActive: true });
      setPrinters((rows) => [...rows, printer]);
      setName("");
      setAddress("");
      notify.success(t("common.saved"));
    } catch (error) {
      notify.error(error instanceof Error ? error.message : t("common.error"));
    } finally {
      setBusy(null);
    }
  }

  return (
    <PreviewPage appNameKey="nav.kitchen" back={{ href: "/preview/kitchen", label: t("common.backToKitchen") }} next={{ href: "/preview/kitchen/tickets", label: t("kitchen.hub.tickets") }} title={t("kitchen.printers.title")} subtitle={t("kitchen.printers.subtitle")}>
      <div role="note" className="mb-4 flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm"><Info className="mt-0.5 size-4 shrink-0 text-info-foreground" /><p>{t("kitchen.printers.routingNote")} <Link href="/preview/menu/categories" className="font-semibold text-primary hover:underline">{t("menu.hub.categories")}</Link></p></div>
      {canManage ? <Card className="mb-4"><CardContent className="grid gap-3 p-4 sm:grid-cols-[1fr_1fr_auto] sm:items-end"><div className="space-y-1.5"><Label htmlFor="printer-name">{t("kitchen.printers.name")}</Label><Input id="printer-name" value={name} onChange={(event) => setName(event.target.value)} /></div><div className="space-y-1.5"><Label htmlFor="printer-address">{t("kitchen.printers.address")}</Label><Input id="printer-address" dir="ltr" value={address} onChange={(event) => setAddress(event.target.value)} placeholder="tcp://192.168.1.20:9100" /></div><Button loading={busy === "add"} disabled={!name.trim() || !address.trim()} onClick={addPrinter}>{t("kitchen.printers.add")}</Button></CardContent></Card> : null}
      <Card><CardContent className="divide-y divide-border p-0">
        {busy === "load" ? <p className="p-6 text-sm text-muted-foreground">{t("common.loading")}</p> : null}
        {busy !== "load" && printers.length === 0 ? <div className="p-6 text-center"><p className="font-semibold">{t("kitchen.printers.emptyTitle")}</p><p className="text-sm text-muted-foreground">{t("kitchen.printers.emptyDesc")}</p></div> : null}
        {printers.length ? STATIONS.map(({ id, icon: Icon }) => {
          const printer = printers.find((row) => row.id === setup[id]);
          const result = results[id];
          return <div key={id} className="grid gap-3 p-4 sm:grid-cols-[minmax(0,1fr)_240px_auto] sm:items-center"><div className="flex items-start gap-3"><div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-primary/[0.08] text-primary"><Icon className="size-4" /></div><div><p className="text-sm font-semibold">{t(stationKey(id))}</p><p className="text-xs text-muted-foreground">{t(`${stationKey(id)}Desc`)}</p></div></div><div className="space-y-1"><Select disabled={!canManage} value={setup[id]} onValueChange={(value) => { setSetup((rows) => ({ ...rows, [id]: value })); setResults((rows) => ({ ...rows, [id]: undefined })); }}><SelectTrigger aria-label={t("kitchen.printers.printerFor", { station: t(stationKey(id)) })} className={`w-full ${touch.comfortable} data-[size=default]:h-12`}><SelectValue placeholder={t("kitchen.printers.select")} /></SelectTrigger><SelectContent>{printers.filter((row) => row.isActive).map((row) => <SelectItem key={row.id} value={row.id}><span aria-hidden className={`inline-block size-2 shrink-0 rounded-full ${row.isOnline ? "bg-success" : "bg-danger"}`} />{row.name} <span dir="ltr" className="text-xs text-muted-foreground">{row.address}</span></SelectItem>)}</SelectContent></Select>{printer ? <Badge variant={printer.isOnline ? "success" : "destructive"}>{t(printer.isOnline ? "kitchen.printers.online" : "kitchen.printers.offline")}</Badge> : null}</div><Button variant="outline" disabled={!printer} loading={busy === id} onClick={() => test(id)}>{t("kitchen.printers.test")}</Button>{result ? <p role="status" className={`flex items-start gap-1.5 text-sm sm:col-span-3 ${result.ok ? "text-success-foreground" : "text-danger-foreground"}`}>{result.ok ? <CheckCircle2 className="mt-0.5 size-4" /> : <TriangleAlert className="mt-0.5 size-4" />}{result.message}</p> : null}</div>;
        }) : null}
      </CardContent></Card>
      {canManage && printers.length ? <div className="mt-4 flex items-center justify-end gap-2"><span className="text-xs text-muted-foreground">{t(dirty ? "menu.settings.unsaved" : "menu.settings.lastSaved")}</span><Button variant="outline" disabled={!dirty} onClick={() => setSetup({ ...saved })}>{t("common.cancel")}</Button><Button disabled={!dirty} loading={busy === "save"} onClick={save}>{t("common.save")}</Button></div> : null}
      <Dialog open={warnStations.length > 0} onOpenChange={(open) => !open && setWarnStations([])}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{t("kitchen.printers.saveWarningTitle")}</DialogTitle>
            <DialogDescription>{t("kitchen.printers.saveWarningDesc")}</DialogDescription>
          </DialogHeader>
          <ul className="space-y-1.5 text-sm">
            {warnStations.map((id) => <li key={id} className="flex items-center gap-1.5"><TriangleAlert className="size-3.5 shrink-0 text-danger-foreground" />{t(stationKey(id))}</li>)}
          </ul>
          <DialogFooter>
            <DialogClose asChild><Button variant="outline" className={touch.control}>{t("common.cancel")}</Button></DialogClose>
            <Button className={touch.control} onClick={() => void doSave()}>{t("kitchen.printers.saveAnyway")}</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </PreviewPage>
  );
}
