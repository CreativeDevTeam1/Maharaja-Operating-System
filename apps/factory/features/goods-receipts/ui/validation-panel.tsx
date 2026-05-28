"use client";

import { RefreshCw } from "lucide-react";
import { Badge, Card, CardContent, CardDescription, CardHeader, CardTitle, Separator } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { BLOCKING_ERROR_KEYS, type BlockingErrorKey, type ReceiptDraft, type SupplierOption } from "../domain/types";
import type { LineDetail } from "../domain/calculations";
import { ValidationItem } from "./shared/validation-item";

export type ValidationCheck = {
  label: string;
  ok: boolean;
  detail: string;
};

export function ValidationPanel({
  loading,
  draft,
  supplier,
  details,
  blockingErrors,
  isDuplicateInvoice,
  financeWarning,
  errorLabel,
  t,
}: {
  loading: boolean;
  draft: ReceiptDraft;
  supplier: SupplierOption | undefined;
  details: LineDetail[];
  blockingErrors: BlockingErrorKey[];
  isDuplicateInvoice: boolean;
  financeWarning: boolean;
  errorLabel(value: BlockingErrorKey): string;
  t(en: string, ar: string): string;
}) {
  const checks: ValidationCheck[] = [
    {
      label: t("Supplier active?", "هل المورد نشط؟"),
      ok: Boolean(supplier?.isActive),
      detail: supplier
        ? supplier.isActive
          ? t(`${supplier.name} is active.`, `${supplier.name} نشط.`)
          : t(`${supplier.name} is inactive.`, `${supplier.name} غير نشط.`)
        : t("Choose an active supplier.", "اختر موردًا نشطًا."),
    },
    {
      label: t("SKU active?", "هل الأصناف نشطة؟"),
      ok: details.every((item) => Boolean(item.sku?.isActive)),
      detail: details.every((item) => Boolean(item.sku?.isActive))
        ? t("Every receipt line references an active SKU.", "كل أسطر الاستلام مرتبطة بأصناف نشطة.")
        : t("One or more lines reference a missing or inactive SKU.", "سطر واحد أو أكثر مرتبط بصنف غير موجود أو غير نشط."),
    },
    {
      label: t("Quantity is grams?", "هل الكمية بالجرام؟"),
      ok: details.every((item) => Number.isFinite(item.quantity) && item.quantity > 0),
      detail: t("All entered quantities are interpreted as grams.", "كل الكميات المدخلة يتم تسجيلها بالجرام."),
    },
    {
      label: t("Expiry date required for perishables?", "هل تاريخ الصلاحية مطلوب للأصناف القابلة للتلف؟"),
      ok: details.every((item) => !item.line.perishable || Boolean(item.line.expiryDate)),
      detail: t("Perishable lines must carry an expiry date before save.", "يجب إدخال تاريخ صلاحية لكل صنف قابل للتلف قبل الحفظ."),
    },
    {
      label: t("Invoice attached?", "هل الفاتورة مرفقة؟"),
      ok: Boolean(draft.attachment) && !draft.attachmentError,
      detail: draft.attachment
        ? t(`${draft.attachment.name} ready for upload.`, `${draft.attachment.name} جاهز للرفع.`)
        : t("Attach the supplier invoice before saving.", "أرفق فاتورة المورد قبل الحفظ."),
    },
    {
      label: t("Duplicate invoice check", "فحص تكرار الفاتورة"),
      ok: draft.invoiceNumber.trim().length > 0 && !isDuplicateInvoice,
      detail: isDuplicateInvoice
        ? t("This supplier invoice number already exists.", "رقم فاتورة المورد موجود مسبقًا.")
        : t("No duplicate invoice number found in the local check.", "لم يتم العثور على فاتورة مكررة في الفحص المحلي."),
    },
    {
      label: t("Idempotency / duplicate submission protection", "الحماية من تكرار الإرسال"),
      ok: true,
      detail: t(
        "Save uses a generated submission key and disables repeated clicks while saving.",
        "الحفظ يستخدم مفتاح إرسال فريد ويمنع الضغط المتكرر أثناء الحفظ.",
      ),
    },
  ];

  return (
    <Card className="xl:sticky xl:top-20">
      <CardHeader className="pb-3">
        <div className="flex items-start justify-between gap-2">
          <div>
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              {t("System Validation Panel", "لوحة تحقق النظام")}
            </CardTitle>
            <CardDescription className="text-xs">{t("Live checks before Save Receipt.", "فحوصات مباشرة قبل حفظ الاستلام.")}</CardDescription>
          </div>
          {loading ? <RefreshCw className="size-4 animate-spin text-muted-foreground" /> : null}
        </div>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {checks.map((item) => (
          <ValidationItem key={item.label} label={item.label} ok={item.ok} detail={item.detail} />
        ))}

        <Separator className="my-3" />

        <div className="space-y-2">
          <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{t("Error States", "حالات الخطأ")}</p>
          {BLOCKING_ERROR_KEYS.map((key) => {
            const active = blockingErrors.includes(key) || (key === "Finance push failure warning" && financeWarning);
            return (
              <div key={key} className="flex items-center justify-between gap-2 rounded-md border border-border px-3 py-2">
                <span className="text-xs text-foreground">{errorLabel(key)}</span>
                <Badge
                  variant="outline"
                  className={cn(
                    "h-5 text-[10px]",
                    active
                      ? "border-red-500/30 bg-red-500/10 text-red-700 dark:text-red-400"
                      : "border-green-500/30 bg-green-500/10 text-green-700 dark:text-green-400",
                  )}
                >
                  {active ? t("Active", "نشط") : t("Clear", "سليم")}
                </Badge>
              </div>
            );
          })}
        </div>
      </CardContent>
    </Card>
  );
}
