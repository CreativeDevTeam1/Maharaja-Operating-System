"use client";

import type * as React from "react";
import { ProtectedRoute as AuthProtectedRoute } from "@maharaja/auth";
import { KpiCard, KpiCardGrid, Skeleton } from "@maharaja/ui";
import { FactoryShell } from "../../components/FactoryShell";
import { useFactoryTranslation } from "../../lib";

function DashboardLoadingFallback() {
  const { t } = useFactoryTranslation();

  return (
    <div className="p-3 space-y-4 sm:p-4 lg:p-6 sm:space-y-5">
      <Skeleton className="h-16 rounded-lg" />
      <KpiCardGrid aria-label={t("common.loadingMetricData")}>
        {Array.from({ length: 4 }).map((_, index) => (
          <KpiCard
            key={index}
            label={t("common.loadingMetric")}
            value="—"
            state="loading"
            stateMessage={t("common.loadingMetric")}
          />
        ))}
      </KpiCardGrid>
      <Skeleton className="h-80 rounded-lg" />
    </div>
  );
}

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProtectedRoute
      fallback={<DashboardLoadingFallback />}
    >
      <FactoryShell>{children}</FactoryShell>
    </AuthProtectedRoute>
  );
}
