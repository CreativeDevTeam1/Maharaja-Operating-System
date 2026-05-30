"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";

export type PageHeaderIconTone = "default" | "primary" | "info" | "success" | "warning" | "danger";

const iconToneClass: Record<PageHeaderIconTone, string> = {
  default: "bg-muted text-foreground ring-border",
  primary: "bg-primary/10 text-primary ring-primary/20",
  info: "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400",
  success: "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400",
  warning: "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400",
  danger: "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400",
};

/**
 * Unified page header used across every Factory page.
 *
 * Responsive behavior matches the Dashboard reference:
 * - Stacks vertically below 640px (sm) and CTAs become full-width.
 * - Side-by-side at sm+ with right-aligned CTA cluster.
 */
export function PageHeader({
  icon: Icon,
  iconTone = "default",
  title,
  description,
  badges,
  actions,
  className,
}: {
  icon?: LucideIcon;
  iconTone?: PageHeaderIconTone;
  title: React.ReactNode;
  description?: React.ReactNode;
  badges?: React.ReactNode;
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <section className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="flex items-start gap-2.5">
        {Icon ? (
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", iconToneClass[iconTone])}>
            <Icon className="size-5" />
          </div>
        ) : null}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h1>
            {badges}
          </div>
          {description ? <p className="mt-0.5 text-xs text-muted-foreground">{description}</p> : null}
        </div>
      </div>
      {actions ? <PageHeaderActions>{actions}</PageHeaderActions> : null}
    </section>
  );
}

/**
 * CTA cluster for the page header.
 *
 * On mobile (<sm) the buttons stretch full-width (CSS `[&>*]:w-full`).
 * On sm+ they sit inline at natural width.
 */
export function PageHeaderActions({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:justify-end sm:[&>*]:w-auto",
        className,
      )}
    >
      {children}
    </div>
  );
}
