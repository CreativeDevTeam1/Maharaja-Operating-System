"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, ShieldOff } from "lucide-react";
import { ApiError } from "@maharaja/api/errors";
import { useSession, type PermissionCheck } from "@maharaja/auth";
import { Button, CardSkeleton, EmptyState, ErrorState, notify } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { forcedError } from "@/lib/branch-api";
import { RouteGuard } from "@/lib/guards";
import { touch } from "@/lib/touch";
import { usePosTranslation } from "@/lib/use-pos-translation";

export type QueryState<T> = { data?: T; error?: unknown; reload: () => void; setData: (data: T) => void };

/** The state the reviewer picked in the switch, kept in a cookie so it sticks across screens. */
const scenario = () => (typeof document === "undefined" ? undefined : /pos-mock-scenario=(\w+)/.exec(document.cookie)?.[1]);

/** Runs `fetcher`, then bends the answer to the state picked in the switch. Works against any server. */
async function withScenario<T>(fetcher: () => Promise<T>): Promise<T> {
  const state = scenario();
  if (state === "loading") await new Promise((r) => setTimeout(r, 6000));
  if (state === "forbidden") throw forcedError(403);
  if (state === "error") throw forcedError(500);
  const data = await fetcher();
  return state === "empty" ? ((Array.isArray(data) ? [] : null) as T) : data;
}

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
      withScenario(fetcher).then(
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

const SCENARIOS = [
  { key: "ready", cookie: "", label: "state.ready" },
  { key: "loading", cookie: "loading", label: "state.loading" },
  { key: "empty", cookie: "empty", label: "state.empty" },
  { key: "error", cookie: "error", label: "state.error" },
  { key: "denied", cookie: "forbidden", label: "state.denied" },
] as const;

/** Lets a reviewer force a screen into loading / empty / error / no-permission without touching the server. */
function ScenarioSwitch({ onChange }: { onChange: () => void }) {
  const { t } = usePosTranslation();
  // the chosen state sticks across screens, so the buttons read it back from the cookie
  const [active, setActive] = React.useState<string>(
    () => SCENARIOS.find((s) => s.cookie && document.cookie.includes(`pos-mock-scenario=${s.cookie}`))?.key ?? "ready",
  );

  function pick(s: (typeof SCENARIOS)[number]) {
    void (s.cookie ? cookieStore.set("pos-mock-scenario", s.cookie) : cookieStore.delete("pos-mock-scenario")).then(onChange);
    setActive(s.key);
  }

  return (
    <div
      role="group"
      aria-label={t("state.label")}
      className="flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-1.5"
    >
      <span className="px-2 text-xs font-medium text-muted-foreground">{t("state.label")}</span>
      {SCENARIOS.map((s) => (
        <Button key={s.key} size="sm" variant={active === s.key ? "default" : "ghost"} aria-pressed={active === s.key} onClick={() => pick(s)}>
          {t(s.label)}
        </Button>
      ))}
    </div>
  );
}

/** Shared frame for the branch-server screens: guard, title, way back, state switch, next step. */
export function AdminPage({
  title,
  subtitle,
  query,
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
  query: { reload: () => void };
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
  const { status, can } = useSession();
  // the review switch sits beside the title, and only for people who can open the screen
  const showSwitch = status === "authenticated" && can(permission);
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PosNavbar appName={appName ?? title} />
      <div className={`mx-auto px-4 py-10 sm:px-6 ${width}`}>
        <Link
          href={back?.href ?? "/preview/platform"}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {back?.label ?? t("common.backToPlatform")}
        </Link>
        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">{title}</h1>
            <p className="text-sm text-muted-foreground">{subtitle}</p>
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {showSwitch ? <ScenarioSwitch onChange={query.reload} /> : null}
            {actions}
          </div>
        </div>
        <RouteGuard check={permission}>
          <div className="mt-4">{children}</div>
          {next ? (
            <div className="mt-6 flex justify-end">
              <Button asChild className={touch.comfortable}>
                <Link href={next.href}>
                  {t("common.nextStep", { step: next.label })} <ChevronRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          ) : null}
        </RouteGuard>
      </div>
    </main>
  );
}
