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
  onConfirm(id: string): Promise<Sku>;
  t: FactoryTranslator;
}) {
  const nextIsActive = target ? !target.isActive : false;

  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={nextIsActive ? t("skus.activateSku") : t("skus.deactivateSku")}
      description={
        target
          ? nextIsActive
            ? t(
                `"${target.nameEn}" will be marked as active and shown in active SKU lists.`,
                `سيتم تفعيل "${target.nameAr}" وإظهارها في قوائم وحدات التخزين النشطة.`,
              )
            : t(
                `"${target.nameEn}" will be marked as inactive and hidden from active SKU lists.`,
                `سيتم تعطيل "${target.nameAr}" وإخفاؤها من قوائم وحدات التخزين النشطة.`,
              )
          : null
      }
      confirmLabel={nextIsActive ? t("skus.activate") : t("skus.deactivate")}
      cancelLabel={t("skus.cancel")}
      variant={nextIsActive ? "default" : "destructive"}
      onConfirm={async () => {
        if (!target) return;
        await onConfirm(target.id);
      }}
    />
  );
}
