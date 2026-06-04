import type { FactoryNotification } from "@maharaja/api/factory";
import { notificationsApi } from "../../../lib/api";
import type { NotificationRepository } from "../application/notification-service";
import type {
  Notification,
  NotificationKind,
  NotificationPriority,
  NotificationSource,
} from "../domain/types";

function mapKind(severity?: string, type?: string): NotificationKind {
  const value = `${severity ?? ""} ${type ?? ""}`.toLowerCase();
  if (value.includes("critical") || value.includes("error") || value.includes("fail") || value.includes("urgent")) return "urgent";
  if (value.includes("warn") || value.includes("high") || value.includes("expir") || value.includes("low")) return "warning";
  if (value.includes("success") || value.includes("approved") || value.includes("complete")) return "success";
  return "info";
}

function mapSource(type?: string): NotificationSource {
  const value = (type ?? "").toLowerCase();
  if (value.includes("approval") || value.includes("approve")) return "Approvals";
  if (value.includes("alert") || value.includes("stock") || value.includes("expir")) return "Alerts";
  if (value.includes("document") || value.includes("invoice") || value.includes("finance")) return "Documents";
  if (value.includes("receipt") || value.includes("dispatch") || value.includes("inventory")) return "Inventory";
  return "System";
}

function mapPriority(severity?: string): NotificationPriority {
  const value = (severity ?? "").toLowerCase();
  if (value.includes("critical")) return "Critical";
  if (value.includes("high") || value.includes("warn")) return "High";
  if (value.includes("low")) return "Low";
  return "Normal";
}

function relativeTime(iso?: string): string {
  if (!iso) return "";
  const then = new Date(iso).getTime();
  if (!Number.isFinite(then)) return "";
  const minutes = Math.max(0, Math.round((Date.now() - then) / 60000));
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.floor(hours / 24);
  return days === 1 ? "Yesterday" : `${days} days ago`;
}

function timestampLabel(iso?: string): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleString("en-GB", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function toNotification(dto: FactoryNotification): Notification {
  const title = dto.title ?? "Notification";
  const message = dto.message ?? "";
  return {
    id: dto.id,
    kind: mapKind(dto.severity, dto.type),
    source: mapSource(dto.type),
    priority: mapPriority(dto.severity),
    title: { en: title, ar: title },
    message: { en: message, ar: message },
    time: relativeTime(dto.createdAt),
    timestamp: timestampLabel(dto.createdAt),
    unread: dto.isRead === undefined ? true : !dto.isRead,
    href: `/dashboard/notifications/${dto.id}`,
    category: dto.type,
  };
}

export class ApiNotificationRepository implements NotificationRepository {
  async list(): Promise<Notification[]> {
    const rows = await notificationsApi.recent(50);
    return rows.map(toNotification);
  }

  async getById(id: string): Promise<Notification | null> {
    const rows = await notificationsApi.recent(50);
    const found = rows.find((row) => row.id === id);
    return found ? toNotification(found) : null;
  }
}
