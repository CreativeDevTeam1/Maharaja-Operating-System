"use client";

import * as React from "react";
import {
  ArrowUpRight,
  BadgeAlert,
  BellOff,
  BookOpen,
  Clock3,
  Layers3,
  MailOpen,
  ReceiptText,
} from "lucide-react";
import {
  Badge,
  Button,
  NotificationDrawerContent,
  Sheet,
} from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { shortId, type FactoryTranslator } from "@/lib";
import type { Notification, NotificationPriority, NotificationSource } from "../domain/types";
import { kindIconMap, kindRingClass, priorityBadgeClass, sourceIconMap } from "./styles";

type LocalizedText = string | { en: string; ar: string };

function localized(value: LocalizedText | undefined, language: "en" | "ar"): string {
  if (!value) return "";
  return typeof value === "string" ? value : value[language] || value.en;
}

export function NotificationDetailSheet({
  notification,
  open,
  language,
  t,
  priorityLabel,
  sourceLabel,
  returnFocusRef,
  onOpenChange,
  onDismiss,
}: {
  notification: Notification | null;
  open: boolean;
  language: "en" | "ar";
  t: FactoryTranslator;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  onOpenChange(open: boolean): void;
  onDismiss(notification: Notification): void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {notification ? (
        <NotificationSheetContent
          notification={notification}
          language={language}
          t={t}
          priorityLabel={priorityLabel}
          sourceLabel={sourceLabel}
          returnFocusRef={returnFocusRef}
          onDismiss={onDismiss}
        />
      ) : null}
    </Sheet>
  );
}

function NotificationSheetContent({
  notification,
  language,
  t,
  priorityLabel,
  sourceLabel,
  returnFocusRef,
  onDismiss,
}: {
  notification: Notification;
  language: "en" | "ar";
  t: FactoryTranslator;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  onDismiss(notification: Notification): void;
}) {
  const title = language === "ar" ? notification.title.ar : notification.title.en;
  const message = language === "ar" ? notification.message.ar : notification.message.en;
  const timestamp = localized(notification.timestamp, language);
  const category = localized(notification.category, language);
  const KindIcon = kindIconMap[notification.kind];
  const SourceIcon = sourceIconMap[notification.source];
  const primaryAction = getPrimaryAction(notification, t);

  return (
    <NotificationDrawerContent
      icon={KindIcon}
      iconClassName={kindRingClass(notification.kind)}
      eyebrow={t("Notification details", "تفاصيل الإشعار")}
      title={title}
      description={
        <>
          <span dir="ltr">{shortId(notification.id)}</span>
          <span aria-hidden>·</span>
          <time>{timestamp}</time>
        </>
      }
      status={
        <div className="flex flex-wrap items-center gap-2" aria-label={t("Notification status", "حالة الإشعار")}>
          <Badge variant="outline" className={cn("h-6 text-[10px]", priorityBadgeClass(notification.priority))}>
            {priorityLabel(notification.priority)}
          </Badge>
          <Badge variant="outline" className="h-6 gap-1.5 text-[10px] text-muted-foreground">
            <MailOpen className="size-3" />
            {notification.unread ? t("notifications.unread") : t("notifications.read")}
          </Badge>
        </div>
      }
      messageLabel={t("notifications.message")}
      message={message}
      contextTitle={t("Notification context", "سياق الإشعار")}
      contextDescription={t("Source, classification, and delivery details.", "تفاصيل المصدر والتصنيف والتسليم.")}
      contextItems={[
        { icon: SourceIcon, label: t("notifications.source"), value: sourceLabel(notification.source) },
        { icon: Layers3, label: t("notifications.category"), value: category || "—" },
        { icon: Clock3, label: t("notifications.time"), value: timestamp, mono: true },
        {
          icon: MailOpen,
          label: t("notifications.readState"),
          value: notification.unread ? t("notifications.unread") : t("notifications.read"),
        },
      ]}
      primaryAction={
        <Button size="default" asChild data-notification-cta="primary">
          <a href={primaryAction.href}>
            <primaryAction.Icon className="size-4" />
            {primaryAction.label}
          </a>
        </Button>
      }
      secondaryAction={
        <Button
          variant="outline"
          size="default"
          onClick={() => onDismiss(notification)}
          data-notification-cta="dismiss"
        >
          <BellOff className="size-4" />
          {t("notifications.dismiss")}
        </Button>
      }
      onCloseAutoFocus={(event) => {
        const trigger = returnFocusRef.current;
        if (!trigger?.isConnected) return;
        event.preventDefault();
        trigger.focus();
      }}
    />
  );
}

function getPrimaryAction(notification: Notification, t: FactoryTranslator) {
  if (notification.source === "Alerts") {
    return {
      href: "/dashboard/inventory/alerts-monitoring",
      label: t("notifications.openAlertsMonitoring"),
      Icon: BadgeAlert,
    };
  }
  if (notification.source === "Documents") {
    return {
      href: "/dashboard/inventory/documents-finance-status",
      label: t("notifications.openFinanceExportStatus"),
      Icon: ReceiptText,
    };
  }
  if (notification.source === "Inventory") {
    return {
      href: "/dashboard/inventory",
      label: t("notifications.openInventoryWorkspace"),
      Icon: BookOpen,
    };
  }
  return {
    href: notification.href,
    label: t("notifications.openLinkedRecord"),
    Icon: ArrowUpRight,
  };
}
