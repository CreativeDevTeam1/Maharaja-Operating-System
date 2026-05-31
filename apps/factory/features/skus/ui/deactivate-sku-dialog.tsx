"use client";

import { ConfirmDialog } from "@/components";
import type { Sku } from "../domain/types";

export function DeactivateSkuDialog({
  target,
  onClose,
  onConfirm,
  t,
}: {
  target: Sku | null;
  onClose(): void;
  onConfirm(id: string): Promise<void>;
  t: (en: string, ar: string) => string;
}) {
  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t("Deactivate SKU?", "تعطيل الوحدة؟")}
      description={
        target
          ? t(
              `"${target.nameEn}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
              `سيتم تعطيل "${target.nameAr}". يمكنك استعادتها لاحقًا عبر تفعيل "عرض غير النشطة".`,
            )
          : null
      }
      confirmLabel={t("Deactivate", "تعطيل")}
      cancelLabel={t("Cancel", "إلغاء")}
      variant="destructive"
      onConfirm={async () => {
        if (!target) return;
        await onConfirm(target.id);
      }}
    />
  );
}
