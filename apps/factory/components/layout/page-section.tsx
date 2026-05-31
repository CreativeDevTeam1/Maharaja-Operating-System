import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";

export type PageSectionProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * Vertical spacing between direct children of the section.
   * Defaults to the standard rhythm; choose `none` if you control spacing
   * via a grid or flex inside.
   */
  spacing?: "default" | "loose" | "tight" | "none";
  /**
   * Render as a different element. Defaults to `<section>` which provides
   * a useful landmark for assistive technology.
   */
  as?: "section" | "div";
};

const spacingClass = {
  default: "space-y-4 sm:space-y-5",
  loose: "space-y-6 sm:space-y-8",
  tight: "space-y-3 sm:space-y-4",
  none: "",
};

/**
 * Semantic section wrapper for a logical block of a page.
 *
 * Use this to separate a workflow into discrete grouped areas
 * (e.g. "Form", "Validation", "Outcome"). Each section gets its
 * own vertical rhythm so the page stays predictable.
 */
export function PageSection({ children, className, spacing = "default", as: As = "section" }: PageSectionProps) {
  return <As className={cn(spacingClass[spacing], className)}>{children}</As>;
}
