"use client";

import * as React from "react";
import { ClipboardList, Plus, Save, Trash2, UserMinus } from "lucide-react";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  Input,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Textarea,
} from "@maharaja/ui";
import { DatePicker, FieldBlock, FieldError, FormGrid } from "@/components";
import { useFactoryTranslation } from "@/lib";
import { blankConsumptionLine, type ConsumptionRecordController } from "../application/use-consumption-record";
import { detailConsumptionLines } from "../domain/calculations";
import { formatGrams, formatMoney } from "../domain/formatting";
import type { ConsumptionLine, LineErrorKey } from "../domain/types";

export type ConsumptionLineDialogProps = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  controller: ConsumptionRecordController;
  /** Line being edited, or `null` to start a fresh batch. */
  editingLine: ConsumptionLine | null;
  lineErrorLabel: (key: LineErrorKey) => string;
  returnFocusRef: React.RefObject<HTMLElement | null>;
};

/**
 * The single entry point for building an employee consumption record.
 *
 * Section 1 captures the record information; section 2 captures one or more
 * consumption lines. Lines are staged locally so they can be added, edited,
 * and removed freely, and are only committed to the record on Save — which is
 * also where the shared line validation runs.
 *
 * Modality, focus trapping and restoration, sizing, direction, and motion all
 * come from the shared Dialog.
 */
export function ConsumptionLineDialog({
  open,
  onOpenChange,
  controller,
  editingLine,
  lineErrorLabel,
  returnFocusRef,
}: ConsumptionLineDialogProps) {
  const { t, dir } = useFactoryTranslation();
  // Seeded once per mount. The parent remounts this component on every open
  // (via `key`), so a cancelled edit leaves the record untouched.
  const [lines, setLines] = React.useState<ConsumptionLine[]>(() =>
    editingLine
      ? [{ ...editingLine }]
      : [blankConsumptionLine(controller.lookups.employees, controller.lookups.skus)],
  );
  const [attempted, setAttempted] = React.useState(false);

  const isEditing = editingLine !== null;

  // Reuse the shared line rules rather than re-deriving validation here.
  const details = React.useMemo(
    () => detailConsumptionLines(lines, controller.lookups.skus),
    [lines, controller.lookups.skus],
  );
  const invalid = details.some((detail) => detail.errors.length > 0);

  function patchLine(id: string, patch: Partial<ConsumptionLine>) {
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }

  function save() {
    setAttempted(true);
    if (invalid) return;
    controller.upsertLines(lines);
    onOpenChange(false);
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="xl"
        dir={dir}
        onCloseAutoFocus={(event) => {
          event.preventDefault();
          requestAnimationFrame(() => {
            if (returnFocusRef.current?.isConnected) returnFocusRef.current.focus();
          });
        }}
        className="grid max-h-[calc(100dvh-2rem)] grid-rows-[auto_minmax(0,1fr)_auto] gap-0 overflow-hidden p-0 sm:p-0"
      >
        <DialogHeader className="shrink-0 flex-col items-start gap-1.5 border-b border-border bg-muted/20 px-4 py-3.5 text-start sm:px-5 sm:py-4">
          <DialogTitle className="font-heading text-base font-semibold leading-tight">
            {isEditing ? t("employeeConsumption.editConsumptionLine") : t("employeeConsumption.addNewLine")}
          </DialogTitle>
          <DialogDescription className="text-xs">
            {t("employeeConsumption.captureRecordThenLines")}
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-0 space-y-6 overflow-y-auto overscroll-contain p-4 sm:p-5" tabIndex={0}>
          <section aria-labelledby="consumption-record-section" className="space-y-3">
            <div className="flex items-center gap-2">
              <ClipboardList aria-hidden="true" className="size-4 text-muted-foreground" />
              <h3 id="consumption-record-section" className="text-sm font-semibold text-foreground">
                {t("employeeConsumption.recordInformation")}
              </h3>
            </div>

            <FormGrid columns={3}>
              <FieldBlock label={t("employeeConsumption.consumptionDate")} required>
                <DatePicker
                  value={controller.date}
                  onChange={controller.setDate}
                  placeholder={t("employeeConsumption.consumptionDate")}
                  dir={dir}
                />
              </FieldBlock>
            </FormGrid>
          </section>

          <section aria-labelledby="consumption-lines-section" className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <UserMinus aria-hidden="true" className="size-4 text-muted-foreground" />
                <h3 id="consumption-lines-section" className="text-sm font-semibold text-foreground">
                  {t("employeeConsumption.consumptionLines")}
                </h3>
              </div>
              {!isEditing ? (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  className="gap-1.5"
                  onClick={() =>
                    setLines((current) => [
                      ...current,
                      blankConsumptionLine(controller.lookups.employees, controller.lookups.skus),
                    ])
                  }
                >
                  <Plus aria-hidden="true" className="size-3.5" />
                  {t("employeeConsumption.addLine")}
                </Button>
              ) : null}
            </div>

            <ul className="space-y-3">
              {details.map(({ line, sku, estimatedCost, errors }, index) => (
                <li
                  key={line.id}
                  data-slot="consumption-line-editor"
                  className="rounded-lg border border-border bg-card p-3 sm:p-4"
                >
                  <div className="mb-2 flex items-center justify-between gap-2">
                    <p className="text-xs font-medium text-muted-foreground">
                      {t("employeeConsumption.lineNumber", { number: index + 1 })}
                    </p>
                    {!isEditing && lines.length > 1 ? (
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon-sm"
                        aria-label={t("employeeConsumption.removeLine")}
                        onClick={() => setLines((current) => current.filter((item) => item.id !== line.id))}
                      >
                        <Trash2 aria-hidden="true" className="size-3.5" />
                      </Button>
                    ) : null}
                  </div>

                  <FormGrid columns={2}>
                    <FieldBlock label={t("employeeConsumption.employeeOrEmployeeGroup")} required>
                      <Select
                        value={line.employeeGroup}
                        onValueChange={(value) => patchLine(line.id, { employeeGroup: value })}
                      >
                        <SelectTrigger aria-label={t("employeeConsumption.employee")}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {controller.lookups.employees.map((employee) => (
                            <SelectItem key={employee} value={employee}>{employee}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldBlock>

                    <FieldBlock label={t("employeeConsumption.sku")} required>
                      <Select value={line.skuId} onValueChange={(value) => patchLine(line.id, { skuId: value })}>
                        <SelectTrigger aria-label={t("employeeConsumption.sku")}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {controller.lookups.skus.map((option) => (
                            <SelectItem key={option.id} value={option.id}>{option.name}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </FieldBlock>

                    <FieldBlock label={t("employeeConsumption.quantityInGrams")} required>
                      <Input
                        type="number"
                        min="0"
                        step="1"
                        dir="ltr"
                        className="font-mono"
                        aria-label={t("employeeConsumption.quantityInGrams")}
                        value={line.quantityGrams}
                        onChange={(event) => patchLine(line.id, { quantityGrams: event.target.value })}
                      />
                    </FieldBlock>

                    <FieldBlock label={t("employeeConsumption.notesReason")}>
                      <Textarea
                        aria-label={t("employeeConsumption.notesReason")}
                        className="min-h-9 resize-none"
                        value={line.notes}
                        onChange={(event) => patchLine(line.id, { notes: event.target.value })}
                      />
                    </FieldBlock>
                  </FormGrid>

                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                    <p className="text-xs text-muted-foreground">
                      {t("employeeConsumption.availableStock")}:{" "}
                      <span className="font-mono tabular-nums text-foreground">
                        {formatGrams(sku?.availableUnexpiredGrams ?? 0)}
                      </span>
                      {" · "}
                      {t("employeeConsumption.estimatedCost")}:{" "}
                      <span className="font-mono font-semibold tabular-nums text-foreground">
                        {formatMoney(estimatedCost)}
                      </span>
                    </p>
                    {attempted && errors.length > 0 ? (
                      <FieldError message={errors.map(lineErrorLabel).join(" · ")} />
                    ) : null}
                  </div>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="flex shrink-0 flex-col-reverse gap-2 border-t border-border p-4 sm:flex-row sm:justify-end">
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            {t("employeeConsumption.cancel")}
          </Button>
          <Button type="button" className="gap-1.5" onClick={save}>
            <Save aria-hidden="true" className="size-3.5" />
            {t("employeeConsumption.save")}
          </Button>
        </div>
      </DialogContent>
    </Dialog>
  );
}
