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
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Spinner,
} from "@maharaja/ui";
import { classificationLabel } from "../domain/classifications";
import { EMPTY_SKU_FORM } from "../domain/types";
import type { Sku, SkuCreate, SkuUpdate, SupplierOption } from "../domain/types";
import { validateSkuForm } from "../domain/validation";
import { FieldError } from "./field-error";

type DialogMode = "create" | "edit";
type LanguageCode = "en" | "ar";

export type SkuFormDialogProps = {
  open: boolean;
  onOpenChange(open: boolean): void;
  mode: DialogMode;
  target: Sku | null;
  classifications: string[];
  suppliers: SupplierOption[];
  language: LanguageCode;
  onCreate(data: SkuCreate): Promise<Sku>;
  onUpdate(id: string, data: SkuUpdate): Promise<Sku>;
  t: (en: string, ar: string) => string;
};

export function SkuFormDialog(props: SkuFormDialogProps) {
  const { open, onOpenChange } = props;
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">{open ? <SkuFormBody {...props} onClose={() => onOpenChange(false)} /> : null}</DialogContent>
    </Dialog>
  );
}

function initialFormFor(mode: DialogMode, target: Sku | null): SkuCreate {
  if (mode === "edit" && target) {
    return {
      code: target.code,
      nameEn: target.nameEn,
      nameAr: target.nameAr,
      classification: target.classification,
      unitOfMeasure: target.unitOfMeasure,
      supplierId: target.supplierId,
    };
  }
  return { ...EMPTY_SKU_FORM };
}

function SkuFormBody({
  mode,
  target,
  classifications,
  suppliers,
  language,
  onCreate,
  onUpdate,
  onClose,
  t,
}: SkuFormDialogProps & { onClose(): void }) {
  const [form, setForm] = React.useState<SkuCreate>(() => initialFormFor(mode, target));
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  function setField<K extends keyof SkuCreate>(key: K, value: SkuCreate[K]) {
    setForm((current) => ({ ...current, [key]: value }));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateSkuForm(form);
    if (Object.keys(errors).length) {
      const first = Object.keys(errors)[0] as keyof typeof errors;
      const lookup: Record<string, [string, string]> = {
        code: ["Code, English name, and Arabic name are required.", "الرمز والاسم الإنجليزي والعربي مطلوبة."],
        nameEn: ["Code, English name, and Arabic name are required.", "الرمز والاسم الإنجليزي والعربي مطلوبة."],
        nameAr: ["Code, English name, and Arabic name are required.", "الرمز والاسم الإنجليزي والعربي مطلوبة."],
        classification: ["Classification is required.", "التصنيف مطلوب."],
        unitOfMeasure: ["Unit of measure is required.", "وحدة القياس مطلوبة."],
      };
      const [en, ar] = lookup[first as string] ?? ["Form is invalid.", "النموذج غير صحيح."];
      setError(t(en, ar));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "create") {
        await onCreate(form);
      } else if (target) {
        await onUpdate(target.id, {
          nameEn: form.nameEn,
          nameAr: form.nameAr,
          unitOfMeasure: form.unitOfMeasure,
          supplierId: form.supplierId,
        });
      }
      onClose();
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Failed to save SKU");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <>
      <DialogHeader>
        <DialogTitle>{mode === "create" ? t("New SKU", "وحدة جديدة") : t("Edit SKU", "تعديل الوحدة")}</DialogTitle>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 mt-1">
        {error ? <FieldError message={error} /> : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sku-code">
              {t("Code", "الرمز")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-code"
              value={form.code}
              onChange={(event) => setField("code", event.target.value)}
              disabled={mode === "edit"}
              placeholder="SKU-001"
              className="font-mono"
              dir="ltr"
            />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sku-uom">
              {t("Unit of Measure", "وحدة القياس")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-uom"
              value={form.unitOfMeasure}
              onChange={(event) => setField("unitOfMeasure", event.target.value)}
              placeholder={t("kg, pcs, box…", "كجم، قطعة، صندوق…")}
            />
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sku-name-en">
              {t("English Name", "الاسم الإنجليزي")} <span className="text-destructive">*</span>
            </Label>
            <Input id="sku-name-en" value={form.nameEn} onChange={(event) => setField("nameEn", event.target.value)} placeholder="Flour" dir="ltr" />
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sku-name-ar">
              {t("Arabic Name", "الاسم العربي")} <span className="text-destructive">*</span>
            </Label>
            <Input id="sku-name-ar" value={form.nameAr} onChange={(event) => setField("nameAr", event.target.value)} placeholder="دقيق" dir="rtl" />
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sku-class">
            {t("Classification", "التصنيف")} <span className="text-destructive">*</span>
          </Label>
          <Select value={form.classification} onValueChange={(value) => setField("classification", value)} disabled={mode === "edit"}>
            <SelectTrigger id="sku-class" className="w-full">
              <SelectValue placeholder={t("Select classification…", "اختر التصنيف…")} />
            </SelectTrigger>
            <SelectContent>
              {classifications.map((cls) => (
                <SelectItem key={cls} value={cls}>
                  {classificationLabel(cls, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sku-supplier">{t("Supplier", "المورد")}</Label>
          <Select value={form.supplierId ?? "none"} onValueChange={(value) => setField("supplierId", value === "none" ? null : value)}>
            <SelectTrigger id="sku-supplier" className="w-full">
              <SelectValue placeholder={t("No supplier", "بدون مورد")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("No supplier", "بدون مورد")}</SelectItem>
              {suppliers.map((sup) => (
                <SelectItem key={sup.id} value={sup.id}>
                  {sup.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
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
