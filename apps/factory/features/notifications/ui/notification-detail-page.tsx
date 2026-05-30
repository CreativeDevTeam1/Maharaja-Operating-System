"use client";

import * as React from "react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowUpRight,
  BadgeAlert,
  BellOff,
  BookOpen,
  Inbox,
  MailOpen,
  ReceiptText,
} from "lucide-react";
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
  Separator,
  Skeleton,
  notify,
  useLanguagePreference,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { useNotificationDetail } from "../application/use-notification-detail";
import type { NotificationPriority, NotificationSource } from "../domain/types";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";

type LanguageCode = "en" | "ar";

export function NotificationDetailPage({ id }: { id: string }) {
  const { language } = useLanguagePreference();
  const lang: LanguageCode = language === "ar" ? "ar" : "en";
  const isRtl = lang === "ar";
  const t = React.useCallback((en: string, ar: string) => (isRtl ? ar : en), [isRtl]);
  const state = useNotificationDetail(id);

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

  const { status: detailStatus, markRead } = state;
  const notificationRef = state.status === "ready" ? state.notification : null;
  React.useEffect(() => {
    if (detailStatus === "ready" && notificationRef?.unread) {
      markRead();
    }
  }, [detailStatus, markRead, notificationRef]);

  if (state.status === "loading") {
    return (
      <div className="p-3 sm:p-4 lg:p-6 space-y-4">
        <Skeleton className="h-16 rounded-lg" />
        <Skeleton className="h-64 rounded-lg" />
      </div>
    );
  }

  if (state.status === "notfound" || state.status === "error") {
    return (
      <div className="p-3 sm:p-4 lg:p-6 space-y-4" dir={isRtl ? "rtl" : "ltr"}>
        <Button variant="outline" size="sm" asChild>
          <a href="/dashboard/notifications">
            <ArrowLeft className="size-3.5 rtl:rotate-180" />
            {t("Back to Notifications", "العودة إلى الإشعارات")}
          </a>
        </Button>
        <Alert variant="destructive">
          <AlertCircle className="size-4" />
          <AlertTitle>{t("Notification not available", "الإشعار غير متاح")}</AlertTitle>
          <AlertDescription>
            {state.status === "notfound"
              ? t(`No notification found for id ${id}.`, `لم يتم العثور على إشعار للمعرف ${id}.`)
              : state.error}
          </AlertDescription>
        </Alert>
      </div>
    );
  }

  const notification = state.notification;
  const title = lang === "ar" ? notification.title.ar : notification.title.en;
  const message = lang === "ar" ? notification.message.ar : notification.message.en;
  const KindIcon = kindIconMap[notification.kind];
  const SourceIcon = sourceIconMap[notification.source];

  function handleDismiss() {
    notify.info(t("Notification dismissed", "تم إزالة الإشعار"));
    if (typeof window !== "undefined") {
      window.location.href = "/dashboard/notifications";
    }
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", kindRingClass(notification.kind))}>
            <KindIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">{title}</h1>
              <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(notification.priority))}>
                {priorityLabel(notification.priority)}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              <span className="font-mono font-semibold">{notification.id}</span> · {notification.timestamp}
              {notification.category ? ` · ${notification.category}` : ""}
            </p>
          </div>
        </div>
        <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/notifications">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Notifications", "العودة إلى الإشعارات")}
            </a>
          </Button>
          <Button size="sm" asChild>
            <a href={notification.href}>
              <ArrowUpRight className="size-3.5" />
              {t("Open linked record", "فتح السجل المرتبط")}
            </a>
          </Button>
        </div>
      </div>

      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Inbox className="size-4 text-muted-foreground" />
            {t("Message", "الرسالة")}
          </CardTitle>
          <CardDescription className="text-xs">
            {t("Full notification message and source context.", "نص الإشعار كاملًا وسياق المصدر.")}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-md border border-border/60 p-4">
            <p className="text-sm leading-relaxed text-foreground">{message}</p>
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <div className="rounded-md border border-border bg-background p-2.5">
              <p className="text-[11px] text-muted-foreground">{t("Source", "المصدر")}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                <SourceIcon className="size-3.5" />
                {sourceLabel(notification.source)}
              </p>
            </div>
            <div className="rounded-md border border-border bg-background p-2.5">
              <p className="text-[11px] text-muted-foreground">{t("Category", "الفئة")}</p>
              <p className="mt-1 text-xs font-medium">{notification.category ?? "—"}</p>
            </div>
            <div className="rounded-md border border-border bg-background p-2.5">
              <p className="text-[11px] text-muted-foreground">{t("Time", "الوقت")}</p>
              <p className="mt-1 font-mono text-xs">{notification.timestamp}</p>
            </div>
            <div className="rounded-md border border-border bg-background p-2.5">
              <p className="text-[11px] text-muted-foreground">{t("Read state", "حالة القراءة")}</p>
              <p className="mt-1 inline-flex items-center gap-1.5 text-xs font-medium">
                {notification.unread ? (
                  <>
                    <span className="size-1.5 rounded-full bg-blue-500" />
                    {t("Unread", "غير مقروء")}
                  </>
                ) : (
                  <>
                    <MailOpen className="size-3.5 text-muted-foreground" />
                    {t("Read", "مقروء")}
                  </>
                )}
              </p>
            </div>
          </div>

          <Separator />

          <div className="flex flex-col gap-2 [&>*]:w-full sm:flex-row sm:flex-wrap sm:items-center sm:[&>*]:w-auto">
            {notification.source === "Alerts" ? (
              <Button variant="outline" size="sm" className="gap-1.5" asChild>
                <a href="/dashboard/inventory/alerts-monitoring">
                  <BadgeAlert className="size-3.5" />
                  {t("Open Alerts & Monitoring", "فتح التنبيهات والمراقبة")}
                </a>
              </Button>
            ) : null}
            {notification.source === "Documents" ? (
              <Button variant="outline" size="sm" className="gap-1.5" asChild>
                <a href="/dashboard/inventory/documents-finance-status">
                  <ReceiptText className="size-3.5" />
                  {t("Open Finance Export Status", "فتح المستندات والمالية")}
                </a>
              </Button>
            ) : null}
            {notification.source === "Inventory" ? (
              <Button variant="outline" size="sm" className="gap-1.5" asChild>
                <a href="/dashboard/inventory">
                  <BookOpen className="size-3.5" />
                  {t("Open Inventory Workspace", "فتح مساحة عمل المخزون")}
                </a>
              </Button>
            ) : null}
            <Button variant="outline" size="sm" className="ms-auto gap-1.5" onClick={handleDismiss}>
              <BellOff className="size-3.5" />
              {t("Dismiss", "إزالة")}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
