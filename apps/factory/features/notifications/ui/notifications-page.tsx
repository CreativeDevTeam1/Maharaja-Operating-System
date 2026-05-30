"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Bell, CheckCheck, Settings, ShieldAlert } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  Card,
  CardContent,
  notify,
  useLanguagePreference,
} from "@maharaja/ui";
import { filterNotifications, summarize, type NotificationTab } from "../domain/filters";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { useNotificationsFeed } from "../application/use-notifications-feed";
import { NotificationsFeed } from "./notifications-feed";

type LanguageCode = "en" | "ar";

export function NotificationsPage() {
  const { language } = useLanguagePreference();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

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
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
            <Bell className="size-5" />
          </div>
          <div>
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Notifications", "الإشعارات")}</h1>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Operational events, alerts, approvals, document push results, and system messages.",
                "الأحداث التشغيلية والتنبيهات والاعتمادات ونتائج الترحيل ورسائل النظام.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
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
        </div>
      </div>

      {summary.urgentCount > 0 ? (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Urgent notifications need attention", "هناك إشعارات حرجة تتطلب اهتمامًا")}</AlertTitle>
          <AlertDescription>
            {t(
              `${summary.urgentCount} urgent or critical notification${summary.urgentCount === 1 ? "" : "s"} are open. Review them before continuing other workflows.`,
              `${summary.urgentCount} إشعار عاجل أو حرج مفتوح. راجعها قبل متابعة المهام الأخرى.`,
            )}
          </AlertDescription>
        </Alert>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Unread", "غير مقروء")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-blue-700 dark:text-blue-400">{summary.unreadCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Urgent / critical", "عاجل / حرج")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums text-red-700 dark:text-red-400">{summary.urgentCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("Today", "اليوم")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{summary.todayCount}</p>
          </CardContent>
        </Card>
        <Card>
          <CardContent className="p-3">
            <p className="text-xs text-muted-foreground">{t("This week", "هذا الأسبوع")}</p>
            <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{summary.weekCount}</p>
          </CardContent>
        </Card>
      </div>

      <div className="grid grid-cols-1 gap-4">
        <NotificationsFeed
          rows={filteredRows}
          total={rows.length}
          selectedId=""
          language={lang}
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
      </div>
    </div>
  );
}
