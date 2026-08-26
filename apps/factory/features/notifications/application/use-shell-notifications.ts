"use client";

import * as React from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import type { NotificationItem } from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";
import { notificationsApi } from "@/lib/api";
import type { FactoryNotification } from "@maharaja/api/factory";
import {
  formatRelativeTime,
  notificationMessage,
  notificationTitle,
  type NotificationLanguage,
} from "../infrastructure/notification-localization";

function priorityToKind(priority?: string): NotificationItem["kind"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "urgent";
  if (p === "high" || p === "medium") return "warning";
  return "info";
}

function toItem(n: FactoryNotification, language: NotificationLanguage): NotificationItem {
  return {
    id: n.id,
    kind: priorityToKind(n.priority),
    title: notificationTitle(n, language),
    message: notificationMessage(n, language),
    time: formatRelativeTime(n.createdAt, language),
    unread: !n.isRead,
    href: `/dashboard/notifications#${encodeURIComponent(n.id)}`,
  };
}

// The bell has no push channel — polling is what makes a request submitted by
// another role actually show up without a manual page reload.
const POLL_INTERVAL_MS = 30_000;

const queryKey = ["shell-notifications"] as const;

export function useShellNotifications() {
  const { language } = useFactoryTranslation();
  const queryClient = useQueryClient();

  const query = useQuery({
    queryKey,
    queryFn: () => notificationsApi.recent(20),
    refetchInterval: POLL_INTERVAL_MS,
  });

  const items = React.useMemo(
    () => (query.data ?? []).map((row) => toItem(row, language)),
    [query.data, language],
  );

  const markAllRead = React.useCallback(() => {
    queryClient.setQueryData<FactoryNotification[]>(queryKey, (current) =>
      (current ?? []).map((row) => ({ ...row, isRead: true })),
    );
    notificationsApi.markAllRead().catch(() => undefined);
  }, [queryClient]);

  return { items, markAllRead };
}
