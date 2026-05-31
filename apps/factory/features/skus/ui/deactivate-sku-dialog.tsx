"use client";

import { ConfirmDialog } from "@/components";
import type { FactoryTranslator } from "@/lib";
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
  t: FactoryTranslator;
}) {
  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={t("skus.deactivateSku")}
      description={
        target
          ? t(
              `"${target.nameEn}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
              `سيتم تعطيل "${target.nameAr}". يمكنك استعادتها لاحقًا عبر تفعيل "عرض غير النشطة".`,
            )
          : null
      }
      confirmLabel={t("skus.deactivate")}
      cancelLabel={t("skus.cancel")}
      variant="destructive"
      onConfirm={async () => {
        if (!target) return;
        await onConfirm(target.id);
      }}
    />
  );
}
