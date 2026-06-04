import type { FactoryNotification } from "@maharaja/api/factory";
import { notificationsApi } from "@/lib/api";
import type { NotificationRepository } from "../application/notification-service";
import type { Notification } from "../domain/types";

function severityToKind(severity?: string): Notification["kind"] {
  const s = severity?.toUpperCase();
  if (s === "CRITICAL") return "urgent";
  if (s === "HIGH") return "warning";
  if (s === "SUCCESS") return "success";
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

function severityToPriority(severity?: string): Notification["priority"] {
  const s = severity?.toUpperCase();
  if (s === "CRITICAL") return "Critical";
  if (s === "HIGH") return "High";
  if (s === "LOW") return "Low";
  return "Normal";
}

function formatTimestamp(createdAt?: string): string {
  if (!createdAt) return "";
  try {
    return new Date(createdAt).toLocaleString("en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return createdAt;
  }
}

function formatRelativeTime(createdAt?: string): string {
  if (!createdAt) return "";
  try {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const diffMin = Math.floor(diffMs / 60_000);
    if (diffMin < 60) return `${diffMin} min ago`;
    const diffH = Math.floor(diffMin / 60);
    if (diffH < 24) return `${diffH} h ago`;
    const diffD = Math.floor(diffH / 24);
    if (diffD === 1) return "Yesterday";
    return `${diffD} days ago`;
  } catch {
    return "";
  }
}

function toNotification(n: FactoryNotification): Notification {
  const title = String(n.title ?? "Notification");
  const message = String(n.message ?? "");
  return {
    id: n.id,
    kind: severityToKind(n.severity),
    source: typeToSource(n.type),
    priority: severityToPriority(n.severity),
    title: { en: title, ar: title },
    message: { en: message, ar: message },
    time: formatRelativeTime(n.createdAt),
    timestamp: formatTimestamp(n.createdAt),
    unread: !n.isRead,
    href: "/dashboard/notifications",
    category: n.type ?? "System",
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