import type { Kitchen, Priority, RequestStatus } from "../domain/types";

import type { FactoryTranslator } from "@/lib";

export type Translate = FactoryTranslator;

export function kitchenLabel(value: Kitchen, t: Translate): string {
  if (value === "Main Kitchen" || value === "__MAIN_KITCHEN__") return t("kitchenDispatch.mainKitchen");
  if (value === "Spices Kitchen") return t("kitchenDispatch.spicesKitchen");
  return value;
}

export function statusLabel(value: RequestStatus, t: Translate): string {
  switch (value) {
    case "APPROVED":
      return t("kitchenDispatch.approved");
    case "PARTIALLY_FULFILLED":
      return t("kitchenDispatch.partiallyFulfilled_2");
    case "CANCELLED":
      return t("kitchenDispatch.cancelled");
    case "FULFILLED":
      return t("kitchenDispatch.fulfilled");
    case "REJECTED":
      return t("kitchenDispatch.rejected");
    case "DISCREPANCY_TERMINAL":
      return t("kitchenDispatch.discrepancyTerminal");
  }
}

export function priorityLabel(value: Priority, t: Translate): string {
  switch (value) {
    case "Critical":
      return t("kitchenDispatch.critical");
    case "High":
      return t("kitchenDispatch.high");
    case "Low":
      return t("kitchenDispatch.low");
    case "Normal":
      return t("kitchenDispatch.normal");
  }
}

export function statusClass(status: RequestStatus): string {
  if (status === "PARTIALLY_FULFILLED") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (status === "APPROVED") return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
  return "border-border bg-muted text-muted-foreground";
}

export function priorityClass(priority: Priority): string {
  if (priority === "Critical") return "text-danger-foreground dark:text-danger-foreground";
  if (priority === "High") return "text-warning-foreground dark:text-warning-foreground";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}
