"use client";

import * as React from "react";
import { ArrowUpRight, BadgeAlert, BellOff, BookOpen, MailOpen, ReceiptText } from "lucide-react";
import { Badge, Button, Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";

type LanguageCode = "en" | "ar";

export function NotificationDetail({
  notification,
  language,
  onMarkRead,
  onDismiss,
  t,
  priorityLabel,
  sourceLabel,
}: {
  notification: Notification | undefined;
  language: LanguageCode;
  onMarkRead(id: string): void;
  onDismiss(id: string): void;
  t: (en: string, ar: string) => string;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
}) {
  if (!notification) {
    return (
      <Card className="xl:sticky xl:top-20">
        <CardContent className="p-6 text-center text-xs text-muted-foreground">
          {t("Select a notification to see details.", "اختر إشعارًا لعرض التفاصيل.")}
        </CardContent>
      </Card>
    );
  }

  const title = language === "ar" ? notification.title.ar : notification.title.en;
  const message = language === "ar" ? notification.message.ar : notification.message.en;
  const KindIcon = kindIconMap[notification.kind];
  const SourceIcon = sourceIconMap[notification.source];

  return (
    <Card className="xl:sticky xl:top-20">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div className="min-w-0">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <span className={cn("flex size-7 shrink-0 items-center justify-center rounded-md ring-1", kindRingClass(notification.kind))}>
                <KindIcon className="size-3.5" />
              </span>
              <span className="truncate">{title}</span>
            </CardTitle>
            <CardDescription className="mt-1 text-xs">
              <span className="font-mono font-semibold">{notification.id}</span> · {notification.timestamp}
            </CardDescription>
          </div>
          <Badge variant="outline" className={cn("h-5 text-[10px]", priorityBadgeClass(notification.priority))}>
            {priorityLabel(notification.priority)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        <div className="rounded-md border border-border bg-muted/30 p-3">
          <p className="text-xs text-muted-foreground">{t("Message", "الرسالة")}</p>
          <p className="mt-1 text-sm text-foreground">{message}</p>
        </div>

        <div className="grid gap-2.5 sm:grid-cols-2">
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

        <Separator className="my-1" />

        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Button className="gap-1.5" asChild>
            <a href={notification.href} onClick={() => onMarkRead(notification.id)}>
              <ArrowUpRight className="size-3.5" />
              {t("View", "عرض")}
            </a>
          </Button>
          <Button variant="outline" className="gap-1.5" disabled={!notification.unread} onClick={() => onMarkRead(notification.id)}>
            <MailOpen className="size-3.5" />
            {t("Mark as read", "تعليم كمقروء")}
          </Button>
          {notification.source === "Alerts" ? (
            <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
              <a href="/dashboard/inventory/alerts-monitoring">
                <BadgeAlert className="size-3.5" />
                {t("Open Alerts & Monitoring", "فتح التنبيهات والمراقبة")}
              </a>
            </Button>
          ) : null}
          {notification.source === "Documents" ? (
            <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
              <a href="/dashboard/inventory/documents-finance-status">
                <ReceiptText className="size-3.5" />
                {t("Open Documents & Finance", "فتح المستندات والمالية")}
              </a>
            </Button>
          ) : null}
          {notification.source === "Inventory" ? (
            <Button variant="outline" className="gap-1.5 sm:col-span-2" asChild>
              <a href="/dashboard/inventory">
                <BookOpen className="size-3.5" />
                {t("Open Inventory Workspace", "فتح مساحة عمل المخزون")}
              </a>
            </Button>
          ) : null}
          <Button variant="outline" className="gap-1.5 sm:col-span-2" onClick={() => onDismiss(notification.id)}>
            <BellOff className="size-3.5" />
            {t("Dismiss", "إزالة")}
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
