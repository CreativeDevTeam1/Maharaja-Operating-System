"use client";

import * as React from "react";
import type { AuthRole, PermissionCheck } from "../domain/types";
import { useSession } from "../session/auth-session-provider";

// ponytail: role home routes are duplicated from features/auth/ui/login-page.tsx;
// promote to a shared lookup if a third consumer needs it.
function homeRouteForRole(role?: AuthRole): string {
  if (role === "kitchen_manager") return "/dashboard/kitchen";
  if (role === "inventory_manager") return "/dashboard/inventory";
  return "/dashboard";
}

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
  const { status, can, user } = useSession();
  const authorized = status === "authenticated" && can(check);
  const denied = status === "authenticated" && !authorized;

  React.useEffect(() => {
    if (status === "anonymous") {
      const currentPath = `${window.location.pathname}${window.location.search}`;
      const separator = loginPath.includes("?") ? "&" : "?";
      window.location.replace(`${loginPath}${separator}next=${encodeURIComponent(currentPath)}`);
    } else if (denied) {
      window.location.replace(homeRouteForRole(user?.role));
    }
  }, [denied, loginPath, status, user?.role]);

  if (status === "loading") return fallback;
  if (status === "anonymous") return fallback;
  if (denied) {
    // Rendered only for the instant before the redirect above fires; role="alert"
    // ensures screen readers announce the denial rather than the page going silently blank.
    return (
      <div role="alert" className="sr-only">
        You do not have permission to view this page. Redirecting…
      </div>
    );
  }

  return <>{children}</>;
}
