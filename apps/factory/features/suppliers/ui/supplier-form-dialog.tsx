"use client";

import * as React from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  Input,
  Label,
  Spinner,
  Textarea,
} from "@maharaja/ui";
import type { Supplier, SupplierCreate } from "../domain/types";
import { EMPTY_SUPPLIER_FORM } from "../domain/types";
import { validateSupplierForm } from "../domain/validation";
import { FieldError } from "./field-error";

type DialogMode = "create" | "edit";

export type SupplierFormDialogProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  mode: DialogMode;
  target: Supplier | null;
  onCreate(data: SupplierCreate): Promise<Supplier>;
  onUpdate(id: string, data: Omit<SupplierCreate, "code">): Promise<Supplier>;
  t: (en: string, ar: string) => string;
};

export function SupplierFormDialog({ open, onOpenChange, mode, target, onCreate, onUpdate, t }: SupplierFormDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        {open ? <SupplierFormBody mode={mode} target={target} onClose={() => onOpenChange(false)} onCreate={onCreate} onUpdate={onUpdate} t={t} /> : null}
      </DialogContent>
    </Dialog>
  );
}

function initialFormFor(mode: DialogMode, target: Supplier | null): SupplierCreate {
  if (mode === "edit" && target) {
    return {
      code: target.code,
      name: target.name,
      contactPerson: target.contactPerson,
      phone: target.phone,
      email: target.email,
      address: target.address,
    };
  }
  return { ...EMPTY_SUPPLIER_FORM };
}

function SupplierFormBody({
  mode,
  target,
  onClose,
  onCreate,
  onUpdate,
  t,
}: {
  mode: DialogMode;
  target: Supplier | null;
  onClose(): void;
  onCreate(data: SupplierCreate): Promise<Supplier>;
  onUpdate(id: string, data: Omit<SupplierCreate, "code">): Promise<Supplier>;
  t: (en: string, ar: string) => string;
}) {
  const [form, setForm] = React.useState<SupplierCreate>(() => initialFormFor(mode, target));
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function setField<K extends keyof SupplierCreate>(key: K, value: SupplierCreate[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateSupplierForm(form);
    if (Object.keys(errors).length) {
      setError(t("Code and Name are required.", "الرمز والاسم مطلوبان."));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "create") {
        await onCreate(form);
      } else if (target) {
        const { code: _code, ...update } = form;
        await onUpdate(target.id, update);
      }
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to save supplier");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{mode === "create" ? t("New Supplier", "مورد جديد") : t("Edit Supplier", "تعديل المورد")}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 mt-1">
        {error ? <FieldError message={error} /> : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sup-code">
              {t("Code", "الرمز")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sup-code"
              value={form.code}
              onChange={(event) => setField("code", event.target.value)}
              disabled={mode === "edit"}
              placeholder="SUP-001"
              className="font-mono"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sup-name">
              {t("Name", "الاسم")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sup-name"
              value={form.name}
              onChange={(event) => setField("name", event.target.value)}
              placeholder={t("Supplier name", "اسم المورد")}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sup-contact">{t("Contact Person", "جهة الاتصال")}</Label>
            <Input
              id="sup-contact"
              value={form.contactPerson}
              onChange={(event) => setField("contactPerson", event.target.value)}
              placeholder={t("Full name", "الاسم الكامل")}
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sup-phone">{t("Phone", "الهاتف")}</Label>
            <Input
              id="sup-phone"
              value={form.phone}
              onChange={(event) => setField("phone", event.target.value)}
              placeholder="01000000000"
              className="font-mono"
              dir="ltr"
            />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sup-email">{t("Email", "البريد الإلكتروني")}</Label>
          <Input
            id="sup-email"
            type="email"
            value={form.email}
            onChange={(event) => setField("email", event.target.value)}
            placeholder="supplier@example.com"
            dir="ltr"
          />
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sup-address">{t("Address", "العنوان")}</Label>
          <Textarea
            id="sup-address"
            value={form.address}
            onChange={(event) => setField("address", event.target.value)}
            placeholder={t("Street, city, country", "الشارع، المدينة، الدولة")}
            rows={3}
            className="resize-none"
          />
        </div>

        <DialogFooter className="pt-2">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {t("Cancel", "إلغاء")}
            </Button>
          </DialogClose>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Spinner className="me-1.5 size-3.5" /> : null}
            {t("Save", "حفظ")}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
