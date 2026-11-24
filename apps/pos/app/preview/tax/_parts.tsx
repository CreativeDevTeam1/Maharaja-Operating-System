"use client";

import * as React from "react";
import { CircleAlert, CircleCheck, CloudUpload, FileArchive, Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { usePosTranslation } from "@/lib/use-pos-translation";

/* ------------------------------------------------------------------ */
/* POS-E8 shared parts: the receipt tax icon, the daily package card */
/* and the screen states. The data comes from lib/tax-api.ts.         */
/* ------------------------------------------------------------------ */

/** POS-8.1: where a receipt is with the tax authority (the API's TaxStatus, lower case). */
export type TaxStatus = "sent" | "waiting" | "failed";

const STATUS_ICON = {
  sent: { icon: CircleCheck, className: "text-success", label: "tax.receipts.sent" },
  waiting: { icon: CloudUpload, className: "text-muted-foreground", label: "tax.receipts.pending" },
  failed: { icon: CircleAlert, className: "text-destructive", label: "tax.receipts.failed" },
} as const;

/** The small icon next to a receipt number; its meaning is read out and shown on hover. */
export function TaxStatusIcon({ status, size = "size-4" }: { status: TaxStatus; size?: string }) {
  const { t } = usePosTranslation();
  const { icon: Icon, className, label } = STATUS_ICON[status];
  return (
    <span title={t(label)} className={cn("inline-flex", className)}>
      <Icon className={size} aria-hidden />
      <span className="sr-only">{t(label)}</span>
    </span>
  );
}

const LEGEND: Record<TaxStatus, string> = { sent: "tax.receipts.legendSent", waiting: "tax.receipts.legend", failed: "tax.receipts.legendFailed" };

/** What each receipt icon means, said once under a receipts list. */
export function TaxStatusLegend() {
  const { t } = usePosTranslation();
  return (
    <ul className="space-y-1 text-xs text-muted-foreground">
      {(["sent", "waiting", "failed"] as TaxStatus[]).map((s) => (
        <li key={s} className="flex items-center gap-1.5">
          <TaxStatusIcon status={s} size="size-3.5" /> {t(LEGEND[s])}
        </li>
      ))}
    </ul>
  );
}

const PACKAGE_STEPS = ["waiting", "built", "sent"] as const;
export type PackageStatus = (typeof PACKAGE_STEPS)[number];

/** POS-8.3: the package status, as three steps with the current one marked. */
export function PackageCard({ status, sentAt }: { status: PackageStatus; sentAt: string | null }) {
  const { t } = usePosTranslation();
  // once sent, every step is done
  const at = status === "sent" ? PACKAGE_STEPS.length : PACKAGE_STEPS.indexOf(status);
  return (
    <div className="space-y-3 rounded-xl border bg-card p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <FileArchive className="size-4 text-muted-foreground" aria-hidden /> {t("tax.package.title")}
      </p>
      <ol className="grid grid-cols-3 gap-2" aria-label={t("tax.package.title")}>
        {PACKAGE_STEPS.map((s, i) => (
          <li
            key={s}
            aria-current={PACKAGE_STEPS.indexOf(status) === i ? "step" : undefined}
            className={cn(
              "rounded-lg border px-3 py-2 text-center text-xs font-medium",
              i < at && "border-success/30 bg-success/[0.06] text-success",
              i === at && "border-primary bg-primary/[0.08] text-primary",
              i > at && "text-muted-foreground",
            )}
          >
            {t(`tax.package.status.${s}`)}
          </li>
        ))}
      </ol>
      <p className="text-sm text-muted-foreground">{t(`tax.package.desc.${status}`, { time: sentAt ?? "" })}</p>
    </div>
  );
}

/** Loading, error and no-permission look the same on every E8 screen; empty is the screen's own. */
export function StateView({ state, errorTitle, loading, onRetry }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode; onRetry?: () => void }) {
  const { t } = usePosTranslation();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? <Skeleton className="h-64 w-full rounded-xl" />}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={onRetry} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("tax.deniedDesc")} />;
}
