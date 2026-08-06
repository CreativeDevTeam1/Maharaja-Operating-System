"use client";

import * as React from "react";
import {
  ArrowUpRight,
  BadgeAlert,
  BookOpen,
  Clock3,
  Layers3,
  MailOpen,
  PackagePlus,
  ReceiptText,
  X,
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
  role,
  priorityLabel,
  sourceLabel,
  returnFocusRef,
  onOpenChange,
  onClose,
}: {
  notification: Notification | null;
  open: boolean;
  language: "en" | "ar";
  t: FactoryTranslator;
  role?: string;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  onOpenChange(open: boolean): void;
  onClose(): void;
}) {
  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      {notification ? (
        <NotificationSheetContent
          notification={notification}
          language={language}
          t={t}
          role={role}
          priorityLabel={priorityLabel}
          sourceLabel={sourceLabel}
          returnFocusRef={returnFocusRef}
          onClose={onClose}
        />
      ) : null}
    </Sheet>
  );
}

function NotificationSheetContent({
  notification,
  language,
  t,
  role,
  priorityLabel,
  sourceLabel,
  returnFocusRef,
  onClose,
}: {
  notification: Notification;
  language: "en" | "ar";
  t: FactoryTranslator;
  role?: string;
  priorityLabel(value: NotificationPriority): string;
  sourceLabel(value: NotificationSource): string;
  returnFocusRef: React.RefObject<HTMLButtonElement | null>;
  onClose(): void;
}) {
  const title = language === "ar" ? notification.title.ar : notification.title.en;
  const message = language === "ar" ? notification.message.ar : notification.message.en;
  const timestamp = localized(notification.timestamp, language);
  const category = localized(notification.category, language);
  const KindIcon = kindIconMap[notification.kind];
  const SourceIcon = sourceIconMap[notification.source];
  const primaryAction = getPrimaryAction(notification, t, role);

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
      contextDescription={notification.source === "Alerts"
        ? t(
            "Reading clears the notification badge. Handle the linked issue to clear the operational alert.",
            "تؤدي القراءة إلى مسح شارة الإشعار. عالج المشكلة المرتبطة لإغلاق التنبيه التشغيلي.",
          )
        : t("Source, classification, and delivery details.", "تفاصيل المصدر والتصنيف والتسليم.")}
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
        primaryAction ? <Button size="default" asChild data-notification-cta="primary">
          <a href={primaryAction.href}>
            <primaryAction.Icon className="size-4" />
            {primaryAction.label}
          </a>
        </Button> : null
      }
      secondaryAction={
        <Button
          variant="outline"
          size="default"
          onClick={onClose}
          data-notification-cta="close"
        >
          <X className="size-4" />
          {t("Close", "إغلاق")}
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

function getPrimaryAction(notification: Notification, t: FactoryTranslator, role?: string) {
  const type = notification.type?.toLowerCase() ?? "";
  if (type.includes("low_stock") || type === "stock.low") {
    return {
      href: "/dashboard/inventory/new-goods-receipt",
      label: t("Replenish stock", "إعادة تزويد المخزون"),
      Icon: PackagePlus,
    };
  }
  if (type === "goods_receipt_recorded") {
    return {
      href: notification.href,
      label: t("Open goods receipt", "فتح استلام البضائع"),
      Icon: ReceiptText,
    };
  }
  if (type === "wac_spike_detected") {
    return {
      href: notification.href,
      label: t("Review goods receipts", "مراجعة استلامات البضائع"),
      Icon: ReceiptText,
    };
  }
  if (type === "expiry_soon") {
    return {
      href: notification.href,
      label: t("Review expiring inventory", "مراجعة المخزون القريب من الانتهاء"),
      Icon: BadgeAlert,
    };
  }
  if (type === "inventory_batches_expired") {
    return {
      href: notification.href,
      label: t("Record expiry adjustment", "تسجيل تسوية انتهاء الصلاحية"),
      Icon: BadgeAlert,
    };
  }
  if (type === "production.finalized") {
    return {
      href: notification.href,
      label: t("Open production batch", "فتح دفعة الإنتاج"),
      Icon: BookOpen,
    };
  }
  if (type === "approval.queue") {
    return {
      href: notification.href,
      label: t("Open branch distribution", "فتح توزيع الفروع"),
      Icon: ArrowUpRight,
    };
  }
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
  if (notification.source === "Approvals" && notification.type === "kitchen_request_submitted" && role === "inventory_manager") {
    return {
      href: notification.requestId
        ? `/dashboard/kitchen/requests?request=${encodeURIComponent(notification.requestId)}`
        : "/dashboard/kitchen/requests",
      label: t("notifications.openLinkedRecord"),
      Icon: ArrowUpRight,
    };
  }
  if (notification.href === "/dashboard/notifications") return null;
  return {
    href: notification.href,
    label: t("notifications.openLinkedRecord"),
    Icon: ArrowUpRight,
  };
}
