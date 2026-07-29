import type { FactoryNotification } from "@maharaja/api/factory";
import { notificationsApi } from "@/lib/api";
import type { NotificationRepository } from "../application/notification-service";
import type { Notification } from "../domain/types";
import {
  formatNotificationType,
  formatRelativeTime,
  formatTimestamp,
  notificationMessage,
} from "./notification-localization";

function priorityToKind(priority?: string): Notification["kind"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "urgent";
  if (p === "high" || p === "medium") return "warning";
  return "info";
}

function typeToSource(type?: string): Notification["source"] {
  if (!type) return "System";
  const lower = type.toLowerCase();
  if (lower.includes("inventory") || lower.includes("stock") || lower.includes("receipt")) return "Inventory";
  if (lower.includes("alert") || lower.includes("expir") || lower.includes("low")) return "Alerts";
  if (lower.includes("document") || lower.includes("finance") || lower.includes("export")) return "Documents";
  if (lower.includes("approval") || lower.includes("dispatch") || lower.includes("adjustment") || lower.includes("consumption")) return "Approvals";
  return "System";
}

function toPriority(priority?: string): Notification["priority"] {
  const p = priority?.toLowerCase();
  if (p === "urgent" || p === "critical") return "Critical";
  if (p === "high" || p === "medium") return "High";
  if (p === "low") return "Low";
  return "Normal";
}

function toNotification(n: FactoryNotification): Notification {
  return {
    id: n.id,
    kind: priorityToKind(n.priority),
    source: typeToSource(n.type),
    priority: toPriority(n.priority),
    title: { en: n.titleEn || n.titleAr || "Notification", ar: n.titleAr || n.titleEn || "إشعار" },
    message: { en: n.messageEn ?? "", ar: notificationMessage(n, "ar") ?? "" },
    time: {
      en: formatRelativeTime(n.createdAt, "en"),
      ar: formatRelativeTime(n.createdAt, "ar"),
    },
    timestamp: {
      en: formatTimestamp(n.createdAt, "en"),
      ar: formatTimestamp(n.createdAt, "ar"),
    },
    createdAt: n.createdAt,
    unread: !n.isRead,
    href: "/dashboard/notifications",
    category: {
      en: formatNotificationType(n.type, "en"),
      ar: formatNotificationType(n.type, "ar"),
    },
  };
}

export class ApiNotificationRepository implements NotificationRepository {
  async list() {
    const items = await notificationsApi.recent(50);
    return items.map(toNotification);
  }

  async getById(id: string) {
    const items = await notificationsApi.recent(50);
    const found = items.find((n) => n.id === id);
    return found ? toNotification(found) : null;
  }
}
