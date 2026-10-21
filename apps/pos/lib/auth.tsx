"use client";

import type * as React from "react";
import { ApiError } from "@maharaja/api/errors";
import {
  AuthService,
  AuthSessionProvider,
  BrowserSessionStorage,
  InvalidCredentialsError,
  type AuthRepository,
  type AuthRole,
  type AuthSession,
  type PermissionCheck,
  useSession,
} from "@maharaja/auth";
import { branchApi } from "./branch-api";

const TWELVE_HOURS = 1000 * 60 * 60 * 12;

/** Signs in against the Maharaja API. The server decides who the user is and what they may do. */
class PosAuthRepository implements AuthRepository {
  async login({ email, password }: { email: string; password: string }) {
    try {
      const { token, user } = await branchApi.login(email, password);
      const now = Date.now();
      const expiresAt = new Date(now + TWELVE_HOURS).toISOString();
      const session: AuthSession = {
        user: { id: user.id, name: user.name, email: user.username, role: `pos_${user.role}` as AuthRole, permissions: user.permissions },
        tokens: { accessToken: token, tokenType: "Bearer", expiresAt },
        issuedAt: new Date(now).toISOString(),
        expiresAt,
      };
      return { session };
    } catch (error) {
      if (error instanceof ApiError && error.status === 401) throw new InvalidCredentialsError(error.message);
      throw error;
    }
  }

  async refresh(session: AuthSession) {
    return { session };
  }

  async revoke() {}
}

const posAuthService = new AuthService(new PosAuthRepository(), new BrowserSessionStorage());

export function PosAuthProvider({ children }: { children: React.ReactNode }) {
  return <AuthSessionProvider authService={posAuthService}>{children}</AuthSessionProvider>;
}

/** True when the signed-in user holds the permission. Use it to hide buttons they may not press. */
export function usePosCan(check: PermissionCheck) {
  const { status, can } = useSession();
  return status === "authenticated" && can(check);
}

export const can = (code: string): PermissionCheck => ({ anyOf: [code] });
