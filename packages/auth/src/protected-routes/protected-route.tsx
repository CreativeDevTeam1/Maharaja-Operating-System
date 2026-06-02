"use client";

import * as React from "react";
import type { PermissionCheck } from "../domain/types";
import { useSession } from "../session/auth-session-provider";

export function ProtectedRoute({
  children,
  check,
  fallback = null,
  loginPath = "/login",
}: {
  children: React.ReactNode;
  check?: PermissionCheck;
  fallback?: React.ReactNode;
  loginPath?: string;
}) {
  const { status, can } = useSession();

  React.useEffect(() => {
    if (status === "anonymous") {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      const separator = loginPath.includes("?") ? "&" : "?";
      window.location.replace(`${loginPath}${separator}next=${encodeURIComponent(currentPath)}`);
    }
  }, [loginPath, status]);

  if (status === "loading") return fallback;
  if (status === "anonymous" || !can(check)) return fallback;

  return <>{children}</>;
}
