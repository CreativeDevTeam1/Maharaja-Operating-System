"use client";

import type * as React from "react";
import { AuthSessionProvider } from "@maharaja/auth";
import { factoryAuthService } from "../features/auth/infrastructure/factory-auth-service";

export function FactoryProviders({ children }: { children: React.ReactNode }) {
  return <AuthSessionProvider authService={factoryAuthService}>{children}</AuthSessionProvider>;
}
