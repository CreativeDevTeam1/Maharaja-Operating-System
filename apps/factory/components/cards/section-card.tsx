 import * as React from "react";
import type { LucideIcon } from "lucide-react";
import { Card, CardContent, CardHeaderLayout } from "@maharaja/ui";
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
  /** Localized accessible name for a related header-action group. */
  headerActionsLabel?: string;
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
  headerActionsLabel,
  children,
  className,
  contentClassName,
  contentPadding = "default",
}: SectionCardProps) {
  const titleId = React.useId();
  return (
    <Card className={className} role="region" aria-labelledby={titleId}>
      <CardHeaderLayout
        className="pb-3"
        titleId={titleId}
        title={title}
        description={description}
        leading={Icon ? <Icon aria-hidden="true" className="size-4 text-muted-foreground" /> : undefined}
        controls={headerActions}
        controlsLabel={headerActionsLabel}
      />
      <CardContent className={cn(contentPadding === "bare" && "p-0", contentClassName)}>{children}</CardContent>
    </Card>
  );
}
