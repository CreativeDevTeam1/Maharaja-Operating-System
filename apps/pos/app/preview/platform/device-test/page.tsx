"use client";

import * as React from "react";
import { CheckCircle2, Loader2, Printer, TriangleAlert, Banknote } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { PreviewPage } from "../../admin/_parts";

type Sim = "ok" | "printerOffline" | "noPaper" | "noDrawer";
type Device = "print" | "drawer";
type Result = { device: Device; ok: boolean; message: string; time: string };

const SIMS: Sim[] = ["ok", "printerOffline", "noPaper", "noDrawer"];

export default function DeviceTestPreview() {
  const { t } = usePosTranslation();
  const [sim, setSim] = React.useState<Sim>("ok");
  const [running, setRunning] = React.useState<Device | null>(null);
  const [result, setResult] = React.useState<Result | null>(null);

  function run(device: Device) {
    setRunning(device);
    setResult(null);
    window.setTimeout(() => {
      const failure = device === "print" ? (sim === "printerOffline" || sim === "noPaper" ? sim : null) : sim === "noDrawer" ? sim : null;
      setResult({
        device,
        ok: failure === null,
        message: failure ? t(`dev.err.${failure}`) : t(`dev.ok.${device}`),
        time: new Date().toLocaleTimeString("en-GB", { hour: "2-digit", minute: "2-digit" }),
      });
      setRunning(null);
    }, 1200);
  }

  const actions = [
    { device: "print" as const, icon: Printer, title: "dev.printTitle", desc: "dev.printDesc", label: "dev.print" },
    { device: "drawer" as const, icon: Banknote, title: "dev.drawerTitle", desc: "dev.drawerDesc", label: "dev.drawer" },
  ];

  return (
    <PreviewPage
      appNameKey="nav.platform"
      back={{ href: "/preview/platform", label: t("common.backToPlatform") }}
      title={t("dev.title")}
      subtitle={t("dev.subtitle")}
      width="max-w-3xl"
      emptyIcon={Printer}
      emptyTitle={t("dev.emptyTitle")}
      emptyDesc={t("dev.emptyDesc")}
    >
      <div role="group" aria-label={t("dev.sim")} className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("dev.sim")}</span>
        {SIMS.map((s) => (
          <Button key={s} size="sm" variant={sim === s ? "default" : "outline"} aria-pressed={sim === s} onClick={() => setSim(s)}>
            {t(`dev.sim.${s}`)}
          </Button>
        ))}
      </div>

      <div className="grid gap-3 sm:grid-cols-2">
        {actions.map(({ device, icon: Icon, title, desc, label }) => (
          <Card key={device}>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Icon className="size-4 text-primary" /> {t(title)}
              </CardTitle>
              <p className="text-xs text-muted-foreground">{t(desc)}</p>
            </CardHeader>
            <CardContent>
              <Button className={cn("w-full", touch.primary)} disabled={running !== null} onClick={() => run(device)}>
                {running === device ? (
                  <>
                    <Loader2 className="animate-spin" /> {t("dev.working")}
                  </>
                ) : (
                  t(label)
                )}
              </Button>
            </CardContent>
          </Card>
        ))}
      </div>

      <div
        role="status"
        aria-live="polite"
        className={cn(
          "mt-4 flex items-start gap-3 rounded-xl border p-4 text-sm",
          result === null && "border-dashed border-border bg-muted/30 text-muted-foreground",
          result?.ok && "border-success/30 bg-success/[0.05]",
          result && !result.ok && "border-destructive/30 bg-destructive/[0.05]",
        )}
      >
        {result?.ok ? <CheckCircle2 className="mt-0.5 size-4 shrink-0 text-success" /> : null}
        {result && !result.ok ? <TriangleAlert className="mt-0.5 size-4 shrink-0 text-destructive" /> : null}
        <div>
          <p className="font-medium">{result ? result.message : t("dev.noResult")}</p>
          {result ? <p className="mt-1 text-xs text-muted-foreground">{t("dev.time", { time: result.time })}</p> : null}
        </div>
      </div>
    </PreviewPage>
  );
}
