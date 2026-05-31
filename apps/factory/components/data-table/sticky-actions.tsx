import * as React from "react";
import { TableCell, TableHead } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

const stickyShadow = "shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]";
const baseSticky = "sticky end-0 bg-card pe-4";

export type StickyActionsHeadProps = React.ComponentPropsWithoutRef<typeof TableHead> & {
  /** Minimum width hint to prevent the column from collapsing. */
  minWidth?: string;
};

/**
 * Header cell for the sticky right-edge action column.
 *
 * Renders with the same `bg-card` and shadow used in every Factory data table,
 * along with RTL-aware shadow flipping. Pass children for the column label.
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

const alignClass = {
  start: "justify-start",
  end: "justify-end",
  center: "justify-center",
};

/**
 * Body cell for the sticky right-edge action column. Wraps children in a
 * `flex` container so individual buttons stay aligned regardless of how many
 * actions are conditionally rendered.
 */
export function StickyActionsCell({ className, children, contentAlign = "start", ...props }: StickyActionsCellProps) {
  return (
    <TableCell {...props} className={cn(baseSticky, "z-10", stickyShadow, className)}>
      <div className={cn("flex min-w-max items-center gap-1.5", alignClass[contentAlign])}>{children}</div>
    </TableCell>
  );
}
