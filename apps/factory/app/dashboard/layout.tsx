"use client";

import type * as React from "react";
import { PageLoading } from "@maharaja/ui";
import { ProtectedRoute as AuthProtectedRoute } from "@maharaja/auth";
import { FactoryShell } from "../../components/FactoryShell";

export default function DashboardLayout({ children }: { children: React.ReactNode }) {
  return (
    <AuthProtectedRoute
      check={{ allOf: ["factory.dashboard.read"] }}
      fallback={<PageLoading label="Loading factory workspace" />}
    >
      <FactoryShell>{children}</FactoryShell>
    </AuthProtectedRoute>
  );
}
