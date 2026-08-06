import type { ConfirmationStatus, DirectLineStatus } from "../domain/types";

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

export function statusClass(status: DirectLineStatus): string {
  if (status === "PARTIALLY_DISPATCHED") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (status === "DISCREPANCY") return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  if (status === "DISPATCHED") return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
  return "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground";
}

export function confirmationClass(status: ConfirmationStatus): string {
  if (status === "DELAYED") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (status === "DISCREPANCY") return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  if (status === "CONFIRMED") return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
  return "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground";
}

