import type { Notification, NotificationPriority, NotificationSource, NotificationsSummary } from "./types";

export type NotificationTab = "all" | "unread" | "alerts" | "operations" | "approvals" | "documents" | "system";

export type NotificationFilters = {
  tab: NotificationTab;
  priority: NotificationPriority | "all";
};

const TAB_TO_SOURCE: Record<Exclude<NotificationTab, "all" | "unread">, NotificationSource> = {
  alerts: "Alerts",
  operations: "Inventory",
  approvals: "Approvals",
  documents: "Documents",
  system: "System",
};

export function filterNotifications(rows: Notification[], filters: NotificationFilters): Notification[] {
  return rows.filter((row) => {
    if (filters.tab === "unread" && !row.unread) return false;
    if (filters.tab !== "all" && filters.tab !== "unread") {
      if (row.source !== TAB_TO_SOURCE[filters.tab]) return false;
    }
    if (filters.priority !== "all" && row.priority !== filters.priority) return false;
    return true;
  });
}

function parseNotificationDate(row: Notification): Date | null {
  if (row.createdAt) {
    const date = new Date(row.createdAt);
    if (!Number.isNaN(date.getTime())) return date;
  }

  const timestamp = typeof row.timestamp === "string" ? row.timestamp : row.timestamp.en;
  const match = /^(\d{2})\/(\d{2})\/(\d{4})/.exec(timestamp);
  if (!match) return null;
  const [, day, month, year] = match;
  return new Date(Number(year), Number(month) - 1, Number(day));
}

export function isToday(row: Notification): boolean {
  const date = parseNotificationDate(row);
  if (!date) return false;
  const now = new Date();
  return date.toDateString() === now.toDateString();
}

export function isThisWeek(row: Notification): boolean {
  const date = parseNotificationDate(row);
  if (!date) return false;
  const now = new Date();
  const diffDays = (now.getTime() - date.getTime()) / (1000 * 60 * 60 * 24);
  return diffDays >= 0 && diffDays < 7;
}

export function summarize(rows: Notification[]): NotificationsSummary {
  return {
    unreadCount: rows.filter((r) => r.unread).length,
    urgentCount: rows.filter((r) => r.unread && (r.kind === "urgent" || r.priority === "Critical")).length,
    todayCount: rows.filter((r) => isToday(r)).length,
    weekCount: rows.filter((r) => isThisWeek(r)).length,
  };
}
