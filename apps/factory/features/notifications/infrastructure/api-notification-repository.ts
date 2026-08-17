import type { FactoryNotification } from "@maharaja/api/factory";
import { notificationsApi } from "@/lib/api";
import type { NotificationRepository } from "../application/notification-service";
import type { Notification } from "../domain/types";
import {
  formatNotificationType,
  formatRelativeTime,
  formatTimestamp,
  notificationMessage,
  notificationTitle,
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
  // Order matters: "submitted" approval requests (kitchen/branch/adjustment/consumption)
  // must be checked before the broader inventory/alert buckets below, since e.g.
  // "inventory_adjustment_submitted" would otherwise match the Inventory bucket first.
  if (lower.includes("approval") || lower.includes("dispatch") || lower.endsWith("_submitted")) return "Approvals";
  if (lower.includes("alert") || lower.includes("expir") || lower.includes("low_stock") || lower === "stock.low" || lower.includes("wac_spike")) return "Alerts";
  if (lower.includes("inventory") || lower.includes("stock") || lower.includes("receipt")) return "Inventory";
  if (lower.includes("document") || lower.includes("finance") || lower.includes("export")) return "Documents";
  return "System";
}

function notificationHref(type: string, requestId: string | null | undefined): string {
  const normalized = type.toLowerCase();
  if (requestId && normalized.includes("submitted")) {
    return `/dashboard/general-manager/approvals?approval=${encodeURIComponent(requestId)}`;
  }
  if (requestId && normalized === "goods_receipt_recorded") {
    return `/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(requestId)}`;
  }
  if (requestId && normalized === "production.finalized") {
    return `/dashboard/production/batches/${encodeURIComponent(requestId)}`;
  }
  if (normalized === "low_stock_detected" || normalized === "stock.low") return "/dashboard/inventory/new-goods-receipt";
  if (normalized === "wac_spike_detected") return "/dashboard/inventory/goods-receipts";
  if (normalized === "expiry_soon") return "/dashboard/inventory";
  if (normalized === "inventory_batches_expired") return "/dashboard/inventory/inventory-adjustment";
  if (normalized === "approval.queue") return "/dashboard/inventory/branch-direct-distribution-queue";
  if (normalized.includes("approval")) return "/dashboard/general-manager/approvals";
  return "/dashboard/notifications";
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
    title: { en: notificationTitle(n, "en"), ar: notificationTitle(n, "ar") },
    message: { en: notificationMessage(n, "en") ?? "", ar: notificationMessage(n, "ar") ?? "" },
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
    href: notificationHref(n.type, n.sourceEventId),
    type: n.type,
    requestId: n.sourceEventId,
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
