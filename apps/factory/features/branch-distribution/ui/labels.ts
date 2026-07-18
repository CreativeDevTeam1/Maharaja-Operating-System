import type { ConfirmationStatus, DirectLineStatus, Priority } from "../domain/types";

import type { FactoryTranslator } from "@/lib";

export type Translate = FactoryTranslator;

export function statusLabel(value: DirectLineStatus, t: Translate): string {
  switch (value) {
    case "GM_APPROVED":
      return t("branchDistribution.gmApproved");
    case "PARTIALLY_DISPATCHED":
      return t("branchDistribution.partiallyDispatched");
    case "DISPATCHED":
      return t("branchDistribution.dispatched");
    case "DISCREPANCY":
      return t("branchDistribution.discrepancy");
  }
}

export function confirmationLabel(value: ConfirmationStatus, t: Translate): string {
  switch (value) {
    case "PENDING":
      return t("branchDistribution.pending");
    case "CONFIRMED":
      return t("branchDistribution.confirmed");
    case "DELAYED":
      return t("branchDistribution.delayed");
    case "DISCREPANCY":
      return t("branchDistribution.discrepancy");
  }
}

export function priorityLabel(value: Priority, t: Translate): string {
  switch (value) {
    case "Critical":
      return t("branchDistribution.critical");
    case "High":
      return t("branchDistribution.high");
    case "Low":
      return t("branchDistribution.low");
    case "Normal":
      return t("branchDistribution.normal");
  }
}

export function statusClass(status: DirectLineStatus): string {
  if (status === "PARTIALLY_DISPATCHED") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  if (status === "DISCREPANCY") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (status === "DISPATCHED") return "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}

export function confirmationClass(status: ConfirmationStatus): string {
  if (status === "DELAYED") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  if (status === "DISCREPANCY") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (status === "CONFIRMED") return "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}

export function priorityClass(priority: Priority): string {
  if (priority === "Critical") return "text-red-700 dark:text-red-400";
  if (priority === "High") return "text-yellow-800 dark:text-yellow-400";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}
