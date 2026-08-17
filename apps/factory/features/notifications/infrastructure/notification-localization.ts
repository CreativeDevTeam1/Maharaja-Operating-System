import type { FactoryNotification } from "@maharaja/api/factory";
import { shortId } from "../../../lib/formatting";

export type NotificationLanguage = "en" | "ar";

type NotificationMetadata = Record<string, unknown>;

const UUID_PATTERN = /\b[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\b/gi;

/** Keep internal UUIDs out of user-facing notification copy. */
export function formatNotificationReferences(value: string): string {
  return value.replace(UUID_PATTERN, (uuid) => shortId(uuid));
}

function parseMetadata(metadataJson?: string | null): NotificationMetadata {
  if (!metadataJson) return {};
  try {
    const parsed = JSON.parse(metadataJson);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed) ? parsed as NotificationMetadata : {};
  } catch {
    return {};
  }
}

function text(metadata: NotificationMetadata, key: string): string {
  const value = metadata[key];
  return value === null || value === undefined ? "" : String(value);
}

function numberText(metadata: NotificationMetadata, key: string): string {
  const value = metadata[key];
  if (typeof value === "number" && Number.isFinite(value)) {
    return new Intl.NumberFormat("en-US", { maximumFractionDigits: 4 }).format(value);
  }
  return text(metadata, key);
}

export function formatNotificationType(type?: string | null, language: NotificationLanguage = "en"): string {
  const value = type ?? "system";
  if (language !== "ar") return value;

  const key = value.toLowerCase();
  if (key === "goods_receipt_recorded") return "استلام بضائع";
  if (key === "wac_spike_detected") return "ارتفاع مفاجئ في التكلفة";
  if (key === "low_stock_detected") return "مخزون منخفض";
  if (key === "expiry_soon") return "قرب انتهاء الصلاحية";
  if (key === "inventory_batches_expired") return "دفعات منتهية الصلاحية";
  if (key.includes("finance") || key.includes("document") || key.includes("export")) return "المستندات والمالية";
  if (key.includes("approval")) return "الاعتمادات";
  if (key.includes("inventory") || key.includes("stock") || key.includes("receipt")) return "المخزون";
  if (key.includes("alert") || key.includes("expir") || key.includes("low")) return "التنبيهات";
  return "النظام";
}

export function formatRelativeTime(createdAt: string | undefined, language: NotificationLanguage): string {
  if (!createdAt) return "";

  try {
    const diffMs = Date.now() - new Date(createdAt).getTime();
    const diffMin = Math.max(0, Math.floor(diffMs / 60_000));

    if (language === "ar") {
      if (diffMin < 1) return "الآن";
      if (diffMin < 60) return `منذ ${diffMin} د`;
      const diffH = Math.floor(diffMin / 60);
      if (diffH < 24) return `منذ ${diffH} س`;
      const diffD = Math.floor(diffH / 24);
      if (diffD === 1) return "أمس";
      return `منذ ${diffD} يوم`;
    }

    if (diffMin < 1) return "Just now";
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

export function formatTimestamp(createdAt: string | undefined, language: NotificationLanguage): string {
  if (!createdAt) return "";

  try {
    return new Date(createdAt).toLocaleString(language === "ar" ? "ar-EG" : "en-GB", {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
      timeZone: "Africa/Cairo",
    });
  } catch {
    return createdAt;
  }
}

export function notificationTitle(notification: FactoryNotification, language: NotificationLanguage): string {
  const title = language === "ar"
    ? notification.titleAr || notification.titleEn || "إشعار"
    : notification.titleEn || notification.titleAr || "Notification";
  return formatNotificationReferences(title);
}

export function notificationMessage(notification: FactoryNotification, language: NotificationLanguage): string | undefined {
  const message = language !== "ar"
    ? notification.messageEn || notification.messageAr || undefined
    : notification.messageAr || arabicMessageFallback(notification) || notification.messageEn || undefined;
  return message ? formatNotificationReferences(message) : undefined;
}

function arabicMessageFallback(notification: FactoryNotification): string | undefined {
  const metadata = parseMetadata(notification.metadataJson);
  const type = notification.type?.toLowerCase();

  if (type === "goods_receipt_recorded") {
    const invoiceNumber = text(metadata, "InvoiceNumber");
    return invoiceNumber ? `تم تسجيل فاتورة الشراء ${invoiceNumber}.` : "تم تسجيل استلام بضائع.";
  }

  if (type === "wac_spike_detected") {
    const skuCode = text(metadata, "SkuCode");
    const spike = numberText(metadata, "SpikePercentage");
    return skuCode && spike
      ? `زادت تكلفة الصنف ${skuCode} بنسبة ${spike}%.`
      : "تم رصد ارتفاع مفاجئ في التكلفة.";
  }

  if (type === "low_stock_detected") {
    const skuCode = text(metadata, "SkuCode");
    const currentStock = numberText(metadata, "CurrentStock");
    const reorderLevel = numberText(metadata, "ReorderLevel");
    return skuCode && currentStock && reorderLevel
      ? `رصيد الصنف ${skuCode} هو ${currentStock} جم، أقل من حد إعادة الطلب ${reorderLevel} جم.`
      : "انخفض المخزون تحت حد إعادة الطلب.";
  }

  if (type === "expiry_soon") {
    const skuId = text(metadata, "SkuId");
    const remainingQty = numberText(metadata, "RemainingQtyG");
    const days = numberText(metadata, "DaysUntilExpiry");
    const expiryDate = text(metadata, "ExpiryDate");
    return skuId && remainingQty && days && expiryDate
      ? `دفعة للصنف ${skuId} بها ${remainingQty} جم متبقية وتنتهي خلال ${days} يوم في ${expiryDate}.`
      : "توجد دفعة مخزون تقترب من انتهاء الصلاحية.";
  }

  if (type === "inventory_batches_expired") {
    const batchCount = numberText(metadata, "BatchCount");
    const valueAtRisk = numberText(metadata, "ValueAtRiskEgp");
    return batchCount && valueAtRisk
      ? `انتهت صلاحية ${batchCount} دفعة؛ قيمة ${valueAtRisk} جنيه بانتظار الشطب عبر تسوية انتهاء الصلاحية.`
      : "توجد دفعات مخزون منتهية الصلاحية بانتظار الشطب.";
  }

  return undefined;
}
