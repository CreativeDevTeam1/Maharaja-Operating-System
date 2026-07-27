import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type FilterBarProps = {
  /**
   * Left-aligned primary filter(s). Usually one or two `FilterField`s
   * (e.g. "Location" or a view selector).
   */
  primary?: React.ReactNode;
  /**
   * Right-aligned secondary filters (typed enums, status, priority).
   * On mobile this wraps below the primary.
   */
  secondary?: React.ReactNode;
  /**
   * Trailing slot for compact trailing filter controls (e.g. a
   * `FilterMultiSelect` of refinements). Renders flush-end on `sm+`.
   *
   * Switches are never filters — use Select, SearchInput, or the shared
   * `FilterMultiSelect` instead.
   */
  toggles?: React.ReactNode;
  /**
   * Render a divider above the filter bar. Use when the bar is the first
   * child of a `CardContent` so it visually separates from the header.
   */
  divider?: boolean;
  className?: string;
};

/**
 * Reusable filter bar layout used by every Inventory Manager queue.
 *
 * Splits filters into three slots so pages can reorganise without
 * re-deriving the responsive layout:
 *
 *   [ primary  ]                          [ secondary  ] [ toggles ]
 *   ↑ left, wraps full-width on mobile    ↑ right cluster, wraps before toggles
 */
export function FilterBar({ primary, secondary, toggles, divider, className }: FilterBarProps) {
  return (
    <div className={cn(divider && "border-t border-border", "p-3 sm:p-4", className)}>
      <div className="flex flex-wrap items-end justify-between gap-3">
        {primary ? <div className="flex flex-wrap items-end gap-3">{primary}</div> : null}
        <div className="flex w-full flex-wrap items-end gap-3 sm:w-auto lg:ms-auto">
          {secondary}
          {toggles ? <div className="flex flex-wrap items-center gap-3 sm:ms-2">{toggles}</div> : null}
        </div>
      </div>
    </div>
  );
}
