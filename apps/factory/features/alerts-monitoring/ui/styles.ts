import { AlertCircle, AlertOctagon, AlertTriangle, Calendar, Clock, FileWarning, TrendingUp } from "lucide-react";
import type { LucideIcon } from "lucide-react";
import type { AlertCategory, AlertPriority, AlertStatus } from "../domain/types";

export type CategoryTone = "warning" | "danger" | "info";

export type CategoryMeta = {
  en: string;
  ar: string;
  detailEn: string;
  detailAr: string;
  icon: LucideIcon;
  tone: CategoryTone;
};

export const categoryMeta: Record<AlertCategory, CategoryMeta> = {
  LOW_STOCK: { en: "Low stock", ar: "مخزون منخفض", detailEn: "Low stock", detailAr: "مخزون منخفض", icon: AlertTriangle, tone: "warning" },
  NEAR_EXPIRY: { en: "Near-expiry", ar: "قرب الصلاحية", detailEn: "Near-expiry batch", detailAr: "دفعة قرب الصلاحية", icon: Calendar, tone: "warning" },
  EXPIRED: { en: "Expired", ar: "منتهية الصلاحية", detailEn: "Expired batch", detailAr: "دفعة منتهية الصلاحية", icon: AlertOctagon, tone: "danger" },
  WAC_SPIKE: { en: "WAC price spike", ar: "ارتفاع سعر WAC", detailEn: "WAC price spike", detailAr: "ارتفاع سعر WAC", icon: TrendingUp, tone: "warning" },
  DELIVERY_PARTIAL_48H: { en: "Delivery partial >48h", ar: "توصيل جزئي >48س", detailEn: "Partial delivery >48h", detailAr: "توصيل جزئي >48س", icon: Clock, tone: "danger" },
  DELIVERY_EXCEPTION: { en: "Delivery exception", ar: "استثناء توصيل", detailEn: "Delivery exception", detailAr: "استثناء توصيل", icon: FileWarning, tone: "danger" },
  FINANCE_PUSH_FAILURE: { en: "Finance export failure", ar: "فشل الدفع المالي", detailEn: "Finance export failure", detailAr: "فشل الدفع المالي", icon: AlertCircle, tone: "danger" },
};

export function priorityClass(priority: AlertPriority): string {
  if (priority === "Critical") return "text-red-700 dark:text-red-400";
  if (priority === "High") return "text-yellow-800 dark:text-yellow-400";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}

export function priorityBadgeClass(priority: AlertPriority): string {
  if (priority === "Critical") return "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400";
  if (priority === "High") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  if (priority === "Low") return "border-border bg-muted text-muted-foreground";
  return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
}

export function statusBadgeClass(status: AlertStatus): string {
  if (status === "unread") return "border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400";
  if (status === "active") return "border-yellow-500/30 bg-yellow-500/10 text-yellow-800 dark:text-yellow-400";
  if (status === "snoozed") return "border-border bg-muted text-muted-foreground";
  return "border-green-500/30 bg-green-500/10 text-green-800 dark:text-green-400";
}

export function categoryIconClass(tone: CategoryTone): string {
  if (tone === "danger") return "bg-red-500/10 text-red-700 ring-red-500/20 dark:text-red-400";
  if (tone === "warning") return "bg-yellow-500/10 text-yellow-800 ring-yellow-500/20 dark:text-yellow-400";
  return "bg-blue-500/10 text-blue-700 ring-blue-500/20 dark:text-blue-400";
}

import type { FactoryTranslator } from "@/lib";

export type Translate = FactoryTranslator;

export function priorityLabel(value: AlertPriority, t: Translate): string {
  if (value === "Critical") return t("alertsMonitoring.critical");
  if (value === "High") return t("alertsMonitoring.high");
  if (value === "Low") return t("alertsMonitoring.low");
  return t("alertsMonitoring.normal");
}

export function statusLabel(value: AlertStatus, t: Translate): string {
  if (value === "unread") return t("alertsMonitoring.unread");
  if (value === "active") return t("alertsMonitoring.active");
  if (value === "resolved") return t("alertsMonitoring.resolved");
  return t("alertsMonitoring.snoozed");
}

export function categoryLabel(value: AlertCategory, isRtl: boolean): string {
  return isRtl ? categoryMeta[value].ar : categoryMeta[value].en;
}

export function detailCategoryLabel(value: AlertCategory, isRtl: boolean): string {
  return isRtl ? categoryMeta[value].detailAr : categoryMeta[value].detailEn;
}
