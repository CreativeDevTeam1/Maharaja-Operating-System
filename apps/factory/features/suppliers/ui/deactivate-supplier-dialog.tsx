"use client";

import { ConfirmDialog } from "@/components";
import type { Supplier } from "../domain/types";

export function DeactivateSupplierDialog({
  target,
  onClose,
  onConfirm,
  t,
}: {
  target: Supplier | null;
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
      title={t("Deactivate Supplier?", "تعطيل المورد؟")}
      description={
        target
          ? t(
              `"${target.name}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
              `سيتم تعطيل "${target.name}". يمكنك استعادته لاحقًا عبر تفعيل "عرض غير النشطين".`,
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
