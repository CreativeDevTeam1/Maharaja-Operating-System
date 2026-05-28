"use client";

import * as React from "react";
import { ArrowLeft, BadgeAlert, Bell, CheckCheck, Filter, Inbox, ReceiptText, Settings, ShieldAlert, Truck } from "lucide-react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Switch,
  Tabs,
  TabsList,
  TabsTrigger,
  notify,
  useLanguagePreference,
} from "@maharaja/ui";
import { filterNotifications, summarize, type NotificationFilters, type NotificationTab } from "../domain/filters";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { useNotificationsFeed } from "../application/use-notifications-feed";
import { NotificationsFeed } from "./notifications-feed";
import { NotificationDetail } from "./notification-detail";

type LanguageCode = "en" | "ar";

export function NotificationsPage() {
  const { language } = useLanguagePreference();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);

  const { rows, markAsRead, markAllRead, dismiss } = useNotificationsFeed();

  const [tab, setTab] = React.useState<NotificationTab>("all");
  const [priority, setPriority] = React.useState<NotificationPriority | "all">("all");
  const [source, setSource] = React.useState<NotificationSource | "all">("all");
  const [unreadOnly, setUnreadOnly] = React.useState(false);
  const [explicitSelectedId, setSelectedId] = React.useState<string | null>(null);

  const filters: NotificationFilters = { tab, priority, source, unreadOnly };
  const filteredRows = React.useMemo(() => filterNotifications(rows, filters), [rows, filters]);
  const summary = React.useMemo(() => summarize(rows), [rows]);

  const selected: Notification | undefined = React.useMemo(() => {
    if (explicitSelectedId) {
      const match = filteredRows.find((row) => row.id === explicitSelectedId);
      if (match) return match;
    }
    return filteredRows[0] ?? rows[0];
  }, [explicitSelectedId, filteredRows, rows]);

  const handleMarkAllRead = React.useCallback(() => {
    markAllRead();
    notify.success(t("All notifications marked as read", "تم تعليم كل الإشعارات كمقروءة"));
  }, [markAllRead, t]);

  const handleDismiss = React.useCallback(
    (id: string) => {
      dismiss(id);
      notify.info(t("Notification dismissed", "تم إزالة الإشعار"));
    },
    [dismiss, t],
  );

  const handleSelect = React.useCallback(
    (notification: Notification) => {
      setSelectedId(notification.id);
      if (notification.unread) markAsRead(notification.id);
    },
    [markAsRead],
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

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
            <Bell className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{t("Notifications", "الإشعارات")}</h1>
              {summary.unreadCount > 0 ? (
                <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                  {t(`${summary.unreadCount} unread`, `${summary.unreadCount} غير مقروء`)}
                </Badge>
              ) : null}
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t(
                "Operational events, alerts, approvals, document push results, and system messages.",
                "الأحداث التشغيلية والتنبيهات والاعتمادات ونتائج الترحيل ورسائل النظام.",
              )}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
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

      <Card>
        <CardHeader className="pb-3">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                <Filter className="size-4 text-muted-foreground" />
                {t("Filters", "الفلاتر")}
              </CardTitle>
              <CardDescription className="mt-1 text-xs">
                {t(
                  "Filter notifications by priority, source, or read state.",
                  "صف الإشعارات حسب الأولوية أو المصدر أو حالة القراءة.",
                )}
              </CardDescription>
            </div>
            <label className="flex h-8 cursor-pointer items-center gap-2 text-sm text-muted-foreground">
              <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} />
              {t("Unread only", "غير المقروءة فقط")}
            </label>
          </div>
        </CardHeader>
        <CardContent className="border-t border-border p-3 sm:p-4">
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div className="w-full space-y-1.5 sm:w-52">
              <Label className="text-xs">{t("Source", "المصدر")}</Label>
              <Select value={source} onValueChange={(value) => setSource(value as NotificationSource | "all")}>
                <SelectTrigger className="w-full" aria-label={t("Source filter", "فلتر المصدر")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All sources", "كل المصادر")}</SelectItem>
                  <SelectItem value="Inventory">{t("Inventory", "المخزون")}</SelectItem>
                  <SelectItem value="Alerts">{t("Alerts", "التنبيهات")}</SelectItem>
                  <SelectItem value="Documents">{t("Documents", "المستندات")}</SelectItem>
                  <SelectItem value="Approvals">{t("Approvals", "الاعتمادات")}</SelectItem>
                  <SelectItem value="System">{t("System", "النظام")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="w-full space-y-1.5 sm:w-44 lg:ms-auto">
              <Label className="text-xs">{t("Priority", "الأولوية")}</Label>
              <Select value={priority} onValueChange={(value) => setPriority(value as NotificationPriority | "all")}>
                <SelectTrigger className="w-full" aria-label={t("Priority filter", "فلتر الأولوية")}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All priorities", "كل الأولويات")}</SelectItem>
                  <SelectItem value="Critical">{t("Critical", "حرجة")}</SelectItem>
                  <SelectItem value="High">{t("High", "عالية")}</SelectItem>
                  <SelectItem value="Normal">{t("Normal", "عادية")}</SelectItem>
                  <SelectItem value="Low">{t("Low", "منخفضة")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
        </CardContent>
      </Card>

      <Tabs value={tab} onValueChange={(value) => setTab(value as NotificationTab)}>
        <TabsList className="flex h-auto w-full flex-wrap gap-1 bg-muted/40 p-1">
          <TabsTrigger value="all" className="gap-1.5">
            <Inbox className="size-3.5" />
            {t("All", "الكل")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{rows.length}</span>
          </TabsTrigger>
          <TabsTrigger value="unread" className="gap-1.5">
            <Bell className="size-3.5" />
            {t("Unread", "غير مقروء")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{summary.unreadCount}</span>
          </TabsTrigger>
          <TabsTrigger value="alerts" className="gap-1.5">
            <BadgeAlert className="size-3.5" />
            {t("Alerts", "التنبيهات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{sourceCount("Alerts")}</span>
          </TabsTrigger>
          <TabsTrigger value="operations" className="gap-1.5">
            <Truck className="size-3.5" />
            {t("Operations", "العمليات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{sourceCount("Inventory")}</span>
          </TabsTrigger>
          <TabsTrigger value="approvals" className="gap-1.5">
            <CheckCheck className="size-3.5" />
            {t("Approvals", "الاعتمادات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{sourceCount("Approvals")}</span>
          </TabsTrigger>
          <TabsTrigger value="documents" className="gap-1.5">
            <ReceiptText className="size-3.5" />
            {t("Documents", "المستندات")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{sourceCount("Documents")}</span>
          </TabsTrigger>
          <TabsTrigger value="system" className="gap-1.5">
            <Settings className="size-3.5" />
            {t("System", "النظام")}
            <span className="font-mono text-[10px] font-semibold tabular-nums opacity-70">{sourceCount("System")}</span>
          </TabsTrigger>
        </TabsList>

        <div className="mt-4 grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
          <NotificationsFeed
            rows={filteredRows}
            total={rows.length}
            selectedId={selected?.id ?? ""}
            language={lang}
            onSelect={handleSelect}
            t={t}
            priorityLabel={priorityLabel}
            sourceLabel={sourceLabel}
          />
          <div className="space-y-4">
            <NotificationDetail
              notification={selected}
              language={lang}
              onMarkRead={markAsRead}
              onDismiss={handleDismiss}
              t={t}
              priorityLabel={priorityLabel}
              sourceLabel={sourceLabel}
            />
          </div>
        </div>
      </Tabs>
    </div>
  );
}
