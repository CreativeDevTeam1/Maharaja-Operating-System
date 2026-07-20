import * as React from "react";
import { TableCell, TableHead } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

const stickyShadow =
  "shadow-[-8px_0_12px_-12px_var(--sticky-edge-shadow)] rtl:shadow-[8px_0_12px_-12px_var(--sticky-edge-shadow)]";
const baseSticky = "sticky end-0 bg-card pe-4";

export type StickyActionsHeadProps = React.ComponentPropsWithoutRef<typeof TableHead> & {
  /** Minimum width hint to prevent the column from collapsing. */
  minWidth?: string;
};

/**
 * Header cell for the sticky action column.
 *
 * Renders with the same `bg-card` treatment used in every Factory data table,
 * and keeps the column pinned to the inline-end edge (right in LTR, left in RTL).
 */
export function StickyActionsHead({ className, children, minWidth, style, ...props }: StickyActionsHeadProps) {
  return (
    <TableHead
      {...props}
      className={cn(baseSticky, "z-20", stickyShadow, className)}
      style={{ ...style, minWidth }}
    >
      {children}
    </TableHead>
  );
}

export type StickyActionsCellProps = Omit<React.ComponentPropsWithoutRef<typeof TableCell>, "align"> & {
  /** Alignment of the action cluster inside the cell. */
  contentAlign?: "start" | "end" | "center";
};

// The action cluster is rendered inside a `dir="ltr"` container so button
// order stays stable, so logical justify-* would not flip with the locale —
// flip explicitly via the rtl: variant instead.
const alignClass = {
  start: "justify-start rtl:justify-end",
  end: "justify-end rtl:justify-start",
  center: "justify-center",
};

/**
 * Body cell for the sticky action column. Wraps children in a
 * `flex` container so individual buttons stay aligned regardless of how many
 * actions are conditionally rendered.
 */
export function StickyActionsCell({ className, children, contentAlign = "start", ...props }: StickyActionsCellProps) {
  return (
    <TableCell {...props} className={cn(baseSticky, "z-10", stickyShadow, className)}>
      <div dir="ltr" className={cn("flex w-full items-center gap-1.5", alignClass[contentAlign])}>
        {children}
      </div>
    </TableCell>
  );
}
