"use client";

import * as React from "react";
import type { NotificationItem } from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";
import { notificationsApi } from "@/lib/api";
import type { FactoryNotification } from "@maharaja/api/factory";
import {
  formatRelativeTime,
  notificationMessage,
  notificationTitle,
  priorityLabel,
  type NotificationLanguage,
} from "../infrastructure/notification-localization";

function priorityToKind(priority?: string): NotificationItem["kind"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "urgent";
  if (p === "high" || p === "medium") return "warning";
  return "info";
}

function toPriority(priority?: string): NonNullable<NotificationItem["priority"]> {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "Critical";
  if (p === "high" || p === "medium") return "High";
  if (p === "low") return "Low";
  return "Normal";
}

function toItem(n: FactoryNotification, language: NotificationLanguage): NotificationItem {
  const priority = toPriority(n.priority);

  return {
    id: n.id,
    kind: priorityToKind(n.priority),
    title: notificationTitle(n, language),
    message: notificationMessage(n, language),
    time: formatRelativeTime(n.createdAt, language),
    unread: !n.isRead,
    priority,
    priorityLabel: priorityLabel(priority, language),
    href: `/dashboard/notifications#${encodeURIComponent(n.id)}`,
  };
}

// The bell has no push channel — polling is what makes a request submitted by
// another role actually show up without a manual page reload.
const POLL_INTERVAL_MS = 30_000;

export function useShellNotifications() {
  const { language } = useFactoryTranslation();
  const [items, setItems] = React.useState<NotificationItem[]>([]);

  React.useEffect(() => {
    let cancelled = false;
    const load = () => {
      notificationsApi
        .recent(20)
        .then((rows) => {
          if (!cancelled) setItems(rows.map((row) => toItem(row, language)));
        })
        .catch(() => undefined);
    };

    load();
    const intervalId = setInterval(load, POLL_INTERVAL_MS);
    return () => {
      cancelled = true;
      clearInterval(intervalId);
    };
  }, [language]);

  const markAllRead = React.useCallback(() => {
    setItems((current) => current.map((item) => ({ ...item, unread: false })));
    notificationsApi.markAllRead().catch(() => undefined);
  }, []);

  return { items, markAllRead };
}
