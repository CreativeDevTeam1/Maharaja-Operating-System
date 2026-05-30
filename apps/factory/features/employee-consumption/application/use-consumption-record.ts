"use client";

import * as React from "react";
import { detailConsumptionLines, summarizeConsumption, type ConsumptionLineDetail } from "../domain/calculations";
import { formatDateValue } from "../domain/formatting";
import type { ConsumptionLine, ConsumptionLookups, ConsumptionResult, ConsumptionSkuOption } from "../domain/types";
import { EmployeeConsumptionService } from "./consumption-service";
import { MockEmployeeConsumptionRepository, newConsumptionLineId } from "../infrastructure/mock-consumption-repository";

const service = new EmployeeConsumptionService(new MockEmployeeConsumptionRepository());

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

  React.useEffect(() => {
    let cancelled = false;
    service.getLookups().then((next) => {
      if (cancelled) return;
      setLookups(next);
      setLines([newLine(next.employees, next.skus)]);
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
    try {
      const result = await service.submit({
        date,
        details,
        totalQuantity: summary.totalQuantity,
        totalEstimatedCost: summary.totalEstimatedCost,
      });
      setSubmitted(true);
      return result;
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
    updateLine,
    addLine,
    removeLine,
    saveDraft,
    submit,
  };
}
