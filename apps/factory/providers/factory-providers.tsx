"use client";

import type * as React from "react";
import { AuthSessionProvider } from "@maharaja/auth";
import { factoryAuthService } from "../features/auth/infrastructure/factory-auth-service";
import { QueryProvider } from "./query-provider";

export function FactoryProviders({ children }: { children: React.ReactNode }) {
  return (
    <QueryProvider>
      <AuthSessionProvider authService={factoryAuthService}>{children}</AuthSessionProvider>
    </QueryProvider>
  );
}
