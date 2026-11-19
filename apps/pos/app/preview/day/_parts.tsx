"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import { EmptyState, ErrorState, Skeleton } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";

/* ------------------------------------------------------------------ */
/* POS-E7 shared parts: what the safe, expenses, day close and slip   */
/* screens share. Their data comes from lib/day-api.ts.               */
/* ------------------------------------------------------------------ */

export { cents, parseAmount, useMoney } from "../payment/_parts";

export const EXPENSE_CATEGORIES = ["supplies", "maintenance", "utilities", "transport", "other"] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

/** Loading, error and no-permission look the same on every E7 screen; empty is the screen's own. */
export function StateView({ state, errorTitle, loading, onRetry }: { state: "loading" | "error" | "denied"; errorTitle: string; loading?: React.ReactNode; onRetry?: () => void }) {
  const { t } = usePosTranslation();
  if (state === "loading")
    return (
      <div className="space-y-3" aria-busy="true" aria-label={t("state.loadingLabel")}>
        {loading ?? (
          <>
            <Skeleton className="h-24 w-full rounded-xl" />
            <Skeleton className="h-64 w-full rounded-xl" />
          </>
        )}
      </div>
    );
  if (state === "error") return <ErrorState className="rounded-xl border bg-card p-10" title={errorTitle} description={t("state.errorDesc")} retryLabel={t("common.retry")} onRetry={onRetry} />;
  return <EmptyState className="rounded-xl border bg-card p-10" icon={Lock} title={t("state.deniedTitle")} description={t("day.deniedDesc")} />;
}
