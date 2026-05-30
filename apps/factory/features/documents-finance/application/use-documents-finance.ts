"use client";

import * as React from "react";
import type { DocumentsFinanceData, DocumentFinanceTab, FinancePushStatus } from "../domain/types";
import { mockDocumentsFinanceData } from "../infrastructure/mock-documents-finance-data";

export type DocumentsFinanceState = {
  data: DocumentsFinanceData;
  tab: DocumentFinanceTab;
  setTab: (tab: DocumentFinanceTab) => void;
  docTypeFilter: string;
  setDocTypeFilter: (value: string) => void;
  statusFilter: string;
  setStatusFilter: (value: string) => void;
  pushFilter: FinancePushStatus | "all";
  setPushFilter: (value: FinancePushStatus | "all") => void;
  filteredInvoices: DocumentsFinanceData["purchaseInvoices"];
  filteredVouchers: DocumentsFinanceData["transferVouchers"];
  filteredMovements: DocumentsFinanceData["stockMovements"];
  filteredLedgers: DocumentsFinanceData["deliveryLedgers"];
  filteredPushLogs: DocumentsFinanceData["financialPushLogs"];
  pushFailures: number;
  awaitingFinanceReviewInvoices: number;
  outstandingAP: number;
  transferVoucherTotal: number;
};

export function useDocumentsFinance(): DocumentsFinanceState {
  const data = mockDocumentsFinanceData;

  const [tab, setTabState] = React.useState<DocumentFinanceTab>("invoices");
  const [docTypeFilter, setDocTypeFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [pushFilter, setPushFilter] = React.useState<FinancePushStatus | "all">("all");

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const next = params.get("tab");
    if (next === "invoices" || next === "vouchers" || next === "movements" || next === "ledgers" || next === "push-log") {
      setTabState(next);
    }
  }, []);

  const setTab = React.useCallback((next: DocumentFinanceTab) => {
    setTabState(next);
    setDocTypeFilter("all");
    setStatusFilter("all");
    setPushFilter("all");
  }, []);

  const filteredInvoices = React.useMemo(
    () =>
      data.purchaseInvoices.filter((row) => {
        if (docTypeFilter !== "all" && row.invoiceType !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false;
        return true;
      }),
    [data.purchaseInvoices, docTypeFilter, statusFilter, pushFilter],
  );

  const filteredVouchers = React.useMemo(
    () =>
      data.transferVouchers.filter((row) => {
        if (docTypeFilter !== "all" && row.reason !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false;
        return true;
      }),
    [data.transferVouchers, docTypeFilter, statusFilter, pushFilter],
  );

  const filteredMovements = React.useMemo(
    () =>
      data.stockMovements.filter((row) => {
        if (docTypeFilter !== "all" && row.movementType !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        return true;
      }),
    [data.stockMovements, docTypeFilter, statusFilter],
  );

  const filteredLedgers = React.useMemo(
    () =>
      data.deliveryLedgers.filter((row) => {
        if (docTypeFilter !== "all" && row.classification !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        return true;
      }),
    [data.deliveryLedgers, docTypeFilter, statusFilter],
  );

  const filteredPushLogs = React.useMemo(
    () =>
      data.financialPushLogs.filter((row) => {
        if (docTypeFilter !== "all" && row.recordType !== docTypeFilter) return false;
        if (pushFilter !== "all") {
          if (pushFilter === "Pushed" && row.pushStatus !== "Success") return false;
          if (pushFilter === "Failed" && row.pushStatus !== "Failed") return false;
          if (pushFilter === "Pending") return false;
        }
        return true;
      }),
    [data.financialPushLogs, docTypeFilter, pushFilter],
  );

  const pushFailures = data.financialPushLogs.filter((row) => row.pushStatus === "Failed").length;
  const awaitingFinanceReviewInvoices = data.purchaseInvoices.filter((row) => row.paymentStatus === "Overdue").length;
  const outstandingAP = data.purchaseInvoices.reduce((sum, row) => sum + Math.max(0, row.outstandingAmount), 0);
  const transferVoucherTotal = data.transferVouchers.reduce((sum, row) => sum + row.totalAmount, 0);

  return {
    data,
    tab,
    setTab,
    docTypeFilter,
    setDocTypeFilter,
    statusFilter,
    setStatusFilter,
    pushFilter,
    setPushFilter,
    filteredInvoices,
    filteredVouchers,
    filteredMovements,
    filteredLedgers,
    filteredPushLogs,
    pushFailures,
    awaitingFinanceReviewInvoices,
    outstandingAP,
    transferVoucherTotal,
  };
}
