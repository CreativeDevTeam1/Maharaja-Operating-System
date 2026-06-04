"use client";

import * as React from "react";
import type { NotificationItem } from "@maharaja/ui";
import { notificationsApi } from "@/lib/api";
import type { FactoryNotification } from "@maharaja/api/factory";

function severityToKind(severity?: string): NotificationItem["kind"] {
  const s = severity?.toUpperCase();
  if (s === "CRITICAL") return "urgent";
  if (s === "HIGH") return "warning";
  if (s === "SUCCESS") return "success";
  return "info";
}

function severityToPriority(severity?: string): NotificationItem["priority"] {
  const s = severity?.toUpperCase();
  if (s === "CRITICAL") return "Critical";
  if (s === "HIGH") return "High";
  if (s === "LOW") return "Low";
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
    kind: severityToKind(n.severity),
    title: String(n.title ?? "Notification"),
    message: n.message ? String(n.message) : undefined,
    time: formatRelativeTime(n.createdAt),
    unread: !n.isRead,
    priority: severityToPriority(n.severity),
    href: `/dashboard/notifications/${n.id}`,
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
