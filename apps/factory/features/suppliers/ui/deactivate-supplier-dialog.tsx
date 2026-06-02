"use client";

import { ConfirmDialog } from "@/components";
import type { FactoryTranslator } from "@/lib";
import type { Supplier } from "../domain/types";

export function DeactivateSupplierDialog({
  target,
  onClose,
  onConfirm,
  t,
}: {
  target: Supplier | null;
  onClose(): void;
  onConfirm(id: string): Promise<Supplier>;
  t: FactoryTranslator;
}) {
  const nextIsActive = target ? !target.isActive : false;

  return (
    <ConfirmDialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
      title={nextIsActive ? t("suppliers.activateSupplier") : t("suppliers.deactivateSupplier")}
      description={
        target
          ? nextIsActive
            ? t(
                `"${target.name}" will be marked as active and shown in active supplier lists.`,
                `سيتم تفعيل "${target.name}" وإظهاره في قوائم الموردين النشطين.`,
              )
            : t(
                `"${target.name}" will be marked as inactive and hidden from active supplier lists.`,
                `سيتم تعطيل "${target.name}" وإخفاؤه من قوائم الموردين النشطين.`,
              )
          : null
      }
      confirmLabel={nextIsActive ? t("suppliers.activate") : t("suppliers.deactivate")}
      cancelLabel={t("suppliers.cancel")}
      variant={nextIsActive ? "default" : "destructive"}
      onConfirm={async () => {
        if (!target) return;
        await onConfirm(target.id);
      }}
    />
  );
}
