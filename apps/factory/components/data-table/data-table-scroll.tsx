import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type DataTableScrollProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Render a thin border-top before the scroll region. Useful when the parent
   * card has a filter bar above the table and you want to visually separate them.
   */
  divider?: boolean;
};

/**
 * Standard horizontal-scroll wrapper for tables that may exceed page width.
 *
 * Use this around every Factory `<Table>`; pair with `StickyActionsHead`
 * and `StickyActionsCell` for the sticky right-edge action column.
 */
export function DataTableScroll({ children, className, divider }: DataTableScrollProps) {
  return (
    <div className={cn("min-w-0 max-w-full overflow-x-auto", divider && "border-t border-border", className)}>
      {children}
    </div>
  );
}
