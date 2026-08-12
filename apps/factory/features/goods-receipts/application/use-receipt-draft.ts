"use client";

import * as React from "react";
import { calculateTotals, detailLines, type LineDetail, type ReceiptTotals } from "../domain/calculations";
import { calculateBlockingErrors, isFinanceWarning } from "../domain/validation";
import type {
  BlockingErrorKey,
  ReceiptDraft,
  ReceiptLineInput,
  ReceiptLookups,
  SavedReceiptDetail,
  SkuOption,
  SupplierOption,
} from "../domain/types";
import { goodsReceiptService, newLineId } from "../infrastructure";

const INITIAL_LOOKUPS: ReceiptLookups = { suppliers: [], skus: [], receivingLocations: [], duplicateInvoiceNumbers: [] };

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

function newReceiptLine(sku?: SkuOption): ReceiptLineInput {
  return {
    id: newLineId(),
    skuId: sku?.id ?? "",
    quantityGrams: "",
    unitPrice: "",
    expiryDate: "",
    perishable: sku?.perishable ?? false,
  };
}

/** A blank line for the dialog to start editing from. */
export function blankReceiptLine(sku?: SkuOption): ReceiptLineInput {
  return newReceiptLine(sku);
}

export type InvoiceTypeOption = {
  value: ReceiptDraft["invoiceType"];
  label: string;
};

export type ReceiptDraftController = {
  loading: boolean;
  isDirty: boolean;
  lookups: ReceiptLookups;
  draft: ReceiptDraft;
  details: LineDetail[];
  totals: ReceiptTotals;
  supplier: SupplierOption | undefined;
  blockingErrors: BlockingErrorKey[];
  financeWarning: boolean;
  validated: boolean;
  saving: boolean;
  saveError: string | null;
  saveResult: SavedReceiptDetail | null;
  setSupplierId(id: string): void;
  setLocationId(id: string): void;
  setInvoiceNumber(value: string): void;
  setInvoiceDate(value: string): void;
  setInvoiceType(value: ReceiptDraft["invoiceType"]): void;
  setPaymentTerms(value: ReceiptDraft["paymentTerms"]): void;
  setDueDate(value: string): void;
  setAttachment(file: File | null): void;
  updateLine(id: string, patch: Partial<ReceiptLineInput>): void;
  addLine(): void;
  upsertLines(lines: ReceiptLineInput[]): void;
  removeLine(id: string): void;
  setValidated(value: boolean): void;
  save(invoiceTypeOptions: InvoiceTypeOption[]): Promise<SavedReceiptDetail | null>;
};

function draftSignature(draft: ReceiptDraft) {
  return JSON.stringify({
    ...draft,
    attachment: draft.attachment ? { name: draft.attachment.name, size: draft.attachment.size } : null,
  });
}

export function useReceiptDraft(): ReceiptDraftController {
  const [loading, setLoading] = React.useState(true);
  const [lookups, setLookups] = React.useState<ReceiptLookups>(INITIAL_LOOKUPS);
  const [draft, setDraft] = React.useState<ReceiptDraft>({
    supplierId: "",
    locationId: "",
    invoiceNumber: "",
    invoiceDate: todayIsoDate(),
    invoiceType: "cash-tax",
    paymentTerms: "net-30",
    dueDate: "",
    attachment: null,
    attachmentError: null,
    // The workflow starts empty; lines are added through the dialog.
    lines: [],
  });
  const [validated, setValidated] = React.useState(false);
  const [saving, setSaving] = React.useState(false);
  const [saveError, setSaveError] = React.useState<string | null>(null);
  const [saveResult, setSaveResult] = React.useState<SavedReceiptDetail | null>(null);
  const [baseline, setBaseline] = React.useState<string | null>(null);

  React.useEffect(() => {
    let cancelled = false;
    goodsReceiptService
      .getLookups()
      .then((next) => {
        if (cancelled) return;
        setLookups(next);
        setDraft((current) => {
          const initialized = {
            ...current,
            supplierId: next.suppliers[0]?.id ?? "",
            locationId: next.receivingLocations.find((location) => location.isDefault)?.id ?? next.receivingLocations[0]?.id ?? "",
            lines: [],
          };
          setBaseline(draftSignature(initialized));
          return initialized;
        });
        setLoading(false);
      })
      .catch(() => {
        if (cancelled) return;
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const details = React.useMemo(() => detailLines(draft.lines, lookups.skus), [draft.lines, lookups.skus]);
  const totals = React.useMemo(() => calculateTotals(details), [details]);
  const supplier = lookups.suppliers.find((s) => s.id === draft.supplierId);
  const isDirty = !loading && baseline !== null && draftSignature(draft) !== baseline;
  const financeWarning = isFinanceWarning(totals.totalValue);
  const blockingErrors = React.useMemo(
    () => calculateBlockingErrors({ draft, details, supplier }),
    [draft, details, supplier],
  );

  const clearSaveResult = React.useCallback(() => {
    setSaveResult(null);
    setSaveError(null);
  }, []);

  const setSupplierId = React.useCallback(
    (id: string) => {
      clearSaveResult();
      setDraft((current) => ({ ...current, supplierId: id }));
    },
    [clearSaveResult],
  );

  const setInvoiceNumber = React.useCallback(
    (value: string) => {
      clearSaveResult();
      setDraft((current) => ({ ...current, invoiceNumber: value }));
    },
    [clearSaveResult],
  );

  const setInvoiceDate = React.useCallback(
    (value: string) => {
      clearSaveResult();
      setDraft((current) => ({ ...current, invoiceDate: value }));
    },
    [clearSaveResult],
  );

  const setLocationId = React.useCallback(
    (id: string) => {
      clearSaveResult();
      setDraft((current) => ({ ...current, locationId: id }));
    },
    [clearSaveResult],
  );

  const setInvoiceType = React.useCallback((value: ReceiptDraft["invoiceType"]) => {
    setDraft((current) => ({ ...current, invoiceType: value }));
  }, []);

  const setPaymentTerms = React.useCallback((value: ReceiptDraft["paymentTerms"]) => {
    setDraft((current) => ({ ...current, paymentTerms: value }));
  }, []);

  const setDueDate = React.useCallback((value: string) => {
    setDraft((current) => ({ ...current, dueDate: value }));
  }, []);

  const setAttachment = React.useCallback(
    (file: File | null) => {
      clearSaveResult();
      setDraft((current) => ({
        ...current,
        attachment: file ? { name: file.name, size: file.size, file } : null,
        attachmentError: file?.name.toLowerCase().includes("fail") ? "Upload failure" : null,
      }));
    },
    [clearSaveResult],
  );

  const updateLine = React.useCallback(
    (id: string, patch: Partial<ReceiptLineInput>) => {
      clearSaveResult();
      setDraft((current) => ({
        ...current,
        lines: current.lines.map((line) => {
          if (line.id !== id) return line;
          const next = { ...line, ...patch };
          if (patch.skuId) {
            const sku = lookups.skus.find((item) => item.id === patch.skuId);
            // See receipt-line-dialog: perishability only drives whether expiry is
            // required. A typed expiry is never discarded.
            next.perishable = sku?.perishable ?? false;
          }
          return next;
        }),
      }));
    },
    [clearSaveResult, lookups.skus],
  );

  const addLine = React.useCallback(() => {
    setDraft((current) => ({ ...current, lines: [...current.lines, newReceiptLine()] }));
  }, []);

  const removeLine = React.useCallback((id: string) => {
    // Removing the last line is allowed: the page falls back to its empty state.
    setDraft((current) => ({ ...current, lines: current.lines.filter((line) => line.id !== id) }));
  }, []);

  /**
   * Commits a batch of dialog-staged lines. Lines the draft already knows are
   * replaced in place (edit); the rest are appended (add).
   */
  const upsertLines = React.useCallback(
    (incoming: ReceiptLineInput[]) => {
      clearSaveResult();
      setDraft((current) => {
        const byId = new Map(incoming.map((line) => [line.id, line]));
        const known = new Set(current.lines.map((line) => line.id));
        return {
          ...current,
          lines: [
            ...current.lines.map((line) => byId.get(line.id) ?? line),
            ...incoming.filter((line) => !known.has(line.id)),
          ],
        };
      });
    },
    [clearSaveResult],
  );

  const save = React.useCallback(
    async (invoiceTypeOptions: InvoiceTypeOption[]) => {
      setValidated(true);
      setSaveResult(null);
      setSaveError(null);
      if (blockingErrors.length > 0) return null;
      setSaving(true);
      try {
        const result = await goodsReceiptService.save({
          draft,
          supplier,
          details,
          totalQuantity: totals.totalQuantity,
          totalValue: totals.totalValue,
          financeWarning,
          invoiceTypeLabel: invoiceTypeOptions.find((option) => option.value === draft.invoiceType)?.label ?? draft.invoiceType,
        });
        setSaveResult(result);
        return result;
      } catch (error) {
        setSaveError(error instanceof Error ? error.message : "Unable to save receipt.");
        return null;
      } finally {
        setSaving(false);
      }
    },
    [blockingErrors.length, details, draft, financeWarning, supplier, totals.totalQuantity, totals.totalValue],
  );

  return {
    loading,
    isDirty,
    lookups,
    draft,
    details,
    totals,
    supplier,
    blockingErrors,
    financeWarning,
    validated,
    saving,
    saveError,
    saveResult,
    setSupplierId,
    setLocationId,
    setInvoiceNumber,
    setInvoiceDate,
    setInvoiceType,
    setPaymentTerms,
    setDueDate,
    setAttachment,
    updateLine,
    addLine,
    upsertLines,
    removeLine,
    setValidated,
    save,
  };
}
