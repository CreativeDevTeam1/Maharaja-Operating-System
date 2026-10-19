"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldOff } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import {
  AppNavbar,
  Button,
  CardSkeleton,
  EmptyState,
  ErrorState,
} from "@maharaja/ui";
import { touch } from "@/lib/touch";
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
    return (
      <EmptyState
        icon={ShieldOff}
        title={t("admin.forbidden.title")}
        description={t("admin.forbidden.desc")}
      />
    );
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
  if (!query.data)
    return <CardSkeleton lines={3} loadingLabel={t("admin.loading")} />;
  if (query.data.length === 0) return <EmptyState title={emptyTitle} />;
  return <>{children(query.data)}</>;
}

const SCENARIOS = [
  { key: "ready", cookie: "", label: "state.ready" },
  { key: "loading", cookie: "loading", label: "state.loading" },
  { key: "empty", cookie: "empty", label: "state.empty" },
  { key: "error", cookie: "error", label: "state.error" },
  { key: "denied", cookie: "forbidden", label: "state.denied" },
] as const;

/** Lets a reviewer flip the mock branch server between states. Hidden once a real branch server URL is set. */
function ScenarioSwitch({ onChange }: { onChange: () => void }) {
  const { t } = usePosTranslation();
  const [active, setActive] = React.useState<string>("ready");

  React.useEffect(() => {
    // start every visit from the normal state so the buttons match what the page shows
    document.cookie = "pos-mock-scenario=; path=/; max-age=0";
  }, []);

  if (process.env.NEXT_PUBLIC_BRANCH_API_URL) return null;

  function pick(s: (typeof SCENARIOS)[number]) {
    // cookieStore is the non-mutating way to write a cookie; the mock route reads it on the next request
    void (s.cookie ? cookieStore.set("pos-mock-scenario", s.cookie) : cookieStore.delete("pos-mock-scenario")).then(onChange);
    setActive(s.key);
  }

  return (
    <div
      role="group"
      aria-label={t("state.label")}
      className="mt-3 flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-1.5"
    >
      <span className="px-2 text-xs font-medium text-muted-foreground">
        {t("state.label")}
      </span>
      {SCENARIOS.map((s) => (
        <Button
          key={s.key}
          size="sm"
          variant={active === s.key ? "default" : "ghost"}
          aria-pressed={active === s.key}
          onClick={() => pick(s)}
        >
          {t(s.label)}
        </Button>
      ))}
    </div>
  );
}

/** Shared frame for the branch-server admin pages: title, way back, state switch, next step. */
export function AdminPage({
  title,
  subtitle,
  query,
  next,
  children,
}: {
  title: string;
  subtitle: string;
  query: { reload: () => void };
  next: { href: string; label: string };
  children: React.ReactNode;
}) {
  const { t } = usePosTranslation();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <AppNavbar appName={title} />
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6">
        <Link
          href="/preview/platform"
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" />{" "}
          {t("common.backToPlatform")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{title}</h1>
          <p className="text-sm text-muted-foreground">{subtitle}</p>
        </div>
        <ScenarioSwitch onChange={query.reload} />
        <div className="mt-4">{children}</div>
        <div className="mt-6 flex justify-end">
          <Button asChild className={touch.comfortable}>
            <Link href={next.href}>
              {t("common.nextStep", { step: next.label })}{" "}
              <ChevronRight className="rtl:rotate-180" />
            </Link>
          </Button>
        </div>
      </div>
    </main>
  );
}
