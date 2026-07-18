import type { DocStatus, FinancePushStatus } from "./types";

export function pushStatusBadgeClass(status: FinancePushStatus) {
  if (status === "Pushed") return "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400";
  if (status === "Pending") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  if (status === "Failed") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  return "border-border bg-muted text-muted-foreground";
}

export function statusBadgeClass(status: DocStatus) {
  if (status === "Paid" || status === "Closed" || status === "Reconciled" || status === "Posted") {
    return "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400";
  }
  if (status === "Partially paid" || status === "Open" || status === "Open balance") {
    return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  }
  if (status === "Overdue" || status === "Variance") {
    return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  }
  return "border-border bg-muted text-muted-foreground";
}
