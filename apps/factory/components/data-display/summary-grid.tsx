import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type SummaryGridProps = {
  children: React.ReactNode;
  /** Column count at `lg+`. Mobile single-column, sm two-column. */
  columns?: 2 | 3 | 4 | 5 | 6;
  className?: string;
};

const colsClass: Record<2 | 3 | 4 | 5 | 6, string> = {
  2: "lg:grid-cols-2",
  3: "lg:grid-cols-3",
  4: "lg:grid-cols-4",
  5: "lg:grid-cols-5",
  6: "lg:grid-cols-6",
};

/**
 * Standard grid used to lay out `SummaryItem`s in a "Top Summary" card.
 *
 * Default 4 columns at `lg+`. Adjust via `columns` when the page needs more
 * (e.g. result pages summarising 5–6 fields).
 */
export function SummaryGrid({ children, columns = 4, className }: SummaryGridProps) {
  return <div className={cn("grid gap-3 sm:grid-cols-2", colsClass[columns], className)}>{children}</div>;
}
