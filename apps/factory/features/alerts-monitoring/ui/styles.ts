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
  if (priority === "Critical") return "text-danger-foreground dark:text-danger-foreground";
  if (priority === "High") return "text-warning-foreground dark:text-warning-foreground";
  if (priority === "Low") return "text-muted-foreground";
  return "text-foreground";
}

export function priorityBadgeClass(priority: AlertPriority): string {
  if (priority === "Critical") return "border-danger/30 bg-danger/10 text-danger-foreground dark:text-danger-foreground";
  if (priority === "High") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (priority === "Low") return "border-border bg-muted text-muted-foreground";
  return "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground";
}

export function statusBadgeClass(status: AlertStatus): string {
  if (status === "unread") return "border-info/30 bg-info/10 text-info-foreground dark:text-info-foreground";
  if (status === "active") return "border-warning/30 bg-warning/10 text-warning-foreground dark:text-warning-foreground";
  if (status === "snoozed") return "border-border bg-muted text-muted-foreground";
  return "border-success/30 bg-success/10 text-success-foreground dark:text-success-foreground";
}

export function categoryIconClass(tone: CategoryTone): string {
  if (tone === "danger") return "bg-danger/10 text-danger-foreground ring-danger/20 dark:text-danger-foreground";
  if (tone === "warning") return "bg-warning/10 text-warning-foreground ring-warning/20 dark:text-warning-foreground";
  return "bg-info/10 text-info-foreground ring-info/20 dark:text-info-foreground";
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

/** Localized name of the module a linked record belongs to. */
export function moduleLabel(value: string, t: Translate): string {
  const map: Record<string, string> = {
    SKUs: t("alertsMonitoring.skus"),
    "Kitchen Dispatch Queue": t("alertsMonitoring.kitchenDispatchQueue"),
    "Inventory Adjustment": t("alertsMonitoring.inventoryAdjustment"),
    "Goods Receipts": t("alertsMonitoring.goodsReceipts"),
    "Branch Direct Distribution": t("alertsMonitoring.branchDirectDistribution"),
  };
  return map[value] ?? value;
}
