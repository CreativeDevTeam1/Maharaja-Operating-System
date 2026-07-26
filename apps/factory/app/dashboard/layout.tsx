"use client";

import type * as React from "react";
import { ProtectedRoute as AuthProtectedRoute } from "@maharaja/auth";
import { KpiCard, KpiCardGrid, Skeleton } from "@maharaja/ui";
import { FactoryShell } from "../../components/FactoryShell";

function DashboardLoadingFallback() {
  return (
    <div className="p-3 space-y-4 sm:p-4 lg:p-6 sm:space-y-5">
      <Skeleton className="h-16 rounded-lg" />
      <KpiCardGrid aria-label="Loading dashboard metrics">
        {Array.from({ length: 4 }).map((_, index) => (
          <KpiCard
            key={index}
            label={`Dashboard KPI ${index + 1}`}
            value="—"
            state="loading"
            stateMessage="Loading dashboard metric"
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
