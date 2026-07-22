"use client";

import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { cn } from "@maharaja/ui/lib/utils";
import { ActionGroup } from "../layout/action-group";
import { toneSurface, type Tone } from "../../lib/tones";

export type PageHeaderTone = Tone;

export type PageHeaderProps = {
  /**
   * Icon shown in the toned badge to the left of the title.
   * Omit when the page is purely text — the header still aligns correctly.
   */
  icon?: LucideIcon;
  /** Tone for the icon badge. Defaults to `default` (neutral). */
  iconTone?: PageHeaderTone;
  /** Page title — rendered as `<h1>`. */
  title: React.ReactNode;
  /** Optional one-line description below the title. */
  description?: React.ReactNode;
  /** Optional inline badges shown beside the title. */
  badges?: React.ReactNode;
  /** Optional CTA cluster shown to the right (or below on mobile). */
  actions?: React.ReactNode;
  className?: string;
};

/**
 * Unified page header for every Factory page.
 *
 * Responsive behaviour:
 * - Stacks vertically below `sm` (CTAs become full-width).
 * - Side-by-side at `sm+` with right-aligned CTA cluster.
 *
 * Always place this as the first child of a `PageContainer`.
 */
export function PageHeader({
  icon: Icon,
  iconTone = "default",
  title,
  description,
  badges,
  actions,
  className,
}: PageHeaderProps) {
  return (
    <section data-slot="page-header" className={cn("flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between", className)}>
      <div className="flex items-start gap-2.5">
        {Icon ? (
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", toneSurface[iconTone])}>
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
      {actions ? <ActionGroup>{actions}</ActionGroup> : null}
    </section>
  );
}

/**
 * @deprecated Use `ActionGroup` from `@/components/layout` instead. Kept as a
 * re-export so old imports don't break in mid-refactor; will be removed.
 */
export { ActionGroup as PageHeaderActions } from "../layout/action-group";
