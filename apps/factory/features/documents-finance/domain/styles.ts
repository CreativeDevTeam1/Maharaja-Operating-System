import type { DocStatus, FinancePushStatus } from "./types";

export function pushStatusBadgeClass(status: FinancePushStatus) {
  if (status === "Pushed") return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
  if (status === "Pending") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (status === "Failed") return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  return "border-border bg-muted text-muted-foreground";
}

export function statusBadgeClass(status: DocStatus) {
  if (status === "Paid" || status === "Closed" || status === "Reconciled" || status === "Posted") {
    return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
  }
  if (status === "Partially paid" || status === "Open" || status === "Open balance") {
    return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  }
  if (status === "Overdue" || status === "Variance") {
    return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  }
  return "border-border bg-muted text-muted-foreground";
}
