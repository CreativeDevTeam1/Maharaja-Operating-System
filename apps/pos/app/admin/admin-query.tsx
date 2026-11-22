"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldOff } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import type { PermissionCheck } from "@maharaja/auth";
import { Button, CardSkeleton, EmptyState, ErrorState, notify } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { RouteGuard } from "@/lib/guards";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";

export type QueryState<T> = { data?: T; error?: unknown; reload: () => void; setData: (data: T) => void };

/**
 * Loads `fetcher` on mount, then every `refreshMs` if given (quietly: the last answer stays on screen
 * meanwhile); `reload` refetches, `setData` swaps in a locally updated copy.
 */
export function useBranchQuery<T>(fetcher: () => Promise<T>, refreshMs?: number): QueryState<T> {
  const [state, setState] = React.useState<{ data?: T; error?: unknown }>({});
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let live = true;
    const load = () =>
      fetcher().then(
        (data) => live && setState({ data }),
        (error) => live && setState({ error }),
      );
    void load();
    const timer = refreshMs ? window.setInterval(load, refreshMs) : undefined;
    return () => {
      live = false;
      window.clearInterval(timer);
    };
    // fetcher is a stable module-level function and refreshMs a constant per screen
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return {
    ...state,
    reload: () => {
      setState({});
      setAttempt((n) => n + 1);
    },
    setData: (data) => setState({ data }),
  };
}

/** Runs a write call; on failure shows the server's (already translated) message and returns false. */
export async function attempt<T>(call: () => Promise<T>): Promise<{ ok: true; value: T } | { ok: false; error: unknown }> {
  try {
    return { ok: true, value: await call() };
  } catch (error) {
    notify.error(error instanceof Error ? error.message : String(error));
    return { ok: false, error };
  }
}

/** Renders loading / no-permission / error / empty, or `children` once there is data. */
export function QueryView<T>({
  query,
  emptyTitle,
  emptyDesc,
  emptyIcon,
  emptyAction,
  isEmpty = (data) => Array.isArray(data) && data.length === 0,
  children,
}: {
  query: QueryState<T>;
  emptyTitle: string;
  emptyDesc?: string;
  emptyIcon?: React.ElementType;
  emptyAction?: React.ReactNode;
  isEmpty?: (data: T) => boolean;
  children: (data: T) => React.ReactNode;
}) {
  const { t } = usePosTranslation();

  if (query.error instanceof ApiError && query.error.status === 403) {
    return <EmptyState icon={ShieldOff} title={t("admin.forbidden.title")} description={t("admin.forbidden.desc")} />;
  }
  if (query.error) {
    return (
      <ErrorState
        title={t("admin.error.title")}
        error={query.error as Error}
        onRetry={query.reload}
        retryLabel={t("admin.error.retry")}
      />
    );
  }
  if (query.data === undefined) return <CardSkeleton lines={3} loadingLabel={t("admin.loading")} />;
  if (isEmpty(query.data)) {
    return <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDesc} action={emptyAction} />;
  }
  return <>{children(query.data)}</>;
}

/** Shared frame for the branch-server screens: guard, title, way back, next step. */
export function AdminPage({
  title,
  subtitle,
  permission,
  back,
  next,
  actions,
  width = "max-w-3xl",
  appName,
  children,
}: {
  title: string;
  subtitle: string;
  /** Who may open the screen; everyone else gets the no-permission state. Omit for "anyone signed in". */
  permission?: PermissionCheck;
  back?: { href: string; label: string };
  next?: { href: string; label: string };
  actions?: React.ReactNode;
  width?: string;
  appName?: string;
  children: React.ReactNode;
}) {
  const { t } = usePosTranslation();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PosNavbar appName={appName ?? title} />
      <div className={`mx-auto px-3 py-6 sm:px-5 sm:py-8 md:px-6 lg:py-10 ${width}`}>
        <Link
          href={back?.href ?? "/preview/platform"}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> {back?.label ?? t("common.backToPlatform")}
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="!text-base sm:!text-lg lg:!text-xl !leading-normal font-semibold">{title}</h1>
            <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p>
          </div>
          {actions}
        </div>
        <RouteGuard check={permission}>
          <div className="mt-4">{children}</div>
          {next ? (
            <div className="mt-6 flex justify-end">
              <Button asChild className={touch.comfortable}>
                <Link href={next.href}>
                  {t("common.nextStep", { step: next.label })} <ChevronRight />
                </Link>
              </Button>
            </div>
          ) : null}
        </RouteGuard>
      </div>
    </main>
  );
}
