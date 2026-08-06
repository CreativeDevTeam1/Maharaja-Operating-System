export type NotificationKind = "info" | "success" | "warning" | "urgent";

export type NotificationSource = "Inventory" | "Alerts" | "Documents" | "Approvals" | "System";

export type NotificationPriority = "Critical" | "High" | "Normal" | "Low";

export type Bilingual = { en: string; ar: string };

export type Notification = {
  id: string;
  kind: NotificationKind;
  source: NotificationSource;
  priority: NotificationPriority;
  title: Bilingual;
  message: Bilingual;
  time: string | Bilingual;
  timestamp: string | Bilingual;
  createdAt?: string;
  unread: boolean;
  href: string;
  category?: string | Bilingual;
  type?: string;
  requestId?: string | null;
};

export type NotificationsSummary = {
  unreadCount: number;
  urgentCount: number;
  todayCount: number;
  weekCount: number;
};
