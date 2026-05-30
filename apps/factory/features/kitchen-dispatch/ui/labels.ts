import type { Kitchen, Priority, RequestStatus } from "../domain/types";

export type Translate = (en: string, ar: string) => string;

export function kitchenLabel(value: Kitchen, t: Translate): string {
  if (value === "Main Kitchen") return t("Main Kitchen", "المطبخ الرئيسي");
  return t("Spices Kitchen", "مطبخ التوابل");
}

export function statusLabel(value: RequestStatus, t: Translate): string {
  switch (value) {
    case "APPROVED":
      return t("APPROVED", "معتمد");
    case "PARTIALLY_FULFILLED":
      return t("PARTIALLY_FULFILLED", "منفذ جزئيا");
    case "CANCELLED":
      return t("CANCELLED", "ملغي");
    case "FULFILLED":
      return t("FULFILLED", "مكتمل");
    case "REJECTED":
      return t("REJECTED", "مرفوض");
    case "DISCREPANCY_TERMINAL":
      return t("DISCREPANCY_TERMINAL", "مغلق بسبب اختلاف");
  }
}

export function priorityLabel(value: Priority, t: Translate): string {
  switch (value) {
    case "Critical":
      return t("Critical", "حرجة");
    case "High":
      return t("High", "عالية");
    case "Low":
      return t("Low", "منخفضة");
    case "Normal":
      return t("Normal", "عادية");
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
