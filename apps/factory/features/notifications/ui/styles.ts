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
  if (kind === "urgent") return "bg-danger/10 text-danger-foreground ring-danger/20 dark:text-danger-foreground";
  if (kind === "warning") return "bg-warning/10 text-warning-foreground ring-warning/20 dark:text-warning-foreground";
  if (kind === "success") return "bg-success/10 text-success-foreground ring-success/20 dark:text-success-foreground";
  return "bg-info/10 text-info-foreground ring-info/20 dark:text-info-foreground";
}

export function priorityBadgeClass(priority: NotificationPriority): string {
  if (priority === "Critical") return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  if (priority === "High") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (priority === "Low") return "border-border bg-muted text-muted-foreground";
  return "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground";
}
