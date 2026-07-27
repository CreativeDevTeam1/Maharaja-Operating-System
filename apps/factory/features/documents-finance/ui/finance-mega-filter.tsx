"use client";

import * as React from "react";
import {
  Input,
  Label,
  MegaFilter,
  MegaFilterSection,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@maharaja/ui";
import { useFactoryTranslation } from "@/lib";
import type { DocumentsFinanceState } from "../application/use-documents-finance";

/** The advanced dimensions the mega filter stages before committing. */
type FinanceFilterDraft = {
  searchText: string;
  dateFrom: string;
  dateTo: string;
  minValue: string;
  maxValue: string;
  paymentStatusFilter: string;
  docTypeFilter: string;
  statusFilter: string;
};

const NEUTRAL: FinanceFilterDraft = {
  searchText: "",
  dateFrom: "",
  dateTo: "",
  minValue: "",
  maxValue: "",
  paymentStatusFilter: "all",
  docTypeFilter: "all",
  statusFilter: "all",
};

function readDraft(state: DocumentsFinanceState): FinanceFilterDraft {
  return {
    searchText: state.searchText,
    dateFrom: state.dateFrom,
    dateTo: state.dateTo,
    minValue: state.minValue,
    maxValue: state.maxValue,
    paymentStatusFilter: state.paymentStatusFilter,
    docTypeFilter: state.docTypeFilter,
    statusFilter: state.statusFilter,
  };
}

/**
 * Advanced Finance filters behind one control.
 *
 * Replaces the page-level Filters card: the cross-cutting dimensions (search,
 * date range, value range) live here for every tab, and the Purchase Invoices
 * tab additionally carries its Type, Status, and Payment-status dimensions —
 * which is why those three are no longer separate header controls.
 *
 * Dimensions a tab already exposes as its own visible header control are never
 * repeated here, so there is exactly one control per filter.
 */
export function FinanceMegaFilter({ state }: { state: DocumentsFinanceState }) {
  const { t, isRtl } = useFactoryTranslation();
  const [draft, setDraft] = React.useState<FinanceFilterDraft>(() => readDraft(state));

  const isInvoices = state.tab === "invoices";

  function patch<K extends keyof FinanceFilterDraft>(key: K, value: FinanceFilterDraft[K]) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  // Only the dimensions this tab actually surfaces here count towards the badge.
  const activeCount =
    (state.searchText ? 1 : 0) +
    (state.dateFrom ? 1 : 0) +
    (state.dateTo ? 1 : 0) +
    (state.minValue ? 1 : 0) +
    (state.maxValue ? 1 : 0) +
    (isInvoices && state.paymentStatusFilter !== "all" ? 1 : 0) +
    (isInvoices && state.docTypeFilter !== "all" ? 1 : 0) +
    (isInvoices && state.statusFilter !== "all" ? 1 : 0);

  function apply() {
    state.setSearchText(draft.searchText);
    state.setDateFrom(draft.dateFrom);
    state.setDateTo(draft.dateTo);
    state.setMinValue(draft.minValue);
    state.setMaxValue(draft.maxValue);
    if (isInvoices) {
      state.setPaymentStatusFilter(draft.paymentStatusFilter);
      state.setDocTypeFilter(draft.docTypeFilter);
      state.setStatusFilter(draft.statusFilter);
    }
  }

  function reset() {
    setDraft(NEUTRAL);
    state.resetFilters();
  }

  return (
    <div className="w-full min-w-0 space-y-1.5">
      <Label className="block text-start text-xs">{t("documentsFinance.moreFilters")}</Label>
      <MegaFilter
        label={t("documentsFinance.moreFilters")}
        activeCount={activeCount}
        applyLabel={t("documentsFinance.applyFilters")}
        resetLabel={t("documentsFinance.resetFilters")}
        // Re-seed from the applied values so a cancelled edit is discarded.
        onOpenChange={(open) => {
          if (open) setDraft(readDraft(state));
        }}
        onApply={apply}
        onReset={reset}
      >
        <MegaFilterSection title={t("documentsFinance.search")} columns={1}>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="finance-filter-search">
              {t("documentsFinance.searchSupplierSkuNumber")}
            </Label>
            <Input
              id="finance-filter-search"
              value={draft.searchText}
              onChange={(event) => patch("searchText", event.target.value)}
              placeholder={t("documentsFinance.typeToSearch")}
            />
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t("documentsFinance.dateRange")}>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="finance-filter-date-from">
              {t("documentsFinance.fromDate")}
            </Label>
            <Input
              id="finance-filter-date-from"
              type="date"
              value={draft.dateFrom}
              onChange={(event) => patch("dateFrom", event.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="finance-filter-date-to">
              {t("documentsFinance.toDate")}
            </Label>
            <Input
              id="finance-filter-date-to"
              type="date"
              value={draft.dateTo}
              onChange={(event) => patch("dateTo", event.target.value)}
            />
          </div>
        </MegaFilterSection>

        <MegaFilterSection title={t("documentsFinance.valueRange")}>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="finance-filter-min">
              {t("documentsFinance.minValue")}
            </Label>
            <Input
              id="finance-filter-min"
              type="number"
              min="0"
              dir="ltr"
              value={draft.minValue}
              onChange={(event) => patch("minValue", event.target.value)}
            />
          </div>
          <div className="min-w-0 space-y-1.5">
            <Label className="block text-start text-xs" htmlFor="finance-filter-max">
              {t("documentsFinance.maxValue")}
            </Label>
            <Input
              id="finance-filter-max"
              type="number"
              min="0"
              dir="ltr"
              value={draft.maxValue}
              onChange={(event) => patch("maxValue", event.target.value)}
            />
          </div>
        </MegaFilterSection>

        {isInvoices ? (
          <MegaFilterSection title={t("documentsFinance.invoiceDetails")}>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("documentsFinance.type")}</Label>
              <Select dir={isRtl ? "rtl" : "ltr"} value={draft.docTypeFilter} onValueChange={(value) => patch("docTypeFilter", value)}>
                <SelectTrigger aria-label={t("documentsFinance.type")}><SelectValue /></SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">{t("documentsFinance.allTypes")}</SelectItem>
                  <SelectItem value="Standard">{t("documentsFinance.standard")}</SelectItem>
                  <SelectItem value="Credit Note">{t("documentsFinance.creditNote")}</SelectItem>
                  <SelectItem value="Debit Note">{t("documentsFinance.debitNote")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1.5">
              <Label className="block text-start text-xs">{t("documentsFinance.status")}</Label>
              <Select dir={isRtl ? "rtl" : "ltr"} value={draft.statusFilter} onValueChange={(value) => patch("statusFilter", value)}>
                <SelectTrigger aria-label={t("documentsFinance.status")}><SelectValue /></SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">{t("documentsFinance.allStatuses")}</SelectItem>
                  <SelectItem value="Paid">{t("documentsFinance.paid")}</SelectItem>
                  <SelectItem value="Partially paid">{t("documentsFinance.partiallyPaid")}</SelectItem>
                  <SelectItem value="Overdue">{t("documentsFinance.overdue")}</SelectItem>
                  <SelectItem value="Posted">{t("documentsFinance.posted")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="min-w-0 space-y-1.5 sm:col-span-2">
              <Label className="block text-start text-xs">{t("documentsFinance.paymentStatus")}</Label>
              <Select
                dir={isRtl ? "rtl" : "ltr"}
                value={draft.paymentStatusFilter}
                onValueChange={(value) => patch("paymentStatusFilter", value)}
              >
                <SelectTrigger aria-label={t("documentsFinance.paymentStatus")}><SelectValue /></SelectTrigger>
                <SelectContent align="start">
                  <SelectItem value="all">{t("documentsFinance.all")}</SelectItem>
                  <SelectItem value="Unpaid">{t("documentsFinance.unpaid")}</SelectItem>
                  <SelectItem value="Partially paid">{t("documentsFinance.partiallyPaid")}</SelectItem>
                  <SelectItem value="Paid">{t("documentsFinance.paid")}</SelectItem>
                  <SelectItem value="Overdue">{t("documentsFinance.overdue")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </MegaFilterSection>
        ) : null}
      </MegaFilter>
    </div>
  );
}
