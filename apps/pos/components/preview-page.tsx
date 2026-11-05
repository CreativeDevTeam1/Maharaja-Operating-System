"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight, Lock } from "lucide-react";
import { Button, EmptyState, ErrorState, PageLoading } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* ------------------------------------------------------------------ */
/* Page shell: navbar, back link, title and the preview-state switch.  */
/* The switch lets the client see loading / empty / error / denied     */
/* without a backend. It is a review aid, not product UI.              */
/* ------------------------------------------------------------------ */

export type PreviewState = "ready" | "loading" | "empty" | "error" | "denied" | "extra";

const STATES: PreviewState[] = ["ready", "loading", "empty", "error", "denied"];

type PreviewPageProps = {
  /** Navbar title key; defaults to the Users, Roles & Audit epic. */
  appNameKey?: string;
  title: string;
  subtitle?: string;
  back?: { href: string; label: string };
  /** Next screen in the demo flow; shown under the content when the page is in its normal state. */
  next?: { href: string; label: string };
  actions?: React.ReactNode;
  emptyTitle: string;
  emptyDesc: string;
  emptyIcon?: React.ElementType;
  emptyAction?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
  /** One more state for this screen only, shown after the others (e.g. a ticket that failed to print). */
  extraState?: { label: string; content: React.ReactNode };
};

export function PreviewPage({
  appNameKey = "nav.admin",
  title,
  subtitle,
  back,
  next,
  actions,
  emptyTitle,
  emptyDesc,
  emptyIcon,
  emptyAction,
  children,
  width = "max-w-6xl",
  extraState,
}: PreviewPageProps) {
  const { t } = usePosTranslation();
  const [state, setState] = React.useState<PreviewState>("ready");

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t(appNameKey)} />
      <div className={`mx-auto px-4 py-10 sm:px-6 ${width}`}>
        <Link
          href={back?.href ?? "/preview/platform"}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4 rtl:rotate-180" /> {back?.label ?? t("common.backToAdmin")}
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="!text-lg !leading-normal font-semibold">{title}</h1>
            {subtitle ? <p className="text-sm text-muted-foreground">{subtitle}</p> : null}
          </div>
          <div className="flex flex-wrap items-center justify-end gap-2">
            {/* review aid beside the title, so it doesn't push the screen down */}
            <div
              role="group"
              aria-label={t("state.label")}
              className="flex flex-wrap items-center gap-1.5 rounded-lg border border-dashed border-border bg-muted/30 p-1.5"
            >
              <span className="px-2 text-xs font-medium text-muted-foreground">{t("state.label")}</span>
              {STATES.map((s) => (
                <Button
                  key={s}
                  size="sm"
                  variant={state === s ? "default" : "ghost"}
                  aria-pressed={state === s}
                  onClick={() => setState(s)}
                >
                  {t(`state.${s}`)}
                </Button>
              ))}
              {extraState ? (
                <Button size="sm" variant={state === "extra" ? "default" : "ghost"} aria-pressed={state === "extra"} onClick={() => setState("extra")}>
                  {extraState.label}
                </Button>
              ) : null}
            </div>
            {state === "ready" ? actions : null}
          </div>
        </div>

        <div className="mt-4">
          {state === "ready" && children}
          {state === "ready" && next ? (
            <div className="mt-6 flex justify-end">
              <Button asChild className={touch.comfortable}>
                <Link href={next.href}>
                  {t("common.nextStep", { step: next.label })} <ChevronRight className="rtl:rotate-180" />
                </Link>
              </Button>
            </div>
          ) : null}
          {state === "loading" && <PageLoading fullscreen={false} label={t("state.loadingLabel")} />}
          {state === "empty" && (
            <EmptyState icon={emptyIcon} title={emptyTitle} description={emptyDesc} action={emptyAction} />
          )}
          {state === "error" && (
            <ErrorState
              title={t("state.errorTitle")}
              description={t("state.errorDesc")}
              retryLabel={t("common.retry")}
              onRetry={() => setState("ready")}
            />
          )}
          {state === "extra" && extraState?.content}
          {state === "denied" && (
            <EmptyState icon={Lock} title={t("state.deniedTitle")} description={t("state.deniedDesc")} />
          )}
        </div>
      </div>
    </main>
  );
}
