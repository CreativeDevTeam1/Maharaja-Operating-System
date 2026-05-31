import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type ActionGroupProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Horizontal alignment on `sm+` screens. On mobile the group always stacks
   * vertically with full-width buttons.
   */
  align?: "start" | "end" | "between";
};

const alignClass = {
  start: "sm:justify-start",
  end: "sm:justify-end",
  between: "sm:justify-between",
};

/**
 * Standard CTA cluster that ships on every Factory page.
 *
 * On mobile (<sm) children stack vertically and each child stretches full
 * width via `[&>*]:w-full`. On `sm+` children sit inline at natural width
 * with the alignment specified by `align` (defaults to right-aligned, which
 * matches the page-header CTA cluster).
 *
 * Use this for header CTAs, validation-panel footer buttons, outcome-list
 * follow-up buttons, and any other group of actions that needs the same
 * responsive behaviour.
 */
export function ActionGroup({ children, className, align = "end" }: ActionGroupProps) {
  return (
    <div
      className={cn(
        "flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto",
        alignClass[align],
        className,
      )}
    >
      {children}
    </div>
  );
}
