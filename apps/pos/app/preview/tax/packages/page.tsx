"use client";

import * as React from "react";
import { FileArchive } from "lucide-react";
import { EmptyState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { taxApi, type DailyPackage } from "@/lib/tax-api";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { useClock } from "../../payment/_parts";
import { StateView } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.3 Past packages. Each day's summary package for the tax      */
/* authority, newest first, with its status and when it was sent.     */
/* Data from taxApi (mock until the E8 endpoints exist).              */
/* ------------------------------------------------------------------ */

const STATUS_STYLE = {
  Waiting: "border-primary bg-primary/[0.08] text-primary",
  Built: "border-primary bg-primary/[0.08] text-primary",
  Sent: "border-success/30 bg-success/[0.06] text-success",
} as const;

function PackagesScreen() {
  const { t, language } = usePosTranslation();
  const clock = useClock();
  /** undefined while loading. */
  const [packages, setPackages] = React.useState<DailyPackage[] | undefined>(undefined);
  const [loadError, setLoadError] = React.useState(false);

  const load = React.useCallback(() => {
    setLoadError(false);
    setPackages(undefined);
    taxApi.listPackages().then(setPackages, () => setLoadError(true));
  }, []);
  React.useEffect(load, [load]);

  if (loadError) return <StateView state="error" errorTitle={t("tax.packages.errorTitle")} onRetry={load} />;
  if (!packages)
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      />
    );
  if (packages.length === 0) return <EmptyState className="rounded-xl border bg-card p-10" icon={FileArchive} title={t("tax.packages.emptyTitle")} description={t("tax.packages.emptyDesc")} />;

  const day = (date: string) =>
    new Date(`${date}T00:00:00`).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

  return (
    <ul className="space-y-2">
      {packages.map((p) => (
        <li key={p.businessDate} className="flex min-h-16 flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{day(p.businessDate)}</p>
            <p className="text-xs text-muted-foreground">{p.sentAtUtc ? t("tax.packages.sentAt", { time: clock(p.sentAtUtc) }) : t(`tax.package.desc.${p.status.toLowerCase()}`)}</p>
          </div>
          <span className={cn("rounded-lg border px-3 py-1 text-xs font-medium", STATUS_STYLE[p.status])}>{t(`tax.package.status.${p.status.toLowerCase()}`)}</span>
        </li>
      ))}
    </ul>
  );
}

export default function TaxPackagesPreview() {
  const { t } = usePosTranslation();
  return (
    <PreviewPage
      appNameKey="nav.tax"
      back={{ href: "/preview/tax", label: t("tax.backToHub") }}
      title={t("tax.packages.title")}
      subtitle={t("tax.packages.subtitle")}
      width="max-w-4xl"
    >
      <PackagesScreen />
    </PreviewPage>
  );
}
