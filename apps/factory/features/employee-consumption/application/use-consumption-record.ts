"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import { detailConsumptionLines, summarizeConsumption, type ConsumptionLineDetail } from "../domain/calculations";
import { formatDateValue } from "../domain/formatting";
import type { ConsumptionLine, ConsumptionLookups, ConsumptionResult, ConsumptionSkuOption } from "../domain/types";
import { employeeConsumptionService } from "../infrastructure";

const INITIAL_LOOKUPS: ConsumptionLookups = { skus: [] };

function uniqueLookupOptions(next: ConsumptionLookups): ConsumptionLookups {
  return {
    skus: [...new Map(next.skus.map((sku) => [sku.id, sku])).values()],
  };
}

/** A blank line for the dialog to start editing from. */
export function blankConsumptionLine(skus: ConsumptionSkuOption[]): ConsumptionLine {
  return newLine(skus);
}

function newLine(skus: ConsumptionSkuOption[]): ConsumptionLine {
  return {
    id: newConsumptionLineId(),
    skuId: skus[0]?.id ?? "",
    quantityGrams: "1000",
    notes: "",
  };
}

function newConsumptionLineId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) return crypto.randomUUID();
  return Math.random().toString(36).slice(2);
}

export type ConsumptionRecordController = {
  loading: boolean;
  lookups: ConsumptionLookups;
  date: string;
  setDate(value: string): void;
  lines: ConsumptionLine[];
  details: ConsumptionLineDetail[];
  totalQuantity: number;
  totalEstimatedCost: number;
  hasErrors: boolean;
  expiredSkippedCount: number;
  submitting: boolean;
  draftSaved: boolean;
  submitted: boolean;
  error: string | null;
  updateLine(id: string, patch: Partial<ConsumptionLine>): void;
  addLine(): void;
  upsertLines(lines: ConsumptionLine[]): void;
  removeLine(id: string): void;
  saveDraft(): void;
  submit(): Promise<ConsumptionResult | null>;
};

export function useConsumptionRecord(): ConsumptionRecordController {
  const [date, setDate] = React.useState(formatDateValue(new Date()));
  const [lines, setLines] = React.useState<ConsumptionLine[]>([]);
  const [submitted, setSubmitted] = React.useState(false);
  const [draftSaved, setDraftSaved] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [submitError, setSubmitError] = React.useState<string | null>(null);

  const lookupsQuery = useQuery({
    queryKey: ["employee-consumption-lookups"],
    queryFn: () => employeeConsumptionService.getLookups(),
  });

  const loading = lookupsQuery.isLoading;
  const lookups = lookupsQuery.data ? uniqueLookupOptions(lookupsQuery.data) : INITIAL_LOOKUPS;

  const lookupsError = lookupsQuery.isError
    ? lookupsQuery.error instanceof Error ? lookupsQuery.error.message : "Failed to load employee consumption lookups."
    : null;
  const error = submitError ?? lookupsError;

  const details = React.useMemo(() => detailConsumptionLines(lines, lookups.skus), [lines, lookups.skus]);
  const summary = React.useMemo(() => summarizeConsumption(details), [details]);

  const updateLine = React.useCallback((id: string, patch: Partial<ConsumptionLine>) => {
    setSubmitted(false);
    setDraftSaved(false);
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }, []);

  const addLine = React.useCallback(() => {
    setLines((current) => [...current, newLine(lookups.skus)]);
  }, [lookups.skus]);

  const removeLine = React.useCallback((id: string) => {
    // Removing the last line is allowed: the page falls back to its empty state.
    setLines((current) => current.filter((line) => line.id !== id));
  }, []);

  /**
   * Commits a batch of dialog-staged lines. Lines the record already knows are
   * replaced in place (edit); the rest are appended (add).
   */
  const upsertLines = React.useCallback((incoming: ConsumptionLine[]) => {
    setSubmitted(false);
    setDraftSaved(false);
    setLines((current) => {
      const byId = new Map(incoming.map((line) => [line.id, line]));
      const known = new Set(current.map((line) => line.id));
      return [
        ...current.map((line) => byId.get(line.id) ?? line),
        ...incoming.filter((line) => !known.has(line.id)),
      ];
    });
  }, []);

  const saveDraft = React.useCallback(() => setDraftSaved(true), []);

  const submit = React.useCallback(async () => {
    if (summary.hasErrors) return null;
    setSubmitting(true);
    setSubmitError(null);
    try {
      const result = await employeeConsumptionService.submit({
        date,
        details,
        totalQuantity: summary.totalQuantity,
        totalEstimatedCost: summary.totalEstimatedCost,
      });
      setSubmitted(true);
      return result;
    } catch (cause) {
      setSubmitError(cause instanceof Error ? cause.message : "Failed to submit employee consumption.");
      return null;
    } finally {
      setSubmitting(false);
    }
  }, [date, details, summary.hasErrors, summary.totalEstimatedCost, summary.totalQuantity]);

  return {
    loading,
    lookups,
    date,
    setDate,
    lines,
    details,
    totalQuantity: summary.totalQuantity,
    totalEstimatedCost: summary.totalEstimatedCost,
    hasErrors: summary.hasErrors,
    expiredSkippedCount: summary.expiredSkippedCount,
    submitting,
    draftSaved,
    submitted,
    error,
    updateLine,
    addLine,
    upsertLines,
    removeLine,
    saveDraft,
    submit,
  };
}
