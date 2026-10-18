"use client";

import * as React from "react";
import { Plug } from "lucide-react";
import { Badge, Button, Card, CardContent } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { PreviewPage } from "../../admin/_parts";

type Scenario = "healthy" | "delayed" | "failing";

const SCENARIOS: Scenario[] = ["healthy", "delayed", "failing"];
const BADGE: Record<Scenario, "success" | "warning" | "destructive"> = {
  healthy: "success",
  delayed: "warning",
  failing: "destructive",
};
const DOT: Record<Scenario, string> = { healthy: "bg-success", delayed: "bg-warning", failing: "bg-destructive" };

/** Minutes since last sent / received and messages waiting, per scenario and system. */
const NUMBERS: Record<Scenario, Array<{ system: string; sent: number | null; received: number | null; waiting: number }>> = {
  healthy: [
    { system: "office", sent: 2, received: 1, waiting: 0 },
    { system: "accounting", sent: 14, received: 14, waiting: 0 },
    { system: "delivery", sent: 5, received: 3, waiting: 0 },
  ],
  delayed: [
    { system: "office", sent: 18, received: 2, waiting: 6 },
    { system: "accounting", sent: 75, received: 75, waiting: 12 },
    { system: "delivery", sent: 5, received: 3, waiting: 0 },
  ],
  failing: [
    { system: "office", sent: 190, received: 190, waiting: 48 },
    { system: "accounting", sent: null, received: null, waiting: 31 },
    { system: "delivery", sent: 190, received: 190, waiting: 9 },
  ],
};

export default function IntegrationPreview() {
  const { t } = usePosTranslation();
  const [scenario, setScenario] = React.useState<Scenario>("healthy");

  const ago = (minutes: number | null) => {
    if (minutes === null) return t("integ.ago.never");
    return minutes < 60 ? t("integ.ago.min", { n: minutes }) : t("integ.ago.hour", { n: Math.floor(minutes / 60) });
  };

  return (
    <PreviewPage
      appNameKey="nav.platform"
      back={{ href: "/preview/platform", label: t("common.backToPlatform") }}
      title={t("integ.title")}
      subtitle={t("integ.subtitle")}
      width="max-w-3xl"
      emptyIcon={Plug}
      emptyTitle={t("integ.emptyTitle")}
      emptyDesc={t("integ.emptyDesc")}
    >
      <div role="group" aria-label={t("integ.scenario")} className="mb-3 flex flex-wrap items-center gap-1.5">
        <span className="text-xs font-medium text-muted-foreground">{t("integ.scenario")}</span>
        {SCENARIOS.map((s) => (
          <Button key={s} size="sm" variant={scenario === s ? "default" : "outline"} aria-pressed={scenario === s} onClick={() => setScenario(s)}>
            {t(`integ.scenario.${s}`)}
          </Button>
        ))}
      </div>

      <div className="space-y-3">
        {NUMBERS[scenario].map((row) => (
          <Card key={row.system}>
            <CardContent className="space-y-1.5">
              <div className="flex items-center justify-between gap-3">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                  <span className={`size-2.5 rounded-full ${DOT[scenario]}`} />
                  {t(`integ.system.${row.system}`)}
                </h2>
                <Badge variant={BADGE[scenario]}>{t(`integ.status.${scenario}`)}</Badge>
              </div>
              <p className="text-sm font-medium">
                {t("integ.line", { sent: ago(row.sent), received: ago(row.received), waiting: row.waiting })}
              </p>
              <p className="text-xs text-muted-foreground">{t(`integ.hint.${scenario}`)}</p>
            </CardContent>
          </Card>
        ))}
      </div>
    </PreviewPage>
  );
}
