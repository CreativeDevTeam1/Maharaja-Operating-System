import * as React from "react";
import { Label } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

const widthClass = {
  xs: "sm:w-36",
  sm: "sm:w-40",
  md: "sm:w-44",
  lg: "sm:w-52",
  xl: "sm:w-56",
  auto: "",
};

export type FilterFieldWidth = keyof typeof widthClass;

export type FilterFieldProps = {
  /** Field label rendered above the control. */
  label: React.ReactNode;
  /** Control (Select, Input, DatePicker, etc.). */
  children: React.ReactNode;
  /**
   * Predefined `sm+` widths so filter bars stay visually aligned across pages.
   * Mobile is always full-width.
   */
  width?: FilterFieldWidth;
  className?: string;
};

/**
 * Single filter cell: label + control with a constrained `sm+` width.
 *
 * Use a row of these inside `FilterBar`. Always supply the same `width`
 * for filters that share a row to keep the rhythm crisp.
 */
export function FilterField({ label, children, width = "md", className }: FilterFieldProps) {
  return (
    <div className={cn("w-full space-y-1.5", widthClass[width], className)}>
      <Label className="text-xs">{label}</Label>
      {children}
    </div>
  );
}
