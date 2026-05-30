import type { NotificationItem } from "@maharaja/ui";

export const factoryNotificationItems: NotificationItem[] = [
  {
    id: "low-stock",
    kind: "warning",
    title: "Low stock alert",
    message: "Olive Oil Extra Virgin 5L dropped below reorder point.",
    time: "12 min ago",
    unread: true,
    priority: "High",
    href: "/dashboard/inventory/alerts-monitoring",
  },
  {
    id: "dispatch-recorded",
    kind: "success",
    title: "Dispatch recorded",
    message: "Kitchen dispatch KR-2034 was recorded successfully.",
    time: "1 h ago",
    unread: false,
    href: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
  },
];
