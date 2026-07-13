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
  if (status === "PARTIALLY_FULFILLED") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
  if (status === "APPROVED") return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400";
  return "border-border bg-muted text-muted-foreground";
}

export function priorityClass(priority: Priority): string {
  if (priority === "Critical") return "text-red-700 dark:text-red-400";
  if (priority === "High") return "text-yellow-700 dark:text-yellow-400";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}
