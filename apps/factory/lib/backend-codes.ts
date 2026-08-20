import type { FactoryTranslator } from "./use-factory-translation";

/**
 * Backend request summaries are composed English sentences, e.g.
 * `"Inventory adjustment: ADJ-2026-00002 / COUNT_VARIANCE"`.
 *
 * Printing them verbatim leaves English rows on Arabic screens, so screens pull
 * the document number and the reason code out of the sentence and rebuild the
 * label from the catalogue instead.
 */

export const reasonCodeKeys: Record<string, string> = {
  SPOILAGE: "reasonCode.spoilage",
  COUNT_VARIANCE: "reasonCode.countVariance",
  EXPIRY: "reasonCode.expiry",
  THEFT: "reasonCode.theft",
  OTHER: "reasonCode.other",
};

/**
 * Every workflow status the backend emits, in one place.
 *
 * The lifecycle constants live on the API side (`KitchenRequest.Statuses` /
 * `BranchRequest.Statuses`); batch and voucher states share the same catalogue.
 * Screens that keep a private, partial copy silently collapse the states they
 * forgot — a `CLOSED` request rendering as a draft is what this map prevents.
 */
export const workflowStatusKeys: Record<string, string> = {
  DRAFT: "workflowStatus.draft",
  SUBMITTED: "workflowStatus.submitted",
  APPROVED_FULL: "workflowStatus.approvedFull",
  APPROVED_PARTIAL: "workflowStatus.approvedPartial",
  APPROVED: "workflowStatus.approved",
  REJECTED: "workflowStatus.rejected",
  DISPATCHED: "workflowStatus.dispatched",
  RECEIVED: "workflowStatus.received",
  CLOSED: "workflowStatus.closed",
  DISCREPANCY_REVIEW: "workflowStatus.discrepancyReview",
  PENDING: "workflowStatus.pending",
  VOIDED: "workflowStatus.voided",
  ACTIVE: "workflowStatus.active",
  EXPIRED: "workflowStatus.expired",
  DEPLETED: "workflowStatus.depleted",
};

/** Catalogue key for a backend workflow status, or null when unrecognized. */
export function workflowStatusKey(value: string | null | undefined): string | null {
  if (!value) return null;
  return workflowStatusKeys[value.trim().toUpperCase().replaceAll(" ", "_")] ?? null;
}

/** Arabic labels for short values returned by the API or seeded demo data. */
const backendValueLabels: Record<string, string> = {
  DRAFT: "مسودة",
  POSTED: "مُرحّل",
  PAID: "مدفوع",
  "PARTIALLY PAID": "مدفوع جزئياً",
  OVERDUE: "متأخر",
  OPEN: "مفتوح",
  CLOSED: "مغلق",
  RECONCILED: "متطابق",
  "OPEN BALANCE": "رصيد مفتوح",
  VARIANCE: "اختلاف",
  PUSHED: "تم الترحيل",
  PENDING: "قيد الانتظار",
  FAILED: "فشل",
  SUCCESS: "نجح",
  "NOT APPLICABLE": "لا ينطبق",
  APPROVED: "معتمد",
  REJECTED: "مرفوض",
  ESCALATED: "مُصعّد",
  DISPATCHED: "تم الصرف وبانتظار الاستلام",
  RECEIVED: "تم الاستلام",
  CANCELLED: "ملغاة",
  ACTIVE: "نشط",
  EXPIRED: "منتهي الصلاحية",
  DEPLETED: "مستهلك بالكامل",
  FACTORY: "مصنع",
  KITCHEN: "مطبخ",
  BRANCH: "فرع",
  VIRTUAL: "افتراضي",
  INVENTORY: "المخزون",
  "MAIN KITCHEN": "المطبخ الرئيسي",
  SPICES: "التوابل",
  WAREHOUSE: "المخزن",
  "FINANCE EXPORT": "الترحيل المالي",
  DELIVERY: "التسليم",
  PRODUCTION: "الإنتاج",
  APPROVALS: "الموافقات",
  "INVENTORY MANAGER": "مدير المخزون",
  "KITCHEN MANAGER": "مدير المطبخ",
  "MAIN KITCHEN MANAGER": "مدير المطبخ الرئيسي",
  "SPICES KITCHEN MANAGER": "مدير مطبخ التوابل",
  "GENERAL MANAGER": "المدير العام",
  "FACTORY ADMIN": "مسؤول النظام",
  "ACTION REQUIRED": "يحتاج إلى إجراء",
  "WAITING RECEIVER NOTE": "بانتظار ملاحظة المستلم",
  "TECHNICAL RETRY REQUIRED": "يحتاج إلى إعادة محاولة تقنية",
  ESCALATE: "يحتاج إلى تصعيد",
  "DIRECT DISTRIBUTION": "توزيع مباشر",
  GOODS_RECEIPT: "استلام بضاعة",
  KITCHEN_DISPATCH: "صرف للمطبخ",
  BRANCH_DISPATCH: "صرف للفرع",
  EMPLOYEE_CONSUMPTION: "استهلاك الموظفين",
  ADJUSTMENT: "تسوية مخزون",
  PURCHASEINVOICE: "فاتورة شراء",
  TRANSFERVOUCHER: "سند تحويل",
  STOCKMOVEMENT: "حركة مخزون",
  "LOW STOCK BELOW REORDER THRESHOLD": "المخزون أقل من حد إعادة الطلب",
  "PARTIAL DELIVERY VARIANCE AWAITING CONFIRMATION": "اختلاف في تسليم جزئي بانتظار التأكيد",
  "INVOICE EXPORT FAILED AFTER RETRIES": "فشل ترحيل الفاتورة بعد إعادة المحاولة",
  "BRANCH PARTIAL BALANCE OPEN OVER 48 HOURS": "رصيد طلب فرع جزئي مفتوح منذ أكثر من 48 ساعة",
};

/** Preserve codes and unknown user-entered values; translate only known labels. */
export function backendValueLabel(value: string | null | undefined, t: FactoryTranslator): string {
  if (!value) return "—";
  const arabic = backendValueLabels[value.trim().toUpperCase()];
  return arabic ? t(value, arabic) : value;
}

const requestTypeKeys: Record<string, string> = {
  kitchenrequest: "requestType.kitchenRequest",
  branchrequest: "requestType.branchRequest",
  inventoryadjustment: "requestType.inventoryAdjustment",
  employeeconsumption: "requestType.employeeConsumption",
  goodsreceipt: "requestType.goodsReceipt",
};

/** Catalogue key for a backend request type, in either casing convention. */
export function requestTypeKey(value: string): string {
  return requestTypeKeys[value.replaceAll("_", "").toLowerCase()] ?? "requestType.unknown";
}

/** Catalogue key for an adjustment reason code, or null when unrecognized. */
export function reasonCodeKey(value: string | null | undefined): string | null {
  if (!value) return null;
  return reasonCodeKeys[value.trim().toUpperCase()] ?? null;
}

export type ParsedSummary = {
  /** The document number, e.g. `ADJ-2026-00002`. */
  reference: string;
  /** Catalogue key for the trailing reason code, when the summary carries one. */
  reasonKey: string | null;
};

export function parseSummary(summary: string): ParsedSummary {
  const match = /^[^:]*:\s*([^/]+?)\s*(?:\/\s*([A-Z][A-Z_]*))?$/.exec(summary.trim());
  if (!match) return { reference: summary.trim(), reasonKey: null };
  return { reference: match[1].trim(), reasonKey: reasonCodeKey(match[2]) };
}
