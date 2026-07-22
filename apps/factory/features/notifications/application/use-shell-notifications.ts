"use client";

import * as React from "react";
import type { NotificationItem } from "@maharaja/ui";
import { notificationsApi } from "@/lib/api";
import type { FactoryNotification } from "@maharaja/api/factory";

function priorityToKind(priority?: string): NotificationItem["kind"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "urgent";
  if (p === "high" || p === "medium") return "warning";
  return "info";
}

function toPriority(priority?: string): NotificationItem["priority"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "Critical";
  if (p === "high" || p === "medium") return "High";
  if (p === "low") return "Low";
  return "Normal";
}

function formatRelativeTime(createdAt?: string): string {
  if (!createdAt) return "";
  try {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH} h ago`;
    return `${Math.floor(diffH / 24)} days ago`;
  } catch {
    return "";
  }
}

function toItem(n: FactoryNotification): NotificationItem {
  return {
    id: n.id,
    kind: priorityToKind(n.priority),
    title: n.titleEn || "Notification",
    message: n.messageEn || undefined,
    time: formatRelativeTime(n.createdAt),
    unread: !n.isRead,
    priority: toPriority(n.priority),
    href: `/dashboard/notifications#${encodeURIComponent(n.id)}`,
  };
}

export function useShellNotifications() {
  const [items, setItems] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    notificationsApi
      .recent(20)
      .then((rows) => setItems(rows.map(toItem)))
      .catch(() => undefined);
  }, []);

  const markAllRead = React.useCallback(() => {
    setItems((current) => current.map((item) => ({ ...item, unread: false })));
    notificationsApi.markAllRead().catch(() => undefined);
  }, []);

  return { items, markAllRead };
}
