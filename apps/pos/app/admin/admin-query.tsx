"use client";

import * as React from "react";
import { ShieldOff } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import { CardSkeleton, EmptyState, ErrorState } from "@maharaja/ui";
import { usePosTranslation } from "@/lib/use-pos-translation";

type QueryState<T> = { data?: T; error?: unknown; reload: () => void };

/** Loads `fetcher` once on mount; `reload` refetches. */
export function useBranchQuery<T>(fetcher: () => Promise<T>): QueryState<T> {
  const [state, setState] = React.useState<{ data?: T; error?: unknown }>({});
  const [attempt, setAttempt] = React.useState(0);

  React.useEffect(() => {
    let live = true;
    fetcher().then(
      (data) => live && setState({ data }),
      (error) => live && setState({ error }),
    );
    return () => {
      live = false;
    };
    // fetcher is a stable module-level function
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [attempt]);

  return {
    ...state,
    reload: () => {
      setState({});
      setAttempt((n) => n + 1);
    },
  };
}

/** Renders loading / no-permission / error / empty, or `children` once there is data. */
export function QueryView<T extends unknown[]>({
  query,
  emptyTitle,
  children,
}: {
  query: QueryState<T>;
  emptyTitle: string;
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
  if (!query.data) return <CardSkeleton lines={3} loadingLabel={t("admin.loading")} />;
  if (query.data.length === 0) return <EmptyState title={emptyTitle} />;
  return <>{children(query.data)}</>;
}
