"use client";

import type * as React from "react";
import { ProtectedRoute as AuthProtectedRoute } from "@maharaja/auth";
import { Skeleton } from "@maharaja/ui";
import { FactoryShell } from "../../components/FactoryShell";

function DashboardLoadingFallback() {
  return (
    <div className="p-3 space-y-4 sm:p-4 lg:p-6 sm:space-y-5">
      <Skeleton className="h-16 rounded-lg" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {Array.from({ length: 4 }).map((_, index) => (
          <Skeleton key={index} className="h-20 rounded-lg" />
        ))}
      </div>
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
