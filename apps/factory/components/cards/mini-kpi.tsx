import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { toneSoft, toneText, type Tone } from "../../lib/tones";

export type MiniKpiTone = Tone;

export type MiniKpiProps = {
  /** Short title — rendered in muted-foreground above the value. */
  label: React.ReactNode;
  /** Primary value — rendered as a large monospace tabular number. */
  value: React.ReactNode;
  /** Optional supporting text below the value. */
  sub?: React.ReactNode;
  /** Optional icon shown in a small toned square beside the label. */
  icon?: LucideIcon;
  /** Tone applied to the value (and the icon square if `icon` is passed). */
  tone?: MiniKpiTone;
};

/**
 * Compact KPI card used at the top of queue and result pages.
 *
 * Smaller and denser than `KpiCard` from `@maharaja/ui`. Use `MiniKpiGrid`
 * to lay out 2/4 of them across the page width.
 */
export function MiniKpi({ label, value, sub, icon: Icon, tone = "default" }: MiniKpiProps) {
  return (
    <Card>
      <CardContent className="p-3">
        {Icon ? (
          <div className="flex items-center gap-2">
            <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md", toneSoft[tone])}>
              <Icon className="size-3.5" />
            </span>
            <p className="text-xs text-muted-foreground">{label}</p>
          </div>
        ) : (
          <p className="text-xs text-muted-foreground">{label}</p>
        )}
        <p className={cn("mt-2 font-mono text-xl font-semibold tabular-nums", tone !== "default" && toneText[tone])}>{value}</p>
        {sub ? <p className="mt-1 text-[11px] text-muted-foreground">{sub}</p> : null}
      </CardContent>
    </Card>
  );
}

export type MiniKpiGridProps = {
  children: React.ReactNode;
  /** Column count at `lg` and up. Mobile is always single-column, sm is 2. */
  columns?: 2 | 3 | 4 | 5;
  className?: string;
};

const colsClass: Record<2 | 3 | 4 | 5, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
};

export function MiniKpiGrid({ children, columns = 4, className }: MiniKpiGridProps) {
  return <div className={cn("grid gap-3 sm:grid-cols-2", colsClass[columns], className)}>{children}</div>;
}
