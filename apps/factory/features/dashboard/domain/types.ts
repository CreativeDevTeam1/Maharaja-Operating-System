import type { LucideIcon } from "lucide-react";
import type { KpiTone, KpiTrend } from "@maharaja/ui";

export type DashboardMetric = {
  id: string;
  label: string;
  value: string;
  description: string;
  tone: KpiTone;
  icon: LucideIcon;
  trend?: KpiTrend;
};

export type WorkQueueItem = {
  id: string;
  reference: string;
  title: string;
  source: string;
  age: string;
  priority: "high" | "medium" | "low";
  status: "approved" | "pending" | "exception";
  href: string;
};

export type FactoryDashboardOverview = {
  metrics: DashboardMetric[];
  queue: WorkQueueItem[];
};
