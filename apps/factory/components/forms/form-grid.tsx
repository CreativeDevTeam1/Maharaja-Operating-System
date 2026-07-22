import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type FormGridProps = {
  children: React.ReactNode;
  /**
   * Column count at the largest breakpoint. The grid always starts as a
   * single column on mobile and expands to 2 columns at `md`, then to
   * `columns` at `xl` (or `lg` when `columns` is 2).
   */
  columns?: 2 | 3 | 4;
  className?: string;
};

const xlCols: Record<2 | 3 | 4, string> = {
  2: "lg:grid-cols-2",
  3: "md:grid-cols-2 xl:grid-cols-3",
  4: "md:grid-cols-2 xl:grid-cols-4",
};

/**
 * Standard responsive form-field grid. Use inside a `SectionCard`'s content
 * to lay out `FieldBlock`s without re-deriving the responsive column logic.
 */
export function FormGrid({ children, columns = 3, className }: FormGridProps) {
  return <div className={cn("grid items-start gap-x-4 gap-y-4 *:min-w-0", xlCols[columns], className)}>{children}</div>;
}
