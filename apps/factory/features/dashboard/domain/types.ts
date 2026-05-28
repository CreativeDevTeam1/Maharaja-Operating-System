import type { LucideIcon } from "lucide-react";
import type { KpiTone } from "@maharaja/ui";

export type DashboardMetric = {
  id: string;
  label: string;
  value: string;
  description: string;
  tone: KpiTone;
  icon: LucideIcon;
  delta?: {
    value: string;
    up: boolean;
  };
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

export type FactoryHealthSignal = {
  id: string;
  label: string;
  value: string;
  state: "healthy" | "warning" | "critical";
};

export type FactoryDashboardOverview = {
  metrics: DashboardMetric[];
  queue: WorkQueueItem[];
  health: FactoryHealthSignal[];
};
