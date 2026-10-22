"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import { EmptyState, PageLoading } from "@maharaja/ui";
import { useSession, type PermissionCheck } from "@maharaja/auth";
import { usePosCan } from "./auth";
import { usePosTranslation } from "./use-pos-translation";

/** Hides its children when the signed-in user lacks the permission. */
export function Can({ check, children }: { check: PermissionCheck; children: React.ReactNode }) {
  return usePosCan(check) ? <>{children}</> : null;
}

/** Route guard: sends anonymous users to /login, shows the no-permission state to everyone else who lacks access. */
export function RouteGuard({ check, children }: { check?: PermissionCheck; children: React.ReactNode }) {
  const { t } = usePosTranslation();
  const { status, can } = useSession();

  React.useEffect(() => {
    if (status === "anonymous") {
      window.location.replace(`/login?next=${encodeURIComponent(`${window.location.pathname}${window.location.search}`)}`);
    }
  }, [status]);

  if (status !== "authenticated") return <PageLoading fullscreen={false} label={t("state.loadingLabel")} />;
  if (!can(check)) return <EmptyState icon={Lock} title={t("state.deniedTitle")} description={t("state.deniedDesc")} />;
  return <>{children}</>;
}
