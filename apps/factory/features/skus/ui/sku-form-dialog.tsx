"use client";

import * as React from "react";
import {
  Button,
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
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
import { validateSkuForm, type SkuFormErrors } from "../domain/validation";
import { FieldError } from "./field-error";
import type { FactoryTranslator } from "@/lib";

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
  canSetDeviationStandards: boolean;
  onCreate(data: SkuCreate): Promise<Sku>;
  onUpdate(id: string, data: SkuUpdate): Promise<Sku>;
  t: FactoryTranslator;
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
      deviationTolerancePercent: target.deviationTolerancePercent,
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
  canSetDeviationStandards,
  onCreate,
  onUpdate,
  onClose,
  t,
}: SkuFormDialogProps & { onClose(): void }) {
  const [form, setForm] = React.useState<SkuCreate>(() => initialFormFor(mode, target));
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);
  // Per-field, not a single banner: a save blocked on three empty fields has to
  // name all three, or the user fixes one, resubmits, and meets the next one.
  const [fieldErrors, setFieldErrors] = React.useState<SkuFormErrors>({});

  function setField<K extends keyof SkuCreate>(key: K, value: SkuCreate[K]) {
    setForm((current) => ({ ...current, [key]: value }));
    setFieldErrors((current) => {
      if (!(key in current)) return current;
      const { [key]: _cleared, ...rest } = current;
      return rest;
    });
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const errors = validateSkuForm(form);
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError(null);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "create") {
        await onCreate(canSetDeviationStandards
          ? form
          : { ...form, deviationTolerancePercent: undefined });
      } else if (target) {
        await onUpdate(target.id, {
          nameEn: form.nameEn,
          nameAr: form.nameAr,
          classification: form.classification,
          unitOfMeasure: form.unitOfMeasure,
          supplierId: form.supplierId,
          deviationTolerancePercent: canSetDeviationStandards
            ? form.deviationTolerancePercent
            : undefined,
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
        <DialogTitle>{mode === "create" ? t("skus.newSku") : t("skus.editSku")}</DialogTitle>
        <DialogDescription>
          {mode === "create"
            ? t("Add the SKU details and control standards.", "أضف بيانات الصنف ومعايير الرقابة.")
            : t("Update the SKU details and control standards.", "حدّث بيانات الصنف ومعايير الرقابة.")}
        </DialogDescription>
      </DialogHeader>
      <form onSubmit={handleSubmit} className="space-y-3 sm:space-y-4 mt-1">
        {error ? <FieldError message={error} /> : null}

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sku-code">
              {t("skus.code")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-code"
              value={form.code}
              readOnly={mode === "edit"}
              disabled={mode === "edit"}
              onChange={(event) => setField("code", event.target.value)}
              placeholder="RAW-CHICKEN-001"
              className="font-mono"
              dir="ltr"
              aria-invalid={Boolean(fieldErrors.code)}
            />
            {fieldErrors.code ? <FieldError message={fieldErrors.code} /> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sku-uom">
              {t("skus.unitOfMeasure")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-uom"
              value={form.unitOfMeasure}
              onChange={(event) => setField("unitOfMeasure", event.target.value)}
              placeholder={t("skus.kgPcsBox")}
              aria-invalid={Boolean(fieldErrors.unitOfMeasure)}
            />
            {fieldErrors.unitOfMeasure ? <FieldError message={fieldErrors.unitOfMeasure} /> : null}
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div className="space-y-1.5">
            <Label htmlFor="sku-name-en">
              {t("skus.englishName")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-name-en"
              value={form.nameEn}
              onChange={(event) => setField("nameEn", event.target.value)}
              placeholder="Flour"
              dir="ltr"
              aria-invalid={Boolean(fieldErrors.nameEn)}
            />
            {fieldErrors.nameEn ? <FieldError message={fieldErrors.nameEn} /> : null}
          </div>
          <div className="space-y-1.5">
            <Label htmlFor="sku-name-ar">
              {t("skus.arabicName")} <span className="text-destructive">*</span>
            </Label>
            <Input
              id="sku-name-ar"
              value={form.nameAr}
              onChange={(event) => setField("nameAr", event.target.value)}
              placeholder="دقيق"
              dir="rtl"
              aria-invalid={Boolean(fieldErrors.nameAr)}
            />
            {fieldErrors.nameAr ? <FieldError message={fieldErrors.nameAr} /> : null}
          </div>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sku-class">
            {t("skus.classification")} <span className="text-destructive">*</span>
          </Label>
          <Select value={form.classification} onValueChange={(value) => setField("classification", value)}>
            <SelectTrigger id="sku-class" aria-invalid={Boolean(fieldErrors.classification)}>
              <SelectValue placeholder={t("skus.selectClassification")} />
            </SelectTrigger>
            <SelectContent>
              {classifications.map((cls) => (
                <SelectItem key={cls} value={cls}>
                  {classificationLabel(cls, language)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          {fieldErrors.classification ? <FieldError message={fieldErrors.classification} /> : null}
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="sku-supplier">{t("skus.supplier")}</Label>
          <Select value={form.supplierId ?? "none"} onValueChange={(value) => setField("supplierId", value === "none" ? null : value)}>
            <SelectTrigger id="sku-supplier">
              <SelectValue placeholder={t("skus.noSupplier")} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="none">{t("skus.noSupplier")}</SelectItem>
              {suppliers.map((sup) => (
                <SelectItem key={sup.id} value={sup.id}>
                  {sup.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>

        {canSetDeviationStandards ? (
          <div className="space-y-1.5">
            <Label htmlFor="sku-deviation-tolerance">
              {t("Allowed ingredient deviation (%)", "انحراف المكوّن المسموح (%)")}
            </Label>
            <Input
              id="sku-deviation-tolerance"
              type="number"
              inputMode="decimal"
              min="0"
              max="100"
              step="0.1"
              value={form.deviationTolerancePercent ?? 10}
              onChange={(event) => setField("deviationTolerancePercent", Number(event.target.value))}
              aria-invalid={Boolean(fieldErrors.deviationTolerancePercent)}
            />
            {fieldErrors.deviationTolerancePercent ? <FieldError message={fieldErrors.deviationTolerancePercent} /> : null}
          </div>
        ) : null}

        <DialogFooter className="pt-2">
          <DialogClose asChild>
            <Button type="button" variant="outline">
              {t("skus.cancel")}
            </Button>
          </DialogClose>
          <Button type="submit" disabled={submitting}>
            {submitting ? <Spinner className="me-1.5 size-3.5" /> : null}
            {t("skus.save")}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
