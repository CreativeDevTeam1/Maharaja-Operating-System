"use client";

import type * as React from "react";
import {
  AuthService,
  AuthSessionProvider,
  BrowserSessionStorage,
  MockAuthRepository,
  type PermissionCheck,
  useSession,
} from "@maharaja/auth";

// ponytail: POS has no login yet, so the mock repository is never asked to sign in.
// Swap for the real API repository when POS auth lands.
const posAuthService = new AuthService(new MockAuthRepository(), new BrowserSessionStorage());

export function PosAuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthSessionProvider authService={posAuthService}>{children}</AuthSessionProvider>;
}

/** Placeholder until POS-E0-BE names the permission. */
export const DEVICES_TEST: PermissionCheck = { anyOf: ["pos.devices.test"] };

/**
 * `can()` from the session, except that with no session in development it allows,
 * so screens stay usable before POS has a login. Production with no session denies.
 */
export function usePosCan(check: PermissionCheck) {
  const { status, can } = useSession();
  if (status !== "authenticated") return process.env.NODE_ENV === "development";
  return can(check);
}
