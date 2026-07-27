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
import type { BranchQueueFilters, DirectLineStatus } from "../domain/types";

/** Everything except the contextual Branch filter, which stays in the header. */
type BranchAdvancedFilters = Omit<BranchQueueFilters, "branch">;

const NEUTRAL: BranchAdvancedFilters = {
  // SKU search is no longer offered; the domain contract still accepts it.
  sku: "",
  status: "all",
  partialOnly: false,
  waitingConfirmation: false,
  discrepancyOnly: false,
};

const REFINEMENTS = ["partialOnly", "waitingConfirmation", "discrepancyOnly"] as const;
type RefinementKey = (typeof REFINEMENTS)[number];

export type BranchMegaFilterProps = {
  filters: BranchQueueFilters;
  onApply: (next: BranchAdvancedFilters) => void;
};

/**
 * Advanced Branch Distribution filters behind one control.
 *
 * Reuses the shared `MegaFilter`: values are staged here and committed once on
 * Apply, so the queue is not re-filtered on every keystroke. The Branch
 * dimension is deliberately absent — it is the page's contextual header filter.
 */
export function BranchMegaFilter({ filters, onApply }: BranchMegaFilterProps) {
  const { t } = useFactoryTranslation();
  const read = React.useCallback(
    (): BranchAdvancedFilters => ({
      sku: filters.sku,
      status: filters.status,
      partialOnly: filters.partialOnly,
      waitingConfirmation: filters.waitingConfirmation,
      discrepancyOnly: filters.discrepancyOnly,
    }),
    [filters],
  );
  const [draft, setDraft] = React.useState<BranchAdvancedFilters>(read);

  const activeCount =
    (filters.status !== "all" ? 1 : 0) +
    REFINEMENTS.filter((key) => filters[key]).length;

  function patch<K extends keyof BranchAdvancedFilters>(key: K, value: BranchAdvancedFilters[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  return (
    <FilterField label={t("branchDistribution.moreFilters")} width="auto">
      <MegaFilter
        label={t("branchDistribution.moreFilters")}
        activeCount={activeCount}
        applyLabel={t("branchDistribution.applyFilters")}
        resetLabel={t("branchDistribution.resetFilters")}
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
        <MegaFilterSection title={t("branchDistribution.status")} columns={1}>
          <div className="min-w-0 space-y-1.5">
            <Select
              value={draft.status}
              onValueChange={(value) => patch("status", value as DirectLineStatus | "all")}
            >
              <SelectTrigger aria-label={t("branchDistribution.statusFilter")}>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="all">{t("branchDistribution.allStatuses")}</SelectItem>
                <SelectItem value="GM_APPROVED">{t("branchDistribution.gmApproved")}</SelectItem>
                <SelectItem value="PARTIALLY_DISPATCHED">{t("branchDistribution.partiallyDispatched")}</SelectItem>
                <SelectItem value="DISPATCHED">{t("branchDistribution.dispatched")}</SelectItem>
                <SelectItem value="DISCREPANCY">{t("branchDistribution.discrepancy")}</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t("branchDistribution.refinements")} columns={1}>
          <fieldset className="space-y-2">
            <legend className="sr-only">{t("branchDistribution.refinements")}</legend>
            {(
              [
                ["partialOnly", t("branchDistribution.partialOnly")],
                ["waitingConfirmation", t("branchDistribution.waitingConfirmation")],
                ["discrepancyOnly", t("branchDistribution.discrepancyOnly")],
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
