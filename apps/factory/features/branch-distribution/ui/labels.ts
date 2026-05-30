import type { ConfirmationStatus, DirectLineStatus, Priority } from "../domain/types";

export type Translate = (en: string, ar: string) => string;

export function statusLabel(value: DirectLineStatus, t: Translate): string {
  switch (value) {
    case "GM_APPROVED":
      return t("GM approved", "معتمد من المدير العام");
    case "PARTIALLY_DISPATCHED":
      return t("Partially dispatched", "مصروف جزئيا");
    case "DISPATCHED":
      return t("Dispatched", "تم الصرف");
    case "DISCREPANCY":
      return t("Discrepancy", "اختلاف");
  }
}

export function confirmationLabel(value: ConfirmationStatus, t: Translate): string {
  switch (value) {
    case "PENDING":
      return t("Pending", "معلق");
    case "CONFIRMED":
      return t("Confirmed", "مؤكد");
    case "DELAYED":
      return t("Delayed", "متأخر");
    case "DISCREPANCY":
      return t("Discrepancy", "اختلاف");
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

export function statusClass(status: DirectLineStatus): string {
  if (status === "PARTIALLY_DISPATCHED") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
  if (status === "DISCREPANCY") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (status === "DISPATCHED") return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}

export function confirmationClass(status: ConfirmationStatus): string {
  if (status === "DELAYED") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
  if (status === "DISCREPANCY") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (status === "CONFIRMED") return "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}

export function priorityClass(priority: Priority): string {
  if (priority === "Critical") return "text-red-700 dark:text-red-400";
  if (priority === "High") return "text-yellow-700 dark:text-yellow-400";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}
