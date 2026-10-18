"use client";

import type * as React from "react";
import { AuthService, AuthSessionProvider, BrowserSessionStorage, MockAuthRepository } from "@maharaja/auth";

// ponytail: mock sign-in until this app's backend is decided, then swap in an API-backed AuthRepository like the factory's.
const authService = new AuthService(new MockAuthRepository(), new BrowserSessionStorage());

export function AppProviders({ children }: { children: React.ReactNode }) {
  return <AuthSessionProvider authService={authService}>{children}</AuthSessionProvider>;
}
