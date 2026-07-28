"use client";

import * as React from "react";
import type { AuthRole, PermissionCheck } from "../domain/types";
import { useSession } from "../session/auth-session-provider";

// ponytail: role home routes are duplicated from features/auth/ui/login-page.tsx;
// promote to a shared lookup if a third consumer needs it.
function homeRouteForRole(role?: AuthRole): string {
  if (role === "kitchen_manager") return "/dashboard/kitchen";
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
    }
  }, [loginPath, status]);

  if (status === "loading") return fallback;
  if (status === "anonymous") return fallback;
  if (denied) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center p-6">
        <div role="alert" className="w-full max-w-lg rounded-lg border border-border bg-card p-6 text-card-foreground shadow-sm">
          <h1 className="text-xl font-semibold">Access denied</h1>
          <p className="mt-2 text-sm text-muted-foreground">
            You do not have permission to view this page.
          </p>
          <a
            className="mt-4 inline-flex text-sm font-medium text-primary underline-offset-4 hover:underline"
            href={homeRouteForRole(user?.role)}
          >
            Return to your dashboard
          </a>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}
