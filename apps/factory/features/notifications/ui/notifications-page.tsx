"use client";

import * as React from "react";
import { Bell, CheckCheck, ShieldAlert } from "lucide-react";
import { Button, notify } from "@maharaja/ui";
import {
  PageContainer,
  PageHeader,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { filterNotifications, summarize, type NotificationTab } from "../domain/filters";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { useNotificationsFeed } from "../application/use-notifications-feed";
import { NotificationDetailSheet } from "./notification-detail-sheet";
import { NotificationsFeed } from "./notifications-feed";

export function NotificationsPage() {
  const { t, language } = useFactoryTranslation();

  const { status, rows, error, markAsRead, markAllRead, dismiss, retry } = useNotificationsFeed();

  const [tab, setTab] = React.useState<NotificationTab>("all");
  const [priority, setPriority] = React.useState<NotificationPriority | "all">("all");
  const [selectedNotification, setSelectedNotification] = React.useState<Notification | null>(null);
  const [isDetailOpen, setIsDetailOpen] = React.useState(false);
  const returnFocusRef = React.useRef<HTMLButtonElement | null>(null);

  const filteredRows = React.useMemo(() => filterNotifications(rows, { tab, priority }), [priority, rows, tab]);
  const summary = React.useMemo(() => summarize(rows), [rows]);

  const handleMarkAllRead = React.useCallback(() => {
    markAllRead();
    notify.success(t("notifications.allNotificationsMarkedAsRead"));
  }, [markAllRead, t]);

  const handleSelect = React.useCallback(
    (notification: Notification, trigger: HTMLButtonElement | null = null) => {
      returnFocusRef.current = trigger;
      if (notification.unread) markAsRead(notification.id);
      setSelectedNotification({ ...notification, unread: false });
      setIsDetailOpen(true);
      const url = new URL(window.location.href);
      url.hash = encodeURIComponent(notification.id);
      window.history.replaceState(window.history.state, "", url);
    },
    [markAsRead],
  );

  React.useEffect(() => {
    if (status !== "ready" || isDetailOpen || !window.location.hash) return;
    const frame = window.requestAnimationFrame(() => {
      const requestedId = decodeURIComponent(window.location.hash.slice(1));
      const notification = rows.find((row) => row.id === requestedId);
      if (notification) handleSelect(notification);
    });
    return () => window.cancelAnimationFrame(frame);
  }, [handleSelect, isDetailOpen, rows, status]);

  const handleDetailOpenChange = React.useCallback((open: boolean) => {
    setIsDetailOpen(open);
    if (open) return;
    const url = new URL(window.location.href);
    url.hash = "";
    window.history.replaceState(window.history.state, "", url);
  }, []);

  const handleDismiss = React.useCallback((notification: Notification) => {
    handleDetailOpenChange(false);
    dismiss(notification.id);
    notify.success(t("notifications.notificationDismissed"));
  }, [dismiss, handleDetailOpenChange, t]);

  const priorityLabel = React.useCallback(
    (value: NotificationPriority) => {
      if (value === "Critical") return t("notifications.critical");
      if (value === "High") return t("notifications.high");
      if (value === "Low") return t("notifications.low");
      return t("notifications.normal");
    },
    [t],
  );

  const sourceLabel = React.useCallback(
    (value: NotificationSource) => {
      const map: Record<NotificationSource, string> = {
        Inventory: t("notifications.inventory"),
        Alerts: t("notifications.alerts"),
        Documents: t("notifications.documents"),
        Approvals: t("notifications.approvals"),
        System: t("notifications.system"),
      };
      return map[value];
    },
    [t],
  );

  const sourceCount = React.useCallback(
    (value: NotificationSource) => rows.filter((row) => row.source === value).length,
    [rows],
  );

  const tabCounts = React.useMemo<Record<NotificationTab, number>>(
    () => ({
      all: rows.length,
      unread: summary.unreadCount,
      alerts: sourceCount("Alerts"),
      operations: sourceCount("Inventory"),
      approvals: sourceCount("Approvals"),
      documents: sourceCount("Documents"),
      system: sourceCount("System"),
    }),
    [rows.length, sourceCount, summary.unreadCount],
  );

  return (
    <PageContainer>
      <PageHeader
        icon={Bell}
        iconTone="info"
        title={t("notifications.notifications")}
        description={t("notifications.operationalEventsAlertsApprovalsDocumentPush")}
        actions={
          <Button size="sm" onClick={handleMarkAllRead} disabled={summary.unreadCount === 0}>
            <CheckCheck className="size-3.5" />
            {t("notifications.markAllRead")}
          </Button>
        }
      />

      {summary.urgentCount > 0 ? (
        <StatusBanner
          tone="danger"
          icon={ShieldAlert}
          title={t("notifications.urgentNotificationsNeedAttention")}
          description={t(
            `${summary.urgentCount} urgent or critical notification${summary.urgentCount === 1 ? "" : "s"} are open. Review them before continuing other workflows.`,
            `${summary.urgentCount} إشعار عاجل أو حرج مفتوح. راجعها قبل متابعة المهام الأخرى.`,
          )}
        />
      ) : null}

      <NotificationsFeed
        rows={filteredRows}
        total={rows.length}
        selectedId={isDetailOpen ? selectedNotification?.id ?? "" : ""}
        language={language}
        onSelect={handleSelect}
        t={t}
        priorityLabel={priorityLabel}
        sourceLabel={sourceLabel}
        tab={tab}
        onTabChange={setTab}
        tabCounts={tabCounts}
        priority={priority}
        onPriorityChange={setPriority}
        status={status}
        error={error}
        onRetry={retry}
      />

      <NotificationDetailSheet
        notification={selectedNotification}
        open={isDetailOpen}
        language={language}
        t={t}
        priorityLabel={priorityLabel}
        sourceLabel={sourceLabel}
        returnFocusRef={returnFocusRef}
        onOpenChange={handleDetailOpenChange}
        onDismiss={handleDismiss}
      />
    </PageContainer>
  );
}
