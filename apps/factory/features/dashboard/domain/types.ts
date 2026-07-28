import type { LucideIcon } from "lucide-react";
import type { KpiTone, KpiTrend } from "@maharaja/ui";

export type DashboardMetric = {
  id: string;
  /** Catalogue keys — the label and description are resolved at render time. */
  labelKey: string;
  value: string;
  descriptionKey: string;
  descriptionParams?: Record<string, string | number>;
  tone: KpiTone;
  icon: LucideIcon;
  trend?: KpiTrend;
};

export type WorkQueueItem = {
  id: string;
  reference: string;
  /** Document number plus a translated reason code; falls back to the reference. */
  title: string;
  /** Catalogue key for the request type — resolved at render. */
  sourceKey: string;
  /** Catalogue key for the adjustment reason, when the row carries one. */
  reasonKey?: string | null;
  ageMinutes: number;
  priority: "high" | "medium" | "low";
  status: "approved" | "pending" | "exception";
  href: string;
};

export type FactoryDashboardOverview = {
  metrics: DashboardMetric[];
  queue: WorkQueueItem[];
};
