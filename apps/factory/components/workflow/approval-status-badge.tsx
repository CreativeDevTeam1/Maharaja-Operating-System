import * as React from "react";
import { Badge } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type ApprovalState = "pending" | "approved" | "rejected" | "draft";

const stateClass: Record<ApprovalState, string> = {
  pending: "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground",
  approved: "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground",
  rejected: "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground",
  draft: "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground",
};

export type ApprovalStatusBadgeProps = {
  state: ApprovalState;
  children: React.ReactNode;
  className?: string;
};

/**
 * Approval-state badge shown beside the title on every approval-status
 * page (consumption, adjustment, etc.). State determines the tone; the
 * label text is supplied as children so it can be translated.
 */
export function ApprovalStatusBadge({ state, children, className }: ApprovalStatusBadgeProps) {
  return (
    <Badge variant="outline" className={cn("h-5 text-[10px]", stateClass[state], className)}>
      {children}
    </Badge>
  );
}
