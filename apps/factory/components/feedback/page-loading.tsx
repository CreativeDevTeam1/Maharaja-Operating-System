"use client";

import * as React from "react";
import { KpiCard, KpiCardGrid, Skeleton } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useFactoryTranslation } from "@/lib";

export type PageLoadingProps = {
  /**
   * Visual scaffold to render.
   *
   * - `form`     — page header + tall body skeleton (form/result pages)
   * - `table`      — page header + KPI grid + table body (dashboard-backed lists)
   * - `data-table` — page header + table body (inventory and management lists)
   * - `detail`     — page header + 2-column metric grid + body
   * - `simple`     — single short skeleton
   */
  variant?: "form" | "table" | "data-table" | "detail" | "simple";
  className?: string;
};

/**
 * Standard loading scaffold used by every Factory page while data is fetched.
 *
 * Picking a variant that matches the eventual layout keeps the perceived
 * shift on first paint small; for non-standard layouts use `Skeleton` directly.
 */
export function PageLoading({ variant = "form", className }: PageLoadingProps) {
  const { t } = useFactoryTranslation();

  return (
    <div className={cn("p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5", className)}>
      <Skeleton className="h-16 rounded-lg" />
      {variant === "form" ? <Skeleton className="h-64 rounded-lg" /> : null}
      {variant === "table" ? (
        <>
          <KpiCardGrid columns={4}>
            {Array.from({ length: 4 }).map((_, index) => (
              <KpiCard
                key={index}
                label={t("common.loadingMetric")}
                state="loading"
                stateMessage={t("common.loadingMetricData")}
                accessibilityLabel={t("common.loadingMetricData")}
              />
            ))}
          </KpiCardGrid>
          <Skeleton className="h-[var(--table-card-shell-height)] rounded-lg" />
        </>
      ) : null}
      {variant === "data-table" ? <Skeleton className="h-[var(--table-card-shell-height)] rounded-lg" /> : null}
      {variant === "detail" ? (
        <>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-16 rounded-lg" />
            ))}
          </div>
          <Skeleton className="h-64 rounded-lg" />
        </>
      ) : null}
      {variant === "simple" ? null : null}
    </div>
  );
}
