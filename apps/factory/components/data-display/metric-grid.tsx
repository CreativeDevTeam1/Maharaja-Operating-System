import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type MetricGridProps = {
  children: React.ReactNode;
  /** Column count at `lg+`. Mobile single-column, sm two-column. */
  columns?: 2 | 3 | 4;
  className?: string;
};

const colsClass: Record<2 | 3 | 4, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
};

/**
 * Standard grid used to lay out `Metric`s in result/status cards.
 *
 * Default 3 columns at `lg+`. `Metric` is denser than `SummaryItem` (it
 * carries an icon), so pages typically choose 3 here even when the
 * "Top Summary" card above uses 4.
 */
export function MetricGrid({ children, columns = 3, className }: MetricGridProps) {
  return <div className={cn("grid gap-3 sm:grid-cols-2", colsClass[columns], className)}>{children}</div>;
}
