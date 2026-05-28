import { BadgeAlert, CheckCircle2, CheckCheck, ReceiptText, Settings, ShieldAlert, TriangleAlert, Truck } from "lucide-react";
import type { NotificationKind, NotificationPriority, NotificationSource } from "../domain/types";

export const kindIconMap = {
  info: BadgeAlert,
  success: CheckCircle2,
  warning: TriangleAlert,
  urgent: ShieldAlert,
} as const satisfies Record<NotificationKind, typeof BadgeAlert>;

export const sourceIconMap = {
  Inventory: Truck,
  Alerts: BadgeAlert,
  Documents: ReceiptText,
  Approvals: CheckCheck,
  System: Settings,
} as const satisfies Record<NotificationSource, typeof BadgeAlert>;

export function kindRingClass(kind: NotificationKind): string {
  if (kind === "urgent") return "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400";
  if (kind === "warning") return "bg-yellow-500/10 text-yellow-700 ring-yellow-500/20 dark:text-yellow-400";
  if (kind === "success") return "bg-green-500/10 text-green-700 ring-green-500/20 dark:text-green-400";
  return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400";
}

export function priorityBadgeClass(priority: NotificationPriority): string {
  if (priority === "Critical") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (priority === "High") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-700 dark:text-yellow-400";
  if (priority === "Low") return "border-border bg-muted text-muted-foreground";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}
