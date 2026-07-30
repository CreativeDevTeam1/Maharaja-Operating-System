"use client";

import * as React from "react";
import {
  Checkbox,
  MegaFilter,
  MegaFilterSection,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import { FilterField } from "@/components";
import { useFactoryTranslation } from "@/lib";
import type { DispatchQueueFilters, Priority, RequestStatus } from "../domain/types";

/** Which of the two request sets the single table renders. */
export type DispatchQueueView = "approved" | "dispatched";

/** Everything except the contextual Kitchen filter, which stays in the header. */
export type DispatchAdvancedFilters = Omit<DispatchQueueFilters, "kitchen"> & {
  view: DispatchQueueView;
};

const NEUTRAL: DispatchAdvancedFilters = {
  status: "all",
  priority: "all",
  // SKU search is no longer offered; the domain contract still accepts it.
  sku: "",
  partialOnly: false,
  over48Only: false,
  view: "approved",
};

const REFINEMENTS = ["partialOnly", "over48Only"] as const;
type RefinementKey = (typeof REFINEMENTS)[number];

export type DispatchMegaFilterProps = {
  filters: DispatchQueueFilters;
  view: DispatchQueueView;
  onApply: (next: DispatchAdvancedFilters) => void;
};

/**
 * Advanced Distribution Queue filters behind one control.
 *
 * Reuses the shared `MegaFilter`: values are staged here and committed once on
 * Apply. The Kitchen dimension is deliberately absent — it is the page's
 * contextual header filter. The queue-state selector lives here because it
 * narrows which request set the single table renders.
 */
export function DispatchMegaFilter({ filters, view, onApply }: DispatchMegaFilterProps) {
  const { t } = useFactoryTranslation();
  const read = React.useCallback(
    (): DispatchAdvancedFilters => ({
      status: filters.status,
      priority: filters.priority,
      sku: filters.sku,
      partialOnly: filters.partialOnly,
      over48Only: filters.over48Only,
      view,
    }),
    [filters, view],
  );
  const [draft, setDraft] = React.useState<DispatchAdvancedFilters>(read);

  const activeCount =
    (view !== "approved" ? 1 : 0) +
    (filters.status !== "all" ? 1 : 0) +
    (filters.priority !== "all" ? 1 : 0) +
    REFINEMENTS.filter((key) => filters[key]).length;

  function patch<K extends keyof DispatchAdvancedFilters>(key: K, value: DispatchAdvancedFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <FilterField label={t("kitchenDispatch.moreFilters")} width="auto">
      <MegaFilter
        label={t("kitchenDispatch.moreFilters")}
        activeCount={activeCount}
        applyLabel={t("kitchenDispatch.applyFilters")}
        resetLabel={t("kitchenDispatch.resetFilters")}
        // Re-seed from the applied values so a cancelled edit is discarded.
        onOpenChange={(open) => {
          if (open) setDraft(read());
        }}
        onApply={() => onApply(draft)}
        onReset={() => {
          setDraft(NEUTRAL);
          onApply(NEUTRAL);
        }}
      >
        <MegaFilterSection title={t("kitchenDispatch.queueState")} columns={1}>
          <div className="min-w-0 space-y-1.5">
            <Select value={draft.view} onValueChange={(value) => patch("view", value as DispatchQueueView)}>
              <SelectTrigger aria-label={t("kitchenDispatch.queueState")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="approved">{t("kitchenDispatch.readyToDispatch")}</SelectItem>
                <SelectItem value="dispatched">{t("kitchenDispatch.awaitingKitchenConfirmation")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t("kitchenDispatch.status")}>
          <div className="min-w-0 space-y-1.5">
            <Select
              value={draft.status}
              onValueChange={(value) => patch("status", value as RequestStatus | "all")}
            >
              <SelectTrigger aria-label={t("kitchenDispatch.statusFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("kitchenDispatch.allStatuses")}</SelectItem>
                <SelectItem value="APPROVED">{t("kitchenDispatch.approved")}</SelectItem>
                <SelectItem value="PARTIALLY_FULFILLED">{t("kitchenDispatch.partiallyFulfilled_2")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="min-w-0 space-y-1.5">
            <Select
              value={draft.priority}
              onValueChange={(value) => patch("priority", value as Priority | "all")}
            >
              <SelectTrigger aria-label={t("kitchenDispatch.priorityFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("kitchenDispatch.allPriorities")}</SelectItem>
                <SelectItem value="Critical">{t("kitchenDispatch.critical")}</SelectItem>
                <SelectItem value="High">{t("kitchenDispatch.high")}</SelectItem>
                <SelectItem value="Normal">{t("kitchenDispatch.normal")}</SelectItem>
                <SelectItem value="Low">{t("kitchenDispatch.low")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t("kitchenDispatch.refinements")} columns={1}>
          <fieldset className="space-y-2">
            <legend className="sr-only">{t("kitchenDispatch.refinements")}</legend>
            {(
              [
                ["partialOnly", t("kitchenDispatch.partialOnly")],
                ["over48Only", t("kitchenDispatch.over48hOnly")],
              ] as [RefinementKey, string][]
            ).map(([key, label]) => (
              <label key={key} className="flex cursor-pointer items-center gap-2.5 text-sm">
                <Checkbox
                  checked={draft[key]}
                  onCheckedChange={(checked) => patch(key, checked === true)}
                />
                {label}
              </label>
            ))}
          </fieldset>
        </MegaFilterSection>
      </MegaFilter>
    </FilterField>
  );
}
