"use client";

import * as React from "react";
import {
  ArrowLeft,
  ArrowUpRight,
  BadgeAlert,
  BellOff,
  BookOpen,
  Inbox,
  MailOpen,
  ReceiptText,
} from "lucide-react";
import { Badge, Button, Separator, notify } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import {
  ActionGroup,
  PageContainer,
  PageError,
  PageHeader,
  PageLoading,
  SectionCard,
} from "@/components";
import { useFactoryTranslation } from "../../../lib";
import { useNotificationDetail } from "../application/use-notification-detail";
import type { NotificationPriority, NotificationSource } from "../domain/types";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";

export function NotificationDetailPage({ id }: { id: string }) {
  const { t, language } = useFactoryTranslation();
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
    return <PageLoading variant="form" />;
  }

  if (state.status === "notfound" || state.status === "error") {
    return (
      <PageError
        title={t("Notification not available", "الإشعار غير متاح")}
        message={state.status === "notfound" ? t(`No notification found for id ${id}.`, `لم يتم العثور على إشعار للمعرف ${id}.`) : state.error}
      />
    );
  }

  const notification = state.notification;
  const title = language === "ar" ? notification.title.ar : notification.title.en;
  const message = language === "ar" ? notification.message.ar : notification.message.en;
  const KindIcon = kindIconMap[notification.kind];
  const SourceIcon = sourceIconMap[notification.source];

  function handleDismiss() {
    notify.info(t("Notification dismissed", "تم إزالة الإشعار"));
    if (typeof window !== "undefined") {
      window.location.href = "/dashboard/notifications";
    }
  }

  return (
    <PageContainer>
      {/* The kind-derived icon ring is feature-specific, so we render a bespoke header here. */}
      <section className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-2.5">
          <div className={cn("flex size-9 shrink-0 items-center justify-center rounded-lg ring-1", kindRingClass(notification.kind))}>
            <KindIcon className="size-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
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
        <ActionGroup>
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
        </ActionGroup>
      </section>

      <SectionCard
        icon={Inbox}
        title={t("Message", "الرسالة")}
        description={t("Full notification message and source context.", "نص الإشعار كاملًا وسياق المصدر.")}
        contentClassName="space-y-4"
      >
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

        <ActionGroup align="start">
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
        </ActionGroup>
      </SectionCard>
    </PageContainer>
  );
}
