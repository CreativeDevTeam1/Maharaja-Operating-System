"use client";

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
 * Factory compatibility wrapper around the Design System table viewport.
 *
 * The shared `<Table>` owns fixed height, keyboard scrolling, and overflow.
 * This wrapper only supplies card-divider composition; pair with
 * `TableActionHead` and `TableActionCell` for fixed-slot row actions.
 */
export function DataTableScroll({ children, className, divider }: DataTableScrollProps) {
  return (
    <div data-slot="data-table-frame" className={cn("min-w-0 max-w-full", divider && "border-t border-border", className)}>
      {children}
    </div>
  );
}
