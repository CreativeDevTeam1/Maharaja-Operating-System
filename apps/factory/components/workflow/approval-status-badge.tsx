import * as React from "react";
import { Badge } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";

export type ApprovalState = "pending" | "approved" | "rejected" | "draft";

const stateClass: Record<ApprovalState, string> = {
  pending: "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400",
  approved: "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400",
  rejected: "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400",
  draft: "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400",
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
