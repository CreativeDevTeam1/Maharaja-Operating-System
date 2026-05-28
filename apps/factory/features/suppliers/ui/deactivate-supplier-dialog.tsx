"use client";

import * as React from "react";
import { Button, Dialog, DialogClose, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, Spinner } from "@maharaja/ui";
import type { Supplier } from "../domain/types";
import { FieldError } from "./field-error";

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
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleConfirm() {
    if (!target) return;
    setSubmitting(true);
    setError(null);
    try {
      await onConfirm(target.id);
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to deactivate supplier");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <Dialog
      open={Boolean(target)}
      onOpenChange={(open) => {
        if (!open && !submitting) onClose();
      }}
    >
      <DialogContent className="sm:max-w-sm">
        <DialogHeader>
          <DialogTitle>{t("Deactivate Supplier?", "تعطيل المورد؟")}</DialogTitle>
          <DialogDescription>
            {t(
              `"${target?.name}" will be marked as inactive. You can restore it later by enabling "Show inactive".`,
              `سيتم تعطيل "${target?.name}". يمكنك استعادته لاحقًا عبر تفعيل "عرض غير النشطين".`,
            )}
          </DialogDescription>
        </DialogHeader>
        {error ? (
          <div className="-mt-2">
            <FieldError message={error} />
          </div>
        ) : null}
        <DialogFooter>
          <DialogClose asChild>
            <Button variant="outline" disabled={submitting}>
              {t("Cancel", "إلغاء")}
            </Button>
          </DialogClose>
          <Button variant="destructive" onClick={handleConfirm} disabled={submitting}>
            {submitting ? <Spinner className="me-1.5 size-3.5" /> : null}
            {t("Deactivate", "تعطيل")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
