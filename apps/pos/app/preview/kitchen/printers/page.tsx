"use client";

import * as React from "react";
import Link from "next/link";
import { CheckCircle2, Info, Printer, TriangleAlert } from "lucide-react";
import {
  Badge,
  Button,
  Card,
  CardContent,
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
import { DEFAULT_SETUP, pick, PRINTERS, STATIONS, stationKey } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-4.1 Printer and station setup per branch. Four fixed stations;  */
/* each gets one printer and a test print. Demo data only.             */
/* ------------------------------------------------------------------ */

type Result = { ok: boolean; message: string };

export default function PrintersPreview() {
  const { t, language } = usePosTranslation();
  const [setup, setSetup] = React.useState(DEFAULT_SETUP);
  const [saved, setSaved] = React.useState(DEFAULT_SETUP);
  const [busy, setBusy] = React.useState<Station | null>(null);
  const [results, setResults] = React.useState<Partial<Record<Station, Result>>>({});
  const dirty = STATIONS.some(({ id }) => setup[id] !== saved[id]);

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

  function save() {
    setSaved(setup);
    notify.success(t("common.saved"));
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
                          {pick(p.name, language)} <span dir="ltr" className="text-xs text-muted-foreground">{p.address}</span>
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                  <Badge variant={printer.online ? "success" : "destructive"}>
                    {t(printer.online ? "kitchen.printers.online" : "kitchen.printers.offline")}
                  </Badge>
                </div>
                <Button variant="outline" loading={busy === id} onClick={() => test(id)}>
                  {t("kitchen.printers.test")}
                </Button>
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
        <Button variant="outline" disabled={!dirty} onClick={() => setSetup(saved)}>
          {t("common.cancel")}
        </Button>
        <Button disabled={!dirty} onClick={save}>
          {t("common.save")}
        </Button>
      </div>
    </PreviewPage>
  );
}
