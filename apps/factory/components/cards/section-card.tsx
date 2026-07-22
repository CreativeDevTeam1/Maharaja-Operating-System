import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type SectionCardProps = {
  /** Optional icon shown beside the title; rendered in muted-foreground tone. */
  icon?: LucideIcon;
  /** Card title. Required — every section must have a label. */
  title: React.ReactNode;
  /** One-line description shown below the title. */
  description?: React.ReactNode;
  /** Slot rendered on the right of the header row (e.g. "Add line", "Validate"). */
  headerActions?: React.ReactNode;
  children: React.ReactNode;
  className?: string;
  /** Apply to `CardContent`. Use `bare` when wrapping a table or list. */
  contentClassName?: string;
  /** Pass `bare` for `p-0` content (tables, lists). Defaults to padded content. */
  contentPadding?: "default" | "bare";
};

/**
 * Titled card used for every grouped section of a page (Top Summary, Form,
 * Validation, Outcome, Cost Preview, etc.).
 *
 * Always pass a `title`. The icon stays in muted foreground tone — this is
 * intentional and matches the page-header → section-card visual hierarchy
 * where only the page-header icon carries colour.
 */
export function SectionCard({
  icon: Icon,
  title,
  description,
  headerActions,
  children,
  className,
  contentClassName,
  contentPadding = "default",
}: SectionCardProps) {
  const titleId = React.useId();
  return (
    <Card className={className} role="region" aria-labelledby={titleId}>
      <CardHeader className="pb-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="min-w-0">
            <CardTitle className="text-sm sm:text-base">
              <h2 id={titleId} className="flex items-center gap-2">
                {Icon ? <Icon aria-hidden="true" className="size-4 text-muted-foreground" /> : null}
                {title}
              </h2>
            </CardTitle>
            {description ? <CardDescription className="mt-1 text-xs">{description}</CardDescription> : null}
          </div>
          {headerActions ? (
            <div data-slot="section-card-header-actions" className="flex w-full flex-wrap items-center gap-2 sm:w-auto">
              {headerActions}
            </div>
          ) : null}
        </div>
      </CardHeader>
      <CardContent className={cn(contentPadding === "bare" && "p-0", contentClassName)}>{children}</CardContent>
    </Card>
  );
}
