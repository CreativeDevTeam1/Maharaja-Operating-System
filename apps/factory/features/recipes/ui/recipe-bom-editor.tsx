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
import { useFactoryTranslation } from "@/lib";
import type { RecipeDraftErrors, RecipeDraftLine } from "../application/use-recipes-workspace";

function FieldError({ id, message }: { id: string; message?: string }) {
  if (!message) return null;

  return (
    <p id={id} role="alert" className="mt-1 text-xs font-medium text-destructive">
      {message}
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
}: RecipeBomEditorProps) {
  const { t } = useFactoryTranslation();

  return (
    <fieldset className="space-y-3" disabled={disabled}>
      <legend className="text-sm font-semibold">{t("recipes.bomLines")}</legend>
      <p className="-mt-2 text-xs leading-relaxed text-muted-foreground">
        {t(
          "Add each ingredient with its per-unit quantity and production factors.",
          "أضف كل مكوّن مع كميته لكل وحدة ومعاملات الإنتاج الخاصة به.",
        )}
      </p>

      {lines.map((line, index) => {
        const skuError = showError(`bom.${index}.ingredientItemId`, errors[index]?.ingredientItemId);
        const quantityError = showError(`bom.${index}.quantityPerUnit`, errors[index]?.quantityPerUnit);
        const lossError = showError(`bom.${index}.cookingLossFactor`, errors[index]?.cookingLossFactor);
        const yieldError = showError(`bom.${index}.yieldAdjustmentFactor`, errors[index]?.yieldAdjustmentFactor);

        return (
          <div key={`${idPrefix}-${index}`} data-slot="recipe-bom-line" className="rounded-lg border border-border/70 bg-muted/10 p-3 sm:p-4">
            <div className="mb-3 flex items-center justify-between gap-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                {t("BOM line", "بند قائمة المكونات")} {index + 1}
              </h3>
              <Button
                type="button"
                variant="ghost"
                size="sm"
                disabled={disabled || lines.length === 1}
                aria-label={`${t("recipes.removeLine")} ${index + 1}`}
                onClick={() => onRemove(index)}
              >
                <Trash2 className="size-3.5" aria-hidden="true" />
                <span className="hidden sm:inline">{t("recipes.removeLine")}</span>
              </Button>
            </div>

            <FormGrid columns={2}>
              <FieldBlock label={t("recipes.ingredientSku")} required>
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
                        {sku.code} - {sku.nameEn}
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

              <FieldBlock label={t("recipes.cookingLossFactor")} required>
                <Input
                  id={`${idPrefix}-${index}-loss`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  max="1"
                  step="0.01"
                  value={line.cookingLossFactor}
                  aria-invalid={Boolean(lossError)}
                  aria-describedby={lossError ? `${idPrefix}-${index}-loss-error` : undefined}
                  onChange={(event) => onChange(index, { cookingLossFactor: event.target.value })}
                />
                <FieldError id={`${idPrefix}-${index}-loss-error`} message={lossError} />
              </FieldBlock>

              <FieldBlock label={t("recipes.yieldAdjustmentFactor")} required>
                <Input
                  id={`${idPrefix}-${index}-yield`}
                  type="number"
                  inputMode="decimal"
                  min="0"
                  step="0.01"
                  value={line.yieldAdjustmentFactor}
                  aria-invalid={Boolean(yieldError)}
                  aria-describedby={yieldError ? `${idPrefix}-${index}-yield-error` : undefined}
                  onChange={(event) => onChange(index, { yieldAdjustmentFactor: event.target.value })}
                />
                <FieldError id={`${idPrefix}-${index}-yield-error`} message={yieldError} />
              </FieldBlock>

              <FieldBlock
                label={t("Loss carrier", "المكوّن الحامل للفقد")}
                className="lg:col-span-2"
              >
                <label className="flex items-start gap-2 text-xs leading-relaxed text-muted-foreground">
                  <input
                    type="radio"
                    className="mt-0.5"
                    name={`${idPrefix}-carrier`}
                    checked={line.isPrimary}
                    disabled={disabled}
                    onChange={() => onChange(index, { isPrimary: true })}
                  />
                  <span>
                    {t(
                      "Charge this ingredient with the batch's whole cook-and-freeze shrink. Its weight in the finished output drops while every other ingredient keeps what it went in at, so it carries the loss as a higher cost per gram. Pick the ingredient that actually sheds the weight — usually the meat, even when something else weighs more.",
                      "حمّل هذا المكوّن كامل فقد الطهي والتجميد للدفعة. ينخفض وزنه في المنتج النهائي بينما تحتفظ بقية المكونات بأوزانها، فيحمل الفقد على شكل تكلفة أعلى للجرام. اختر المكوّن الذي يفقد الوزن فعليًا، وغالبًا يكون اللحم حتى لو كان غيره أثقل.",
                    )}
                  </span>
                </label>
              </FieldBlock>
            </FormGrid>
          </div>
        );
      })}

      <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={onAdd}>
        <Plus className="size-3.5" aria-hidden="true" />
        {t("recipes.addBomLine")}
      </Button>
    </fieldset>
  );
}
