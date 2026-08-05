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
  2: "@lg/form-grid:grid-cols-2",
  3: "@md/form-grid:grid-cols-2 @xl/form-grid:grid-cols-3",
  4: "@md/form-grid:grid-cols-2 @xl/form-grid:grid-cols-4",
};

/**
 * Standard responsive form-field grid. Use inside a `SectionCard`'s content
 * to lay out `FieldBlock`s without re-deriving the responsive column logic.
 *
 * Columns respond to the grid's own rendered width via a container query, not
 * the browser viewport — a viewport-based breakpoint (e.g. `lg:`) stays single
 * column whenever the window itself is narrower than that breakpoint, even
 * when the dialog/card the grid sits in is plenty wide, which is exactly what
 * made dialogs like Create Production Batch collapse to one cramped column
 * with oversized gaps between fields.
 */
export function FormGrid({ children, columns = 3, className }: FormGridProps) {
  // The container-query context has to live on a wrapper, not the grid itself —
  // an element can't match a container query against the containment it declares
  // on itself, so the grid and the `@container` had to be split across two nodes.
  return (
    <div className="@container/form-grid">
      <div className={cn("grid items-start gap-x-4 gap-y-4 *:min-w-0", xlCols[columns], className)}>{children}</div>
    </div>
  );
}
