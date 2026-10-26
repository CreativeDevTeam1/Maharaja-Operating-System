"use client";

import * as React from "react";
import Link from "next/link";
import { Info, Receipt } from "lucide-react";
import { Button, Card, CardContent, CardHeader, CardTitle, Input, notify } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { can, usePosCan } from "@/lib/auth";
import { Can } from "@/lib/guards";
import { menuApi, type SalesSettings } from "@/lib/menu-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";
import { AdminPage, attempt, QueryView, useBranchQuery } from "@/app/admin/admin-query";
import { Field, money } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-2.5 Tax, service charge and rounding: one settings page per     */
/* branch (BranchSalesSettings). Only stored here; the totals engine   */
/* (POS-3.3) applies it. Tax is per item, on the item card. A branch   */
/* that never saved uses: no service charge, no rounding.              */
/* Reads and writes /api/pos/settings.                                 */
/* ------------------------------------------------------------------ */

/** Rounding step in pounds; 0 = no rounding. */
const STEPS = ["0.00", "0.25", "0.50", "1.00"] as const;

function SettingsForm({ initial, onSaved }: { initial: SalesSettings; onSaved: (settings: SalesSettings) => void }) {
  const { t } = usePosTranslation();
  const canEdit = usePosCan(can("settings.manage"));
  const saved = { service: String(initial.serviceChargePercent), rounding: money(initial.roundingStep) };
  const [service, setService] = React.useState(saved.service);
  const [rounding, setRounding] = React.useState(saved.rounding);
  const [error, setError] = React.useState(false);
  const [busy, setBusy] = React.useState(false);

  // a step set elsewhere (e.g. by a menu import) still shows as a choice
  const steps = STEPS.includes(saved.rounding as (typeof STEPS)[number]) ? STEPS : [...STEPS, saved.rounding];
  const dirty = service.trim() !== saved.service || rounding !== saved.rounding;

  async function save() {
    const value = service.trim();
    if (!/^\d+(\.\d{1,2})?$/.test(value) || Number(value) > 100) return setError(true);
    setError(false);
    setBusy(true);
    const result = await attempt(() => menuApi.saveSettings({ serviceChargePercent: Number(value), roundingStep: Number(rounding) }));
    setBusy(false);
    if (!result.ok) return;
    onSaved(result.value);
    notify.success(t("common.saved"));
  }

  return (
    <div className="space-y-4">
      {initial.updatedAtUtc === null ? (
        <div role="note" className="flex items-start gap-2 rounded-xl border border-info/20 bg-info/[0.05] p-3 text-sm">
          <Info className="mt-0.5 size-4 shrink-0 text-info-foreground" />
          <p>{t("menu.settings.emptyDesc")}</p>
        </div>
      ) : null}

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
                readOnly={!canEdit}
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
            {steps.map((s) => (
              <Button
                key={s}
                role="radio"
                aria-checked={rounding === s}
                variant={rounding === s ? "default" : "outline"}
                disabled={!canEdit && rounding !== s}
                className={touch.control}
                onClick={() => setRounding(s)}
              >
                {Number(s) === 0 ? t("menu.settings.noRounding") : t("menu.settings.roundTo", { n: s })}
              </Button>
            ))}
          </div>
        </CardContent>
      </Card>

      <Can check={can("settings.manage")}>
        <div className="flex items-center justify-between gap-3">
          <p className={cn("text-xs", dirty ? "text-warning-foreground" : "text-muted-foreground")}>
            {dirty ? t("menu.settings.unsaved") : t("menu.settings.lastSaved")}
          </p>
          <Button className={touch.comfortable} disabled={!dirty} loading={busy} onClick={save}>
            {t("common.save")}
          </Button>
        </div>
      </Can>
    </div>
  );
}

export default function SettingsPage() {
  const { t } = usePosTranslation();
  const settings = useBranchQuery(menuApi.getSettings);

  return (
    <AdminPage
      title={t("menu.settings.title")}
      subtitle={t("menu.settings.subtitle")}
      query={settings}
      permission={can("settings.read")}
      back={{ href: "/preview/menu", label: t("common.backToMenu") }}
      next={{ href: "/preview/menu/delivery-zones", label: t("menu.hub.zones") }}
      appName={t("nav.menu")}
      width="max-w-2xl"
    >
      <QueryView
        query={settings}
        emptyIcon={Receipt}
        emptyTitle={t("menu.settings.emptyTitle")}
        emptyDesc={t("menu.settings.emptyDesc")}
        isEmpty={(s) => !s}
      >
        {/* keyed by the save time so a save resets the form's "unsaved" baseline */}
        {(data) => <SettingsForm key={data.updatedAtUtc ?? "defaults"} initial={data} onSaved={settings.setData} />}
      </QueryView>
    </AdminPage>
  );
}
