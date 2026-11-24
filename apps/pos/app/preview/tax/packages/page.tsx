"use client";

import * as React from "react";
import { FileArchive } from "lucide-react";
import { EmptyState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { PreviewPage } from "@/components/preview-page";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { PACKAGES, StateView, useScreenState } from "../_parts";

/* ------------------------------------------------------------------ */
/* POS-8.3 Past packages. Each day's summary package for the tax      */
/* authority, newest first, with its status and when it was sent.     */
/* Demo data only.                                                    */
/* ------------------------------------------------------------------ */

const STATUS_STYLE = {
  waiting: "border-primary bg-primary/[0.08] text-primary",
  built: "border-primary bg-primary/[0.08] text-primary",
  sent: "border-success/30 bg-success/[0.06] text-success",
} as const;

function PackagesScreen() {
  const { t, language } = usePosTranslation();
  const state = useScreenState();
  const day = (daysAgo: number) =>
    new Date(Date.now() - daysAgo * 86_400_000).toLocaleDateString(language === "ar" ? "ar-EG-u-nu-latn" : "en-GB", { weekday: "long", day: "numeric", month: "long" });

  if (state === "loading")
    return (
      <StateView
        state="loading"
        errorTitle=""
        loading={Array.from({ length: 6 }, (_, i) => (
          <Skeleton key={i} className="h-16 w-full rounded-xl" />
        ))}
      />
    );
  if (state === "error" || state === "denied") return <StateView state={state} errorTitle={t("tax.packages.errorTitle")} />;
  if (state === "empty") return <EmptyState className="rounded-xl border bg-card p-10" icon={FileArchive} title={t("tax.packages.emptyTitle")} description={t("tax.packages.emptyDesc")} />;

  return (
    <ul className="space-y-2">
      {PACKAGES.map((p) => (
        <li key={p.daysAgo} className="flex min-h-16 flex-wrap items-center gap-3 rounded-xl border border-border/70 bg-card px-4 py-3">
          <div className="min-w-0 flex-1">
            <p className="text-sm font-semibold">{day(p.daysAgo)}</p>
            <p className="text-xs text-muted-foreground">{p.sentAt ? t("tax.packages.sentAt", { time: p.sentAt }) : t(`tax.package.desc.${p.status}`)}</p>
          </div>
          <span className={cn("rounded-lg border px-3 py-1 text-xs font-medium", STATUS_STYLE[p.status])}>{t(`tax.package.status.${p.status}`)}</span>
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
      <React.Suspense>
        <PackagesScreen />
      </React.Suspense>
    </PreviewPage>
  );
}
