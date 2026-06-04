"use client";

import * as React from "react";
import type { AuthService } from "../application/auth-service";
import type { AuthSession, AuthStatus, LoginCredentials, PermissionCheck } from "../domain/types";
import { canAccess } from "../permissions";

type AuthSessionContextValue = {
  status: AuthStatus;
  session: AuthSession | null;
  user: AuthSession["user"] | null;
  error: string | null;
  login(credentials: LoginCredentials): Promise<AuthSession>;
  logout(): Promise<void>;
  refresh(): Promise<AuthSession | null>;
  can(check?: PermissionCheck): boolean;
};

const AuthSessionContext = React.createContext<AuthSessionContextValue | null>(null);

export function AuthSessionProvider({
  authService,
  children,
}: {
  authService: AuthService;
  children: React.ReactNode;
}) {
  const [status, setStatus] = React.useState<AuthStatus>("loading");
  const [session, setSession] = React.useState<AuthSession | null>(null);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;

    queueMicrotask(() => {
      if (cancelled) return;

      const initialSession = authService.getSession();
      if (!initialSession) {
        setSession(null);
        setStatus("anonymous");
        return;
      }

      void authService.refresh()
        .then((nextSession) => {
          if (cancelled) return;
          setSession(nextSession);
          setStatus(nextSession ? "authenticated" : "anonymous");
        })
        .catch((cause) => {
          if (cancelled) return;
          setSession(null);
          setStatus("anonymous");
          setError(cause instanceof Error ? cause.message : "Unable to refresh session.");
        });
    });

    return () => {
      cancelled = true;
    };
  }, [authService]);

  const login = React.useCallback(
    async (credentials: LoginCredentials) => {
      setStatus("loading");
      setError(null);

      try {
        const nextSession = await authService.login(credentials);
        setSession(nextSession);
        setStatus("authenticated");
        return nextSession;
      } catch (cause) {
        setSession(null);
        setStatus("anonymous");
        setError(cause instanceof Error ? cause.message : "Unable to sign in.");
        throw cause;
      }
    },
    [authService],
  );

  const logout = React.useCallback(async () => {
    setStatus("loading");
    await authService.logout();
    setSession(null);
    setStatus("anonymous");
  }, [authService]);

  const refresh = React.useCallback(async () => {
    const nextSession = await authService.refresh();
    setSession(nextSession);
    setStatus(nextSession ? "authenticated" : "anonymous");
    return nextSession;
  }, [authService]);

  const can = React.useCallback(
    (check?: PermissionCheck) => canAccess(session?.user, check),
    [session],
  );

  const value = React.useMemo(
    () => ({
      status,
      session,
      user: session?.user ?? null,
      error,
      login,
      logout,
      refresh,
      can,
    }),
    [can, error, login, logout, refresh, session, status],
  );

  return <AuthSessionContext.Provider value={value}>{children}</AuthSessionContext.Provider>;
}

export function useSession() {
  const context = React.useContext(AuthSessionContext);

  if (!context) {
    throw new Error("useSession must be used inside AuthSessionProvider.");
  }

  return context;
}
