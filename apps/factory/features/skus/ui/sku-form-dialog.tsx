"use client";

import * as React from "react";
import { Boxes, Check, PackageCheck, PackagePlus, SlidersHorizontal } from "lucide-react";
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
import { CREATE_SKU_CLASSIFICATIONS, EMPTY_SKU_FORM } from "../domain/types";
import type { Sku, SkuCreate, SkuUpdate, SupplierOption, UnitOfMeasureDefinition } from "../domain/types";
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
  unitsOfMeasure: UnitOfMeasureDefinition[];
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
      <DialogContent size="lg" className="gap-0 overflow-hidden p-0">
        {open ? <SkuFormBody {...props} onClose={() => onOpenChange(false)} /> : null}
      </DialogContent>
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
  unitsOfMeasure,
  suppliers,
  language,
  canSetDeviationStandards,
  onCreate,
  onUpdate,
  onClose,
  t,
}: SkuFormDialogProps & { onClose(): void }) {
  const [form, setForm] = React.useState<SkuCreate>(() => initialFormFor(mode, target));
  const classificationOptions = mode === "create" ? CREATE_SKU_CLASSIFICATIONS : classifications;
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
    const errors = validateSkuForm(form, unitsOfMeasure.map((unit) => unit.code));
    setFieldErrors(errors);
    if (Object.keys(errors).length) {
      setError(null);
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      if (mode === "create") {
        await onCreate({
          ...form,
          supplierId: null,
          deviationTolerancePercent: canSetDeviationStandards
            ? form.deviationTolerancePercent
            : undefined,
        });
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
      <div className="border-b bg-gradient-to-b from-primary/8 to-transparent px-5 py-5 sm:px-6">
        <DialogHeader className="pe-8 text-start">
          <div className="flex items-center gap-3">
            <span className="flex size-11 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary ring-1 ring-primary/15">
              <PackagePlus className="size-5" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg">{mode === "create" ? t("skus.newSku") : t("skus.editSku")}</DialogTitle>
              <DialogDescription className="mt-1">
                {mode === "create"
                  ? t("Enter the item identity, type and measuring unit.", "أدخل بيانات الصنف وحدد نوعه ووحدة قياسه.")
                  : t("Update the item details and control settings.", "حدّث بيانات الصنف وإعدادات الرقابة.")}
              </DialogDescription>
            </div>
          </div>
        </DialogHeader>
      </div>

      <form onSubmit={handleSubmit}>
        <div className="space-y-6 px-5 py-5 sm:px-6">
          {error ? <FieldError message={error} /> : null}

          <section className="space-y-3" aria-labelledby="sku-identity-heading">
            <div>
              <h3 id="sku-identity-heading" className="text-sm font-semibold">
                {t("Item information", "بيانات الصنف")}
              </h3>
              <p className="mt-0.5 text-xs text-muted-foreground">
                {t("Use clear names so the item is easy to find later.", "استخدم أسماء واضحة ليسهل العثور على الصنف لاحقًا.")}
              </p>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div className="space-y-1.5">
                <Label htmlFor="sku-name-ar">
                  {t("skus.arabicName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sku-name-ar"
                  value={form.nameAr}
                  onChange={(event) => setField("nameAr", event.target.value)}
                  placeholder="مثال: دقيق أبيض"
                  dir="rtl"
                  aria-invalid={Boolean(fieldErrors.nameAr)}
                  autoFocus={mode === "create" && language === "ar"}
                />
                {fieldErrors.nameAr ? <FieldError message={fieldErrors.nameAr} /> : null}
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="sku-name-en">
                  {t("skus.englishName")} <span className="text-destructive">*</span>
                </Label>
                <Input
                  id="sku-name-en"
                  value={form.nameEn}
                  onChange={(event) => setField("nameEn", event.target.value)}
                  placeholder="Example: White flour"
                  dir="ltr"
                  aria-invalid={Boolean(fieldErrors.nameEn)}
                  autoFocus={mode === "create" && language === "en"}
                />
                {fieldErrors.nameEn ? <FieldError message={fieldErrors.nameEn} /> : null}
              </div>
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="sku-code">
                {t("skus.code")} <span className="text-destructive">*</span>
              </Label>
              <Input
                id="sku-code"
                value={form.code}
                readOnly={mode === "edit"}
                disabled={mode === "edit"}
                onChange={(event) => setField("code", event.target.value.toUpperCase())}
                placeholder="RAW-FLOUR-001"
                className="font-mono uppercase tracking-wide"
                dir="ltr"
                aria-invalid={Boolean(fieldErrors.code)}
              />
              <p className="text-xs text-muted-foreground">
                {t("A short unique code, such as RAW-FLOUR-001.", "رمز قصير ومميز، مثل RAW-FLOUR-001.")}
              </p>
              {fieldErrors.code ? <FieldError message={fieldErrors.code} /> : null}
            </div>
          </section>

          <section className="grid grid-cols-1 gap-5 border-t pt-5 sm:grid-cols-2">
            <div className="space-y-2">
              <Label id="sku-class-label">
                {t("skus.classification")} <span className="text-destructive">*</span>
              </Label>
              {mode === "create" ? (
                <div className="grid grid-cols-2 gap-2" role="group" aria-labelledby="sku-class-label">
                  {CREATE_SKU_CLASSIFICATIONS.map((cls) => {
                    const selected = form.classification === cls;
                    const Icon = cls === "Raw" ? Boxes : PackageCheck;
                    return (
                      <button
                        key={cls}
                        type="button"
                        aria-pressed={selected}
                        onClick={() => setField("classification", cls)}
                        className={`relative flex min-h-24 flex-col items-start justify-between rounded-xl border p-3 text-start transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring ${selected ? "border-primary bg-primary/8 text-foreground ring-1 ring-primary/20" : "border-border bg-background text-muted-foreground hover:border-primary/40 hover:bg-muted/40"}`}
                      >
                        <span className={`flex size-8 items-center justify-center rounded-lg ${selected ? "bg-primary text-primary-foreground" : "bg-muted text-foreground"}`}>
                          <Icon className="size-4" />
                        </span>
                        <span className="mt-2 text-sm font-semibold text-foreground">{classificationLabel(cls, language)}</span>
                        {selected ? <Check className="absolute end-2.5 top-2.5 size-4 text-primary" /> : null}
                      </button>
                    );
                  })}
                </div>
              ) : (
                <Select value={form.classification} onValueChange={(value) => setField("classification", value)}>
                  <SelectTrigger id="sku-class" aria-invalid={Boolean(fieldErrors.classification)}>
                    <SelectValue placeholder={t("skus.selectClassification")} />
                  </SelectTrigger>
                  <SelectContent>
                    {classificationOptions.map((cls) => (
                      <SelectItem key={cls} value={cls}>{classificationLabel(cls, language)}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              )}
              {fieldErrors.classification ? <FieldError message={fieldErrors.classification} /> : null}
            </div>

            <div className="space-y-2">
              <Label id="sku-unit-label">
                {t("skus.unitOfMeasure")} <span className="text-destructive">*</span>
              </Label>
              <Select
                value={form.unitOfMeasure}
                onValueChange={(value) => setField("unitOfMeasure", value)}
                disabled={mode === "edit" || unitsOfMeasure.length === 0}
              >
                <SelectTrigger id="sku-unit" aria-labelledby="sku-unit-label" aria-invalid={Boolean(fieldErrors.unitOfMeasure)}>
                  <SelectValue placeholder={t("Select a unit", "اختر وحدة القياس")} />
                </SelectTrigger>
                <SelectContent>
                  {unitsOfMeasure.map((unit) => (
                    <SelectItem key={unit.code} value={unit.code}>
                      {language === "ar" ? unit.nameAr : unit.nameEn} ({unit.code})
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
              {mode === "edit" ? (
                <p className="text-xs text-muted-foreground">
                  {t(
                    "The unit is locked after item creation to protect existing stock calculations.",
                    "لا يمكن تغيير الوحدة بعد إنشاء الصنف لحماية حسابات المخزون السابقة.",
                  )}
                </p>
              ) : null}
              {fieldErrors.unitOfMeasure ? <FieldError message={fieldErrors.unitOfMeasure} /> : null}
            </div>
          </section>

          {mode === "edit" ? (
            <div className="space-y-1.5 border-t pt-5">
              <Label htmlFor="sku-supplier">{t("skus.supplier")}</Label>
              <Select value={form.supplierId ?? "none"} onValueChange={(value) => setField("supplierId", value === "none" ? null : value)}>
                <SelectTrigger id="sku-supplier">
                  <SelectValue placeholder={t("skus.noSupplier")} />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="none">{t("skus.noSupplier")}</SelectItem>
                  {suppliers.map((sup) => (
                    <SelectItem key={sup.id} value={sup.id}>{sup.name}</SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ) : null}

          {canSetDeviationStandards ? (
            <div className="flex items-start gap-3 rounded-xl border bg-muted/30 p-3.5">
              <span className="mt-0.5 flex size-8 shrink-0 items-center justify-center rounded-lg bg-background text-muted-foreground ring-1 ring-border">
                <SlidersHorizontal className="size-4" />
              </span>
              <div className="min-w-0 flex-1 space-y-1.5">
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
                  className="max-w-32 bg-background"
                  value={form.deviationTolerancePercent ?? 10}
                  onChange={(event) => setField("deviationTolerancePercent", Number(event.target.value))}
                  aria-invalid={Boolean(fieldErrors.deviationTolerancePercent)}
                />
                {fieldErrors.deviationTolerancePercent ? <FieldError message={fieldErrors.deviationTolerancePercent} /> : null}
              </div>
            </div>
          ) : null}
        </div>

        <DialogFooter className="border-t bg-muted/20 px-5 py-4 sm:px-6">
          <DialogClose asChild>
            <Button type="button" variant="outline">{t("skus.cancel")}</Button>
          </DialogClose>
          <Button type="submit" disabled={submitting} className="min-w-28">
            {submitting ? <Spinner className="me-1.5 size-3.5" /> : <PackagePlus className="me-1.5 size-4" />}
            {t("skus.save")}
          </Button>
        </DialogFooter>
      </form>
    </>
  );
}
