"use client";

import * as React from "react";
import { cn } from "@maharaja/ui/lib/utils";
import { useFactoryTranslation } from "../../lib";

export type PageContainerProps = {
  children: React.ReactNode;
  className?: string;
  /**
   * When `true` (default) the container takes responsive padding 3 / sm:4 / lg:6.
   * Disable only if the page needs to control its own padding.
   */
  padded?: boolean;
  /**
   * When `true` (default) wraps children with horizontal overflow protection so
   * wide tables clip rather than push the layout. Disable for marketing-style
   * pages where overflow is intentional.
   */
  overflowGuard?: boolean;
  /**
   * Vertical spacing between top-level page children. Defaults to the standard
   * `space-y-4 sm:space-y-5` rhythm used across Inventory Manager screens.
   */
  spacing?: "default" | "loose" | "tight" | "none";
};

const spacingClass = {
  default: "space-y-4 sm:space-y-5",
  loose: "space-y-6 sm:space-y-8",
  tight: "space-y-3 sm:space-y-4",
  none: "",
};

/**
 * Root wrapper for every Factory page.
 *
 * Owns the page-level concerns no individual feature should re-implement:
 * padding, vertical rhythm, horizontal overflow protection, and the `dir`
 * attribute that drives RTL flipping.
 *
 * Always use this as the outermost element returned from a page UI component.
 */
export function PageContainer({
  children,
  className,
  padded = true,
  overflowGuard = true,
  spacing = "default",
}: PageContainerProps) {
  const { dir } = useFactoryTranslation();
  return (
    <div
      dir={dir}
      className={cn(
        overflowGuard && "min-w-0 max-w-full overflow-hidden",
        padded && "p-3 sm:p-4 lg:p-6",
        spacingClass[spacing],
        className,
      )}
    >
      {children}
    </div>
  );
}
