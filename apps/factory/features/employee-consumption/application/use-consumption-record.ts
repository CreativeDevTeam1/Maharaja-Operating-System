"use client";

import * as React from "react";
import { detailConsumptionLines, summarizeConsumption, type ConsumptionLineDetail } from "../domain/calculations";
import { formatDateValue } from "../domain/formatting";
import type { ConsumptionLine, ConsumptionLookups, ConsumptionResult, ConsumptionSkuOption } from "../domain/types";
import { employeeConsumptionService } from "../infrastructure";

const INITIAL_LOOKUPS: ConsumptionLookups = { employees: [], skus: [] };

function newLine(employees: string[], skus: ConsumptionSkuOption[]): ConsumptionLine {
  return {
    id: newConsumptionLineId(),
    employeeGroup: employees[0] ?? "",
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
  removeLine(id: string): void;
  saveDraft(): void;
  submit(): Promise<ConsumptionResult | null>;
};

export function useConsumptionRecord(): ConsumptionRecordController {
  const [loading, setLoading] = React.useState(true);
  const [lookups, setLookups] = React.useState<ConsumptionLookups>(INITIAL_LOOKUPS);
  const [date, setDate] = React.useState(formatDateValue(new Date()));
  const [lines, setLines] = React.useState<ConsumptionLine[]>([]);
  const [submitted, setSubmitted] = React.useState(false);
  const [draftSaved, setDraftSaved] = React.useState(false);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    employeeConsumptionService
      .getLookups()
      .then((next) => {
        if (cancelled) return;
        setLookups(next);
        setLines([newLine(next.employees, next.skus)]);
        setLoading(false);
      })
      .catch((cause) => {
        if (cancelled) return;
        setError(cause instanceof Error ? cause.message : "Failed to load employee consumption lookups.");
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const details = React.useMemo(() => detailConsumptionLines(lines, lookups.skus), [lines, lookups.skus]);
  const summary = React.useMemo(() => summarizeConsumption(details), [details]);

  const updateLine = React.useCallback((id: string, patch: Partial<ConsumptionLine>) => {
    setSubmitted(false);
    setDraftSaved(false);
    setLines((current) => current.map((line) => (line.id === id ? { ...line, ...patch } : line)));
  }, []);

  const addLine = React.useCallback(() => {
    setLines((current) => [...current, newLine(lookups.employees, lookups.skus)]);
  }, [lookups.employees, lookups.skus]);

  const removeLine = React.useCallback((id: string) => {
    setLines((current) => (current.length === 1 ? current : current.filter((line) => line.id !== id)));
  }, []);

  const saveDraft = React.useCallback(() => setDraftSaved(true), []);

  const submit = React.useCallback(async () => {
    if (summary.hasErrors) return null;
    setSubmitting(true);
    setError(null);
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
      setError(cause instanceof Error ? cause.message : "Failed to submit employee consumption.");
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
    removeLine,
    saveDraft,
    submit,
  };
}
