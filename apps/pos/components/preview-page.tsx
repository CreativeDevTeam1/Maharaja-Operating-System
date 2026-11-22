"use client";

import * as React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";
import { touch } from "@/lib/touch";

/* Page shell: navbar, back link, title, content and the next step. */

type PreviewPageProps = {
  /** Navbar title key; defaults to the Users, Roles & Audit epic. */
  appNameKey?: string;
  title: string;
  subtitle?: string;
  back?: { href: string; label: string };
  /** Next screen in the demo flow; shown under the content. */
  next?: { href: string; label: string };
  actions?: React.ReactNode;
  children: React.ReactNode;
  width?: string;
};

export function PreviewPage({
  appNameKey = "nav.admin",
  title,
  subtitle,
  back,
  next,
  actions,
  children,
  width = "max-w-6xl",
}: PreviewPageProps) {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t(appNameKey)} />
      <div className={`mx-auto px-3 py-6 sm:px-5 sm:py-8 md:px-6 lg:py-10 ${width}`}>
        <Link
          href={back?.href ?? "/preview/platform"}
          className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground"
        >
          <ChevronLeft className="size-4" /> {back?.label ?? t("common.backToAdmin")}
        </Link>

        <div className="mt-4 flex flex-wrap items-start justify-between gap-3">
          <div>
            <h1 className="!text-base sm:!text-lg lg:!text-xl !leading-normal font-semibold">{title}</h1>
            {subtitle ? <p className="text-xs text-muted-foreground sm:text-sm">{subtitle}</p> : null}
          </div>
          {actions}
        </div>

        <div className="mt-4">
          {children}
          {next ? (
            <div className="mt-6 flex justify-end">
              <Button asChild className={touch.comfortable}>
                <Link href={next.href}>
                  {t("common.nextStep", { step: next.label })} <ChevronRight />
                </Link>
              </Button>
            </div>
          ) : null}
        </div>
      </div>
    </main>
  );
}
