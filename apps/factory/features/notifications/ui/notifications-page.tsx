"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, CheckCheck, Settings, ShieldAlert } from "lucide-react";
import { Button, notify } from "@maharaja/ui";
import {
  MiniKpi,
  MiniKpiGrid,
  PageContainer,
  PageHeader,
  StatusBanner,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { filterNotifications, summarize, type NotificationTab } from "../domain/filters";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { useNotificationsFeed } from "../application/use-notifications-feed";
import { NotificationsFeed } from "./notifications-feed";

export function NotificationsPage() {
  const { t, language } = useFactoryTranslation();

  const router = useRouter();
  const { rows, markAsRead, markAllRead } = useNotificationsFeed();

  const [tab, setTab] = React.useState<NotificationTab>("all");
  const [priority, setPriority] = React.useState<NotificationPriority | "all">("all");
  const [source, setSource] = React.useState<NotificationSource | "all">("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);

  const filteredRows = React.useMemo(() => filterNotifications(rows, { tab, priority, source, unreadOnly }), [priority, rows, source, tab, unreadOnly]);
  const summary = React.useMemo(() => summarize(rows), [rows]);

  const handleMarkAllRead = React.useCallback(() => {
    markAllRead();
    notify.success(t("All notifications marked as read", "تم تعليم كل الإشعارات كمقروءة"));
  }, [markAllRead, t]);

  const handleSelect = React.useCallback(
    (notification: Notification) => {
      if (notification.unread) markAsRead(notification.id);
      router.push(`/dashboard/notifications/${notification.id}`);
    },
    [markAsRead, router],
  );

  const priorityLabel = React.useCallback(
    (value: NotificationPriority) => {
      if (value === "Critical") return t("Critical", "حرجة");
      if (value === "High") return t("High", "عالية");
      if (value === "Low") return t("Low", "منخفضة");
      return t("Normal", "عادية");
    },
    [t],
  );

  const sourceLabel = React.useCallback(
    (value: NotificationSource) => {
      const map: Record<NotificationSource, string> = {
        Inventory: t("Inventory", "المخزون"),
        Alerts: t("Alerts", "التنبيهات"),
        Documents: t("Documents", "المستندات"),
        Approvals: t("Approvals", "الاعتمادات"),
        System: t("System", "النظام"),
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
        title={t("Notifications", "الإشعارات")}
        description={t(
          "Operational events, alerts, approvals, document push results, and system messages.",
          "الأحداث التشغيلية والتنبيهات والاعتمادات ونتائج الترحيل ورسائل النظام.",
        )}
        actions={
          <>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard">
                <ArrowLeft className="size-3.5 rtl:rotate-180" />
                {t("Back to Dashboard", "العودة إلى لوحة التحكم")}
              </a>
            </Button>
            <Button variant="outline" size="sm" asChild>
              <a href="/dashboard/settings">
                <Settings className="size-3.5" />
                {t("Notification settings", "إعدادات الإشعارات")}
              </a>
            </Button>
            <Button size="sm" onClick={handleMarkAllRead} disabled={summary.unreadCount === 0}>
              <CheckCheck className="size-3.5" />
              {t("Mark all read", "تعليم الكل كمقروء")}
            </Button>
          </>
        }
      />

      {summary.urgentCount > 0 ? (
        <StatusBanner
          tone="danger"
          icon={ShieldAlert}
          title={t("Urgent notifications need attention", "هناك إشعارات حرجة تتطلب اهتمامًا")}
          description={t(
            `${summary.urgentCount} urgent or critical notification${summary.urgentCount === 1 ? "" : "s"} are open. Review them before continuing other workflows.`,
            `${summary.urgentCount} إشعار عاجل أو حرج مفتوح. راجعها قبل متابعة المهام الأخرى.`,
          )}
        />
      ) : null}

      <MiniKpiGrid>
        <MiniKpi label={t("Unread", "غير مقروء")} value={summary.unreadCount} tone="info" />
        <MiniKpi label={t("Urgent / critical", "عاجل / حرج")} value={summary.urgentCount} tone="danger" />
        <MiniKpi label={t("Today", "اليوم")} value={summary.todayCount} />
        <MiniKpi label={t("This week", "هذا الأسبوع")} value={summary.weekCount} />
      </MiniKpiGrid>

      <NotificationsFeed
        rows={filteredRows}
        total={rows.length}
        selectedId=""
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
        source={source}
        onSourceChange={setSource}
        unreadOnly={unreadOnly}
        onUnreadOnlyChange={setUnreadOnly}
      />
    </PageContainer>
  );
}
