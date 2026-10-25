"use client";

import * as React from "react";
import Link from "next/link";
import { Info, Receipt } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, notify } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { Field } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.5 Tax, service charge and rounding: one settings page per     */
/* branch (BranchSalesSettings). Only stored here; the totals engine   */
/* (POS-3.3) applies it. Tax is per item, on the item card. A branch   */
/* that never saved uses: no service charge, no rounding.              */
/* ------------------------------------------------------------------ */

/** Rounding step in pounds; 0 = no rounding. */
const STEPS = ["0", "0.25", "0.50", "1.00"] as const;

export default function SettingsPreview() {
  const { t } = usePosTranslation();
  const [service, setService] = React.useState("12");
  const [rounding, setRounding] = React.useState<string>("0.50");
  const [saved, setSaved] = React.useState({ service: "12", rounding: "0.50" });
  const [error, setError] = React.useState(false);

  const dirty = service !== saved.service || rounding !== saved.rounding;

  function save() {
    const value = service.trim();
    const number = Number(value);
    if (!/^\d+(\.\d{1,2})?$/.test(value) || number > 100) return setError(true);
    setError(false);
    setSaved({ service: value, rounding });
    notify.success(t("common.saved"));
  }

  return (
    <PreviewPage
      appNameKey="nav.menu"
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/delivery-zones", label: t("menu.hub.zones") }}
      title={t("menu.settings.title")}
      subtitle={t("menu.settings.subtitle")}
      width="max-w-2xl"
      emptyIcon={Receipt}
      emptyTitle={t("menu.settings.emptyTitle")}
      emptyDesc={t("menu.settings.emptyDesc")}
    >
      <div className="space-y-4">
        <Card>
          <CardHeader>
            <CardTitle>{t("menu.settings.tax")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div role="note" className="flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
              <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
              <p>
                {t("menu.settings.taxNote")}{" "}
                <Link href="/preview/menu/categories" className="font-medium text-primary underline-offset-4 hover:underline">
                  {t("menu.hub.categories")}
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("menu.settings.service")}</CardTitle>
          </CardHeader>
          <CardContent>
            <div className="max-w-56">
              <Field
                id="service"
                label={t("menu.settings.servicePercent")}
                hint={t("menu.settings.serviceHint")}
                error={error ? t("menu.settings.serviceError") : undefined}
              >
                <Input
                  id="service"
                  dir="ltr"
                  inputMode="decimal"
                  value={service}
                  aria-invalid={error}
                  className={touch.comfortable}
                  onChange={(e) => setService(e.target.value)}
                />
              </Field>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>{t("menu.settings.rounding")}</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <p className="text-xs text-muted-foreground">{t("menu.settings.roundingHint")}</p>
            <div role="radiogroup" aria-label={t("menu.settings.rounding")} className="flex flex-wrap gap-2">
              {STEPS.map((s) => (
                <Button
                  key={s}
                  role="radio"
                  aria-checked={rounding === s}
                  variant={rounding === s ? "default" : "outline"}
                  className={touch.control}
                  onClick={() => setRounding(s)}
                >
                  {s === "0" ? t("menu.settings.noRounding") : t("menu.settings.roundTo", { n: s })}
                </Button>
              ))}
            </div>
          </CardContent>
        </Card>

        <div className="flex items-center justify-between gap-3">
          <p className={cn("text-xs", dirty ? "text-warning-foreground" : "text-muted-foreground")}>
            {dirty ? t("menu.settings.unsaved") : t("menu.settings.lastSaved")}
          </p>
          <Button className={touch.comfortable} disabled={!dirty} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </div>
    </PreviewPage>
  );
}
