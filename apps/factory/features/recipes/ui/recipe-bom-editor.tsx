"use client";

import type { Sku } from "@maharaja/api/factory";
import { Plus, Trash2 } from "lucide-react";
import {
  Button,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import { FieldBlock, FormGrid } from "@/components";
import { localizeValidationMessage, localizedCodeLabel, useFactoryTranslation } from "@/lib";
import type { RecipeDraftErrors, RecipeDraftLine, RecipeLossExpectations } from "../application/use-recipes-workspace";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;
  const localizedMessage = localizeValidationMessage(message);

  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {localizedMessage}
    </p>
  );
}

type RecipeBomEditorProps = {
  idPrefix: string;
  lines: RecipeDraftLine[];
  errors: RecipeDraftErrors["bomLines"];
  skus: Sku[];
  disabled?: boolean;
  showError?: (key: string, message?: string) => string | undefined;
  onChange: (index: number, patch: Partial<RecipeDraftLine>) => void;
  onAdd: () => void;
  onRemove: (index: number) => void;
  expectations: RecipeLossExpectations;
  onExpectationsChange: (patch: Partial<RecipeLossExpectations>) => void;
  expectationErrors?: Pick<RecipeDraftErrors, "expectedCookingLossFactor" | "expectedFreezingLossFactor">;
  canSetYieldStandards?: boolean;
  /** "Recipe Addition": lines are other recipes' finished outputs, combined with no cook/freeze
   * step — hides the loss-expectation fields and the per-line carrier control, since neither
   * applies when nothing is cooked. */
  isComposed?: boolean;
  componentCountError?: string;
};

/**
 * Shared recipe BOM form used by both recipe creation and immutable version editing.
 * Keeping one editor prevents the two workflows from drifting in validation,
 * field order, responsive behavior, or accessible naming.
 */
export function RecipeBomEditor({
  idPrefix,
  lines,
  errors,
  skus,
  disabled = false,
  showError = (_key, message) => message,
  onChange,
  onAdd,
  onRemove,
  expectations,
  onExpectationsChange,
  expectationErrors = {},
  canSetYieldStandards = false,
  isComposed = false,
  componentCountError,
}: RecipeBomEditorProps) {
  const { t, language } = useFactoryTranslation();

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-sm font-semibold">
        {isComposed ? t("Components", "المكونات") : t("recipes.bomLines")}
      </legend>
      <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">
        {isComposed
          ? t(
              "Add each component recipe with how much of its output one unit of this combined product needs.",
              "أضف كل وصفة مكوّنة مع الكمية المطلوبة من ناتجها لوحدة واحدة من هذا المنتج المركّب.",
            )
          : t(
              "Add each ingredient with its per-unit quantity, and mark the one that carries the batch's loss.",
              "أضف كل مكوّن مع كميته لكل وحدة، وحدّد المكوّن الذي يحمل فقد الدفعة.",
            )}
      </p>
      {isComposed && componentCountError ? (
        <FieldError id={`${idPrefix}-component-count-error`} message={componentCountError} />
      ) : null}

      {!isComposed ? (
        <>
          <FormGrid columns={2}>
            <FieldBlock label={t("Expected cooking loss", "الفقد المتوقع في الطهي")}>
              <Input
                id={`${idPrefix}-expected-cooking-loss`}
                type="number"
                inputMode="decimal"
                min="0"
                max="1"
                step="0.01"
                value={expectations.expectedCookingLossFactor}
                disabled={!canSetYieldStandards}
                aria-invalid={Boolean(expectationErrors.expectedCookingLossFactor)}
                aria-describedby={expectationErrors.expectedCookingLossFactor ? `${idPrefix}-expected-cooking-loss-error` : undefined}
                onChange={(event) => onExpectationsChange({ expectedCookingLossFactor: event.target.value })}
              />
              <FieldError id={`${idPrefix}-expected-cooking-loss-error`} message={expectationErrors.expectedCookingLossFactor} />
            </FieldBlock>

            <FieldBlock label={t("Expected freezing loss", "الفقد المتوقع في التجميد")}>
              <Input
                id={`${idPrefix}-expected-freezing-loss`}
                type="number"
                inputMode="decimal"
                min="0"
                max="1"
                step="0.01"
                value={expectations.expectedFreezingLossFactor}
                disabled={!canSetYieldStandards}
                aria-invalid={Boolean(expectationErrors.expectedFreezingLossFactor)}
                aria-describedby={expectationErrors.expectedFreezingLossFactor ? `${idPrefix}-expected-freezing-loss-error` : undefined}
                onChange={(event) => onExpectationsChange({ expectedFreezingLossFactor: event.target.value })}
              />
              <FieldError id={`${idPrefix}-expected-freezing-loss-error`} message={expectationErrors.expectedFreezingLossFactor} />
            </FieldBlock>
          </FormGrid>
          <p className="-mt-1 text-xs leading-relaxed text-muted-foreground">
            {t(
              "Fractions of what goes in, for the whole dish rather than any one ingredient. These plan how much to request and flag a batch that loses more than expected — they never price anything. Cost always divides real money by the weight actually recorded.",
              "كسور مما يدخل، وتخص الطبق كله لا مكوّنًا بعينه. تُستخدم لتقدير ما يُطلب ولتنبيهك عند تجاوز الفقد المتوقع، ولا تُحدد أي تكلفة. تُحسب التكلفة دائمًا بقسمة المال الحقيقي على الوزن المسجل فعليًا.",
            )}
          </p>
        </>
      ) : null}

      {lines.map((line, index) => {
        const skuError = showError(`bom.${index}.ingredientItemId`, errors[index]?.ingredientItemId);
        const quantityError = showError(`bom.${index}.quantityPerUnit`, errors[index]?.quantityPerUnit);

        return (
          // Keyed on isComposed too: toggling it removes/adds the loss-carrier field without
          // changing index, and reusing the existing line's DOM node in place left its
          // container-query layout stuck mid-transition (FormGrid rendered display:block,
          // height:0) instead of grid. Remounting the node on layout-shape change sidesteps it.
          <div key={`${idPrefix}-${index}-${isComposed ? "composed" : "standard"}`} data-slot="recipe-bom-line" className="rounded-lg border border-border/70 bg-muted/10 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {isComposed ? t("Component", "المكوّن") : t("BOM line", "بند قائمة المكونات")} {index + 1}
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || lines.length <= (isComposed ? 2 : 1)}
                aria-label={`${t("recipes.removeLine")} ${index + 1}`}
                onClick={() => onRemove(index)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t("recipes.removeLine")}</span>
              </Button>
            </div>

            <FormGrid columns={2}>
              <FieldBlock label={isComposed ? t("Component recipe output", "ناتج الوصفة المكوّنة") : t("recipes.ingredientSku")} required>
                <Select
                  value={line.ingredientItemId}
                  disabled={disabled}
                  onValueChange={(ingredientItemId) => onChange(index, { ingredientItemId })}
                >
                  <SelectTrigger
                    id={`${idPrefix}-${index}-sku`}
                    aria-label={`${t("recipes.ingredientSku")} ${index + 1}`}
                    aria-invalid={Boolean(skuError)}
                    aria-describedby={skuError ? `${idPrefix}-${index}-sku-error` : undefined}
                  >
                    <SelectValue placeholder={t("recipes.chooseSku")} />
                  </SelectTrigger>
                  <SelectContent>
                    {skus.map((sku) => (
                      <SelectItem key={sku.id} value={sku.id}>
                        {localizedCodeLabel(sku, language)}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <FieldError id={`${idPrefix}-${index}-sku-error`} message={skuError} />
              </FieldBlock>

              <FieldBlock label={t("recipes.quantityPerUnit")} required>
                <Input
                  id={`${idPrefix}-${index}-quantity`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.001"
                  value={line.quantityPerUnit}
                  aria-invalid={Boolean(quantityError)}
                  aria-describedby={quantityError ? `${idPrefix}-${index}-quantity-error` : undefined}
                  onChange={(event) => onChange(index, { quantityPerUnit: event.target.value })}
                />
                <FieldError id={`${idPrefix}-${index}-quantity-error`} message={quantityError} />
              </FieldBlock>

              {!isComposed ? (
              <FieldBlock
                label={t("Loss carrier", "المكوّن الحامل للفقد")}
                className="lg:col-span-2"
              >
                <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <input
                    type="radio"
                    className="mt-0.5"
                    name={`${idPrefix}-carrier`}
                    // Named concisely and described separately: the explanation below is far too
                    // long to serve as a control's accessible name.
                    aria-label={`${t("Loss carrier", "المكوّن الحامل للفقد")} ${index + 1}`}
                    aria-describedby={`${idPrefix}-${index}-carrier-hint`}
                    checked={line.isPrimary}
                    disabled={disabled}
                    onChange={() => onChange(index, { isPrimary: true })}
                  />
                  <span id={`${idPrefix}-${index}-carrier-hint`}>
                    {t(
                      "Charge this ingredient with the batch's whole cook-and-freeze shrink. Its weight in the finished output drops while every other ingredient keeps what it went in at, so it carries the loss as a higher cost per gram. Pick the ingredient that actually sheds the weight — usually the meat, even when something else weighs more.",
                      "حمّل هذا المكوّن كامل فقد الطهي والتجميد للدفعة. ينخفض وزنه في المنتج النهائي بينما تحتفظ بقية المكونات بأوزانها، فيحمل الفقد على شكل تكلفة أعلى للجرام. اختر المكوّن الذي يفقد الوزن فعليًا، وغالبًا يكون اللحم حتى لو كان غيره أثقل.",
                    )}
                  </span>
                </label>
              </FieldBlock>
              ) : null}
            </FormGrid>
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onAdd}>
        <Plus className="size-3.5" aria-hidden="true" />
        {isComposed ? t("Add component", "إضافة مكوّن") : t("recipes.addBomLine")}
      </Button>
    </fieldset>
  );
}
