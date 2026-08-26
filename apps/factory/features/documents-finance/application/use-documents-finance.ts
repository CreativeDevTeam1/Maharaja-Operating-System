"use client";

import * as React from "react";
import { useQuery } from "@tanstack/react-query";
import type {
  AdminDocument,
  BranchRequestResponse,
  DeadLetterSummary,
  EmployeeConsumptionResponse,
  GoodsReceiptDetailResponse,
  InventoryAdjustmentResponse,
  KitchenRequestResponse,
  LocationResponse,
  Sku,
} from "@maharaja/api/factory";
import {
  attachmentsApi,
  branchRequestsApi,
  deadLettersApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  kitchenRequestsApi,
  locationsApi,
  reportExportApi,
  skusApi,
} from "@/lib/api";
import { shortId } from "../../../lib/formatting";
import type {
  DeliveryLedger,
  DocumentsFinanceData,
  DocumentFinanceTab,
  FinanceExportLog,
  FinancePushStatus,
  PurchaseInvoice,
  StockMovement,
  TransferVoucher,
} from "../domain/types";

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
  paymentStatusFilter: string;
  setPaymentStatusFilter: (value: string) => void;
  searchText: string;
  setSearchText: (value: string) => void;
  dateFrom: string;
  setDateFrom: (value: string) => void;
  dateTo: string;
  setDateTo: (value: string) => void;
  minValue: string;
  setMinValue: (value: string) => void;
  maxValue: string;
  setMaxValue: (value: string) => void;
  /** Clears every filter dimension back to its neutral value. */
  resetFilters: () => void;
  filteredInvoices: DocumentsFinanceData["purchaseInvoices"];
  filteredVouchers: DocumentsFinanceData["transferVouchers"];
  filteredMovements: DocumentsFinanceData["stockMovements"];
  filteredLedgers: DocumentsFinanceData["deliveryLedgers"];
  filteredPushLogs: DocumentsFinanceData["financialPushLogs"];
  pushFailures: number;
  awaitingFinanceReviewInvoices: number;
  outstandingAP: number;
  transferVoucherTotal: number;
  status: "loading" | "ready" | "error";
  error: string | null;
  actionError: string | null;
  busy: boolean;
  reload: () => Promise<void>;
  exportCsv: (params?: { entityType?: string; entityId?: string; linkType?: string }) => Promise<void>;
  exportXlsx: (params?: { entityType?: string; entityId?: string; linkType?: string }) => Promise<void>;
  exportPdf: (params?: { entityType?: string; entityId?: string; linkType?: string }) => Promise<void>;
  /** Exports the currently active tab's filtered on-screen rows (not raw attachment metadata). */
  exportReportCsv: () => Promise<void>;
  exportReportXlsx: () => Promise<void>;
  exportReportPdf: () => Promise<void>;
  downloadAttachment: (attachmentId: string, fileName?: string | null) => Promise<void>;
  retryFailedRecord: (recordId: string) => Promise<void>;
  retryLog: (logId: string) => Promise<void>;
};

const EMPTY_DATA: DocumentsFinanceData = {
  purchaseInvoices: [],
  transferVouchers: [],
  stockMovements: [],
  deliveryLedgers: [],
  financialPushLogs: [],
};

function addDays(dateText: string, days: number) {
  const date = new Date(dateText);
  if (Number.isNaN(date.getTime())) return dateText.slice(0, 10);
  date.setUTCDate(date.getUTCDate() + days);
  return date.toISOString().slice(0, 10);
}

function toDate(value?: string | null) {
  return value ? value.slice(0, 10) : "-";
}

function toDateTime(value?: string | null) {
  return value ? value.replace("T", " ").slice(0, 16) : "-";
}

function sum<T>(rows: T[], selector: (row: T) => number) {
  return rows.reduce((total, row) => total + selector(row), 0);
}

function mapOfLocations(rows: LocationResponse[]) {
  return new Map(rows.map((row) => [row.id, row]));
}

function mapOfSkus(rows: Sku[]) {
  return new Map(rows.map((row) => [row.id, row]));
}

function locationLabel(locations: Map<string, LocationResponse>, id?: string | null, fallback = "-") {
  if (!id) return fallback;
  const location = locations.get(id);
  if (!location) return fallback;
  return `${location.code} - ${location.nameEn}`;
}

function skuLabel(skus: Map<string, Sku>, skuId: string) {
  const sku = skus.get(skuId);
  if (!sku) return skuId;
  return `${sku.code} - ${sku.nameEn}`;
}

function invoiceStatus(receipt: GoodsReceiptDetailResponse) {
  if (receipt.status.toLowerCase().includes("void")) return "Closed" as const;
  const dueDate = receipt.lines
    .map((line) => line.dueDate)
    .filter((value): value is string => Boolean(value))
    .sort()[0] ?? addDays(receipt.invoiceDate, 30);
  if (new Date(dueDate).getTime() < Date.now()) return "Overdue" as const;
  return "Posted" as const;
}

function financeStatus(recordId: string, failedIds: Set<string>) {
  return failedIds.has(recordId) ? ("Failed" as const) : ("Pushed" as const);
}

function financeLogRecordType(value: string) {
  const normalized = value.toLowerCase();
  if (normalized.includes("invoice")) return "PurchaseInvoice" as const;
  if (normalized.includes("voucher") || normalized.includes("branch") || normalized.includes("kitchen") || normalized.includes("consumption") || normalized.includes("adjustment")) {
    return "TransferVoucher" as const;
  }
  return "StockMovement" as const;
}

function hrefForRecord(recordType: string, recordId: string) {
  const normalized = recordType.toLowerCase();
  if (normalized.includes("invoice") || normalized.includes("goods")) return `/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(recordId)}`;
  if (normalized.includes("branch")) return "/dashboard/inventory/branch-direct-distribution-queue/dispatch-result";
  if (normalized.includes("kitchen")) return "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result";
  if (normalized.includes("consumption")) return "/dashboard/general-manager/employee-consumption/history";
  if (normalized.includes("adjustment")) return "/dashboard/inventory/inventory-adjustment/approval-status";
  return "/dashboard/inventory/documents-finance-status?tab=push-log";
}

function mapInvoiceUploads(receipts: GoodsReceiptDetailResponse[], documentsByEntityId: Map<string, AdminDocument>, failedIds: Set<string>): PurchaseInvoice[] {
  return receipts
    .slice()
    .sort((a, b) => new Date(b.receivedDateUtc).getTime() - new Date(a.receivedDateUtc).getTime())
    .map((receipt) => {
      const document = documentsByEntityId.get(receipt.purchaseInvoiceId);
      const status = invoiceStatus(receipt);
      const dueDates = receipt.lines.map((line) => line.dueDate).filter((value): value is string => Boolean(value)).sort();
      const paymentTerms = new Set(receipt.lines.map((line) =>
        line.paymentType === "cash" ? "On delivery" : line.paymentTerms === "net-60" ? "Net 60" : line.paymentTerms === "custom" ? "Custom" : "Net 30",
      ));
      const taxStatuses = new Set(receipt.lines.map((line) =>
        line.taxTreatment === "exempt" ? "Exempt" : line.taxTreatment === "zero-rated" ? "Zero-rated" : `Taxable ${line.taxRate ?? receipt.vatRate}%`,
      ));
      return {
        invoiceId: receipt.purchaseInvoiceId,
        invoiceNumber: receipt.invoiceNumber,
        supplier: receipt.supplierName,
        invoiceType: "Standard",
        taxStatus: taxStatuses.size === 1 ? [...taxStatuses][0]! : "Mixed per line",
        paymentTerms: paymentTerms.size === 1 ? [...paymentTerms][0]! : "Mixed per line",
        documentDate: toDate(receipt.invoiceDate),
        dueDate: dueDates[0] ?? toDate(receipt.invoiceDate),
        totalAmount: receipt.totalAmount,
        paidAmount: 0,
        outstandingAmount: receipt.status.toLowerCase().includes("void") ? 0 : receipt.totalAmount,
        paymentStatus: status === "Overdue" ? "Overdue" : "Unpaid",
        status,
        financePushStatus: financeStatus(receipt.purchaseInvoiceId, failedIds),
        attachment: document?.fileName ?? null,
        attachmentId: document?.attachmentId ?? null,
        linkedDeadLetterId: failedIds.has(receipt.purchaseInvoiceId) ? receipt.purchaseInvoiceId : null,
        linkedGoodsReceipt: shortId(receipt.purchaseInvoiceId, "GR"),
        movementSummary: receipt.lines.map((line) => line.skuName).slice(0, 3).join(" · "),
      };
    });
}

function mapBranchVouchers(
  requests: BranchRequestResponse[],
  locations: Map<string, LocationResponse>,
  failedIds: Set<string>,
): { vouchers: TransferVoucher[]; ledgers: DeliveryLedger[]; movements: StockMovement[] } {
  const vouchers: TransferVoucher[] = [];
  const ledgers: DeliveryLedger[] = [];
  const movements: StockMovement[] = [];

  for (const request of requests) {
    const approvedQty = sum(request.lines, (line) => line.approvedQtyG ?? 0);
    const dispatchedQty = sum(request.lines, (line) => line.dispatchedQtyG ?? line.approvedQtyG ?? 0);
    const receivedQty = sum(request.lines, (line) => line.receivedQtyG ?? 0);
    const status = request.receivedAt
      ? receivedQty < dispatchedQty
        ? "Variance"
        : "Reconciled"
      : request.dispatchedAt
        ? "Open balance"
        : "Open";

    ledgers.push({
      ledgerId: shortId(request.id, "DL"),
      requestId: request.externalRequestNumber ?? shortId(request.id, "BR"),
      destination: locationLabel(locations, request.branchLocationId, "Branch"),
      classification: "Branch",
      approvedQuantityGrams: approvedQty,
      dispatchedQuantityGrams: dispatchedQty,
      receivedQuantityGrams: receivedQty,
      remainingBalanceGrams: Math.max(dispatchedQty - receivedQty, 0),
      status,
      lastUpdate: toDateTime(request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt),
    });

    if (request.dispatchVoucherId) {
      vouchers.push({
        voucherId: request.dispatchVoucherId,
        voucherNumber: shortId(request.dispatchVoucherId, "TV"),
        sourceLocation: "Factory Dispatch",
        destinationLocation: locationLabel(locations, request.branchLocationId, "Branch"),
        stockMovementIds: request.lines.map((line) => line.id),
        totalAmount: 0,
        documentDate: toDate(request.dispatchedAt ?? request.submittedAt),
        movementSummary: `${request.lines.length} line${request.lines.length === 1 ? "" : "s"}`,
        status: request.receivedAt ? "Reconciled" : request.dispatchedAt ? "Open" : "Draft",
        financePushStatus: financeStatus(request.dispatchVoucherId, failedIds),
        linkedDeadLetterId: failedIds.has(request.dispatchVoucherId) ? request.dispatchVoucherId : null,
        reason: "Branch Dispatch",
      });
    }
  }

  return { vouchers, ledgers, movements };
}

function mapKitchenVouchers(
  requests: KitchenRequestResponse[],
  skus: Map<string, Sku>,
  locations: Map<string, LocationResponse>,
  failedIds: Set<string>,
): { vouchers: TransferVoucher[]; ledgers: DeliveryLedger[]; movements: StockMovement[] } {
  const vouchers: TransferVoucher[] = [];
  const ledgers: DeliveryLedger[] = [];
  const movements: StockMovement[] = [];

  for (const request of requests) {
    const approvedQty = sum(request.lines, (line) => line.approvedQtyG ?? 0);
    const dispatchedQty = approvedQty;
    const receivedQty = sum(request.lines, (line) => line.approvedQtyG ?? 0);
    const status = request.receivedAt ? "Reconciled" : request.dispatchedAt ? "Open balance" : "Open";

    ledgers.push({
      ledgerId: shortId(request.id, "DL"),
      requestId: shortId(request.id, "KR"),
      destination: "Kitchen",
      classification: "Kitchen",
      approvedQuantityGrams: approvedQty,
      dispatchedQuantityGrams: dispatchedQty,
      receivedQuantityGrams: request.receivedAt ? receivedQty : 0,
      remainingBalanceGrams: request.receivedAt ? 0 : dispatchedQty,
      status,
      lastUpdate: toDateTime(request.receivedAt ?? request.dispatchedAt ?? request.approvedAt ?? request.submittedAt),
    });

    if (request.dispatchVoucherId) {
      vouchers.push({
        voucherId: request.dispatchVoucherId,
        voucherNumber: shortId(request.dispatchVoucherId, "TV"),
        sourceLocation: "Factory Dispatch",
        destinationLocation: "Kitchen",
        stockMovementIds: request.lines.map((line) => line.id),
        totalAmount: 0,
        documentDate: toDate(request.dispatchedAt ?? request.submittedAt),
        movementSummary: `${request.lines.length} line${request.lines.length === 1 ? "" : "s"}`,
        status: request.receivedAt ? "Reconciled" : request.dispatchedAt ? "Open" : "Draft",
        financePushStatus: financeStatus(request.dispatchVoucherId, failedIds),
        linkedDeadLetterId: failedIds.has(request.dispatchVoucherId) ? request.dispatchVoucherId : null,
        reason: "Kitchen Dispatch",
      });
    }

    for (const line of request.lines) {
      movements.push({
        movementId: `${request.id}:${line.id}`,
        movementType: "KITCHEN_DISPATCH",
        sku: skuLabel(skus, line.itemId),
        batchId: null,
        quantityGrams: line.approvedQtyG ?? line.requestedQtyG,
        fromLocation: locationLabel(locations, null, "Factory"),
        toLocation: "Kitchen",
        unitCost: 0,
        totalCost: 0,
        createdAt: toDateTime(request.dispatchedAt ?? request.approvedAt ?? request.submittedAt),
        linkedDocument: shortId(request.id, "KR"),
        linkedDocumentHref: "/dashboard/inventory/kitchen-dispatch-queue/dispatch-result",
        status: request.receivedAt ? "Reconciled" : request.dispatchedAt ? "Open" : "Posted",
      });
    }
  }

  return { vouchers, ledgers, movements };
}

function mapInventoryExitVouchers(
  rows: InventoryAdjustmentResponse[] | EmployeeConsumptionResponse[],
  kind: "Adjustment" | "Employee Consumption",
  skus: Map<string, Sku>,
  locations: Map<string, LocationResponse>,
  failedIds: Set<string>,
): { vouchers: TransferVoucher[]; movements: StockMovement[] } {
  const vouchers: TransferVoucher[] = [];
  const movements: StockMovement[] = [];

  for (const row of rows) {
    if (row.transferVoucherId) {
      vouchers.push({
        voucherId: row.transferVoucherId,
        voucherNumber: shortId(row.transferVoucherId, "TV"),
        sourceLocation: locationLabel(locations, row.sourceLocationId, "Factory"),
        destinationLocation: kind,
        stockMovementIds: row.lines.map((line) => line.id),
        totalAmount: 0,
        documentDate: "consumptionDate" in row ? toDate(row.consumptionDate) : toDate(new Date().toISOString()),
        movementSummary: `${row.lines.length} line${row.lines.length === 1 ? "" : "s"}`,
        status: row.status.toLowerCase().includes("approved") ? "Posted" : row.status.toLowerCase().includes("rejected") ? "Closed" : "Open",
        financePushStatus: financeStatus(row.transferVoucherId, failedIds),
        linkedDeadLetterId: failedIds.has(row.transferVoucherId) ? row.transferVoucherId : null,
        reason: kind === "Adjustment" ? "Adjustment" : "Employee Consumption",
      });
    }

    for (const line of row.lines) {
      movements.push({
        movementId: `${row.id}:${line.id}`,
        movementType: kind === "Adjustment" ? "ADJUSTMENT" : "EMPLOYEE_CONSUMPTION",
        sku: skuLabel(skus, line.skuId),
        batchId: null,
        quantityGrams: line.quantityG,
        fromLocation: locationLabel(locations, row.sourceLocationId, "Factory"),
        toLocation: kind,
        unitCost: 0,
        totalCost: 0,
        createdAt: "consumptionDate" in row ? toDate(row.consumptionDate) : toDateTime(undefined),
        linkedDocument: "adjustmentNumber" in row ? row.adjustmentNumber : row.consumptionNumber,
        linkedDocumentHref: kind === "Adjustment" ? "/dashboard/inventory/inventory-adjustment/approval-status" : "/dashboard/general-manager/employee-consumption/history",
        status: row.status.toLowerCase().includes("approved") ? "Posted" : row.status.toLowerCase().includes("rejected") ? "Closed" : "Open",
      });
    }
  }

  return { vouchers, movements };
}

function mapReceiptMovements(receipts: GoodsReceiptDetailResponse[]): StockMovement[] {
  return receipts.flatMap((receipt) =>
    receipt.lines.map((line) => ({
      movementId: `${receipt.purchaseInvoiceId}:${line.inventoryBatchId}`,
      movementType: "GOODS_RECEIPT" as const,
      sku: `${line.skuCode} - ${line.skuName}`,
      batchId: line.inventoryBatchId,
      quantityGrams: line.quantityReceived,
      fromLocation: receipt.supplierName,
      toLocation: "Factory",
      unitCost: line.unitCost,
      totalCost: line.totalAmount,
      createdAt: toDateTime(receipt.receivedDateUtc),
      linkedDocument: receipt.invoiceNumber,
      linkedDocumentHref: `/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(receipt.purchaseInvoiceId)}`,
      status: receipt.status.toLowerCase().includes("void") ? "Closed" : "Posted",
    })),
  );
}

function buildFinanceLogs(
  invoices: PurchaseInvoice[],
  vouchers: TransferVoucher[],
  deadLetters: DeadLetterSummary[],
): FinanceExportLog[] {
  const amountByRecordId = new Map<string, number>();
  for (const invoice of invoices) amountByRecordId.set(invoice.invoiceId, invoice.totalAmount);
  for (const voucher of vouchers) amountByRecordId.set(voucher.voucherId, voucher.totalAmount);

  const failedLogs = deadLetters.map((row) => ({
    logId: row.id,
    recordType: financeLogRecordType(row.recordType),
    recordId: row.recordId,
    pushStatus: "Failed" as const,
    retryCount: row.attemptCount,
    errorMessage: row.finalError,
    pushedAt: toDateTime(row.deadLetteredAt),
    amount: amountByRecordId.get(row.recordId) ?? 0,
    linkedHref: hrefForRecord(row.recordType, row.recordId),
    deadLetterId: row.id,
  }));

  const successfulInvoiceLogs = invoices
    .filter((row) => row.financePushStatus === "Pushed")
    .map((row) => ({
      logId: `${row.invoiceId}:success`,
      recordType: "PurchaseInvoice" as const,
      recordId: row.invoiceId,
      pushStatus: "Success" as const,
      retryCount: 0,
      errorMessage: null,
      pushedAt: row.documentDate,
      amount: row.totalAmount,
      linkedHref: `/dashboard/inventory/goods-receipts/saved?id=${encodeURIComponent(row.invoiceId)}`,
      deadLetterId: null,
    }));

  const successfulVoucherLogs = vouchers
    .filter((row) => row.financePushStatus === "Pushed")
    .map((row) => ({
      logId: `${row.voucherId}:success`,
      recordType: "TransferVoucher" as const,
      recordId: row.voucherId,
      pushStatus: "Success" as const,
      retryCount: 0,
      errorMessage: null,
      pushedAt: row.documentDate,
      amount: row.totalAmount,
      linkedHref: hrefForRecord(row.reason, row.voucherId),
      deadLetterId: null,
    }));

  return [...failedLogs, ...successfulInvoiceLogs, ...successfulVoucherLogs].sort((a, b) => b.pushedAt.localeCompare(a.pushedAt));
}

type ExportColumn = { key: string; labelEn: string; labelAr: string };

const TAB_EXPORT_COLUMNS: Record<DocumentFinanceTab, ExportColumn[]> = {
  invoices: [
    { key: "invoiceId", labelEn: "Document ID", labelAr: "معرف المستند" },
    { key: "invoiceNumber", labelEn: "Invoice Number", labelAr: "رقم الفاتورة" },
    { key: "supplier", labelEn: "Supplier", labelAr: "المورد" },
    { key: "movementSummary", labelEn: "SKU Summary", labelAr: "ملخص الأصناف" },
    { key: "totalAmount", labelEn: "Total Amount", labelAr: "المبلغ الإجمالي" },
    { key: "status", labelEn: "Status", labelAr: "الحالة" },
    { key: "financePushStatus", labelEn: "Sent to Finance", labelAr: "أُرسل إلى المالية" },
    { key: "documentDate", labelEn: "Created Date", labelAr: "تاريخ الإنشاء" },
  ],
  vouchers: [
    { key: "voucherId", labelEn: "Voucher ID", labelAr: "معرف السند" },
    { key: "voucherNumber", labelEn: "Voucher Number", labelAr: "رقم السند" },
    { key: "reason", labelEn: "Reason", labelAr: "السبب" },
    { key: "sourceLocation", labelEn: "Source", labelAr: "المصدر" },
    { key: "destinationLocation", labelEn: "Destination", labelAr: "الوجهة" },
    { key: "totalAmount", labelEn: "Total Amount", labelAr: "المبلغ الإجمالي" },
    { key: "status", labelEn: "Status", labelAr: "الحالة" },
    { key: "financePushStatus", labelEn: "Sent to Finance", labelAr: "أُرسل إلى المالية" },
    { key: "documentDate", labelEn: "Document Date", labelAr: "تاريخ المستند" },
  ],
  movements: [
    { key: "movementId", labelEn: "Movement ID", labelAr: "معرف الحركة" },
    { key: "movementType", labelEn: "Type", labelAr: "النوع" },
    { key: "sku", labelEn: "SKU", labelAr: "الصنف" },
    { key: "quantityGrams", labelEn: "Quantity (g)", labelAr: "الكمية (جم)" },
    { key: "fromLocation", labelEn: "From", labelAr: "من" },
    { key: "toLocation", labelEn: "To", labelAr: "إلى" },
    { key: "totalCost", labelEn: "Total Cost", labelAr: "التكلفة الإجمالية" },
    { key: "status", labelEn: "Status", labelAr: "الحالة" },
    { key: "createdAt", labelEn: "Created At", labelAr: "أُنشئ في" },
  ],
  ledgers: [
    { key: "ledgerId", labelEn: "Ledger ID", labelAr: "معرف السجل" },
    { key: "requestId", labelEn: "Request", labelAr: "الطلب" },
    { key: "destination", labelEn: "Destination", labelAr: "الوجهة" },
    { key: "classification", labelEn: "Classification", labelAr: "التصنيف" },
    { key: "approvedQuantityGrams", labelEn: "Approved (g)", labelAr: "المعتمد (جم)" },
    { key: "dispatchedQuantityGrams", labelEn: "Dispatched (g)", labelAr: "المُرسَل (جم)" },
    { key: "receivedQuantityGrams", labelEn: "Received (g)", labelAr: "المستلم (جم)" },
    { key: "remainingBalanceGrams", labelEn: "Remaining (g)", labelAr: "المتبقي (جم)" },
    { key: "status", labelEn: "Status", labelAr: "الحالة" },
    { key: "lastUpdate", labelEn: "Last Update", labelAr: "آخر تحديث" },
  ],
  "push-log": [
    { key: "logId", labelEn: "Log ID", labelAr: "معرف السجل" },
    { key: "recordType", labelEn: "Record Type", labelAr: "نوع السجل" },
    { key: "recordId", labelEn: "Record ID", labelAr: "معرف السجل" },
    { key: "pushStatus", labelEn: "Push Status", labelAr: "حالة الإرسال" },
    { key: "retryCount", labelEn: "Retry Count", labelAr: "عدد المحاولات" },
    { key: "amount", labelEn: "Amount", labelAr: "المبلغ" },
    { key: "pushedAt", labelEn: "Pushed At", labelAr: "أُرسل في" },
  ],
};

const TAB_EXPORT_TITLES: Record<DocumentFinanceTab, { en: string; ar: string }> = {
  invoices: { en: "Purchase Invoices", ar: "فواتير الشراء" },
  vouchers: { en: "Transfer Vouchers", ar: "سندات التحويل" },
  movements: { en: "Stock Movements", ar: "حركات المخزون" },
  ledgers: { en: "Delivery Ledgers", ar: "سجلات التسليم" },
  "push-log": { en: "Finance Push Log", ar: "سجل إرسال المالية" },
};

function cellToString(value: unknown): string {
  if (value === null || value === undefined) return "";
  return String(value);
}

function buildExportRows(
  tab: DocumentFinanceTab,
  filtered: {
    invoices: DocumentsFinanceData["purchaseInvoices"];
    vouchers: DocumentsFinanceData["transferVouchers"];
    movements: DocumentsFinanceData["stockMovements"];
    ledgers: DocumentsFinanceData["deliveryLedgers"];
    pushLogs: DocumentsFinanceData["financialPushLogs"];
  },
): string[][] {
  const columns = TAB_EXPORT_COLUMNS[tab];
  const rows =
    tab === "invoices" ? filtered.invoices
    : tab === "vouchers" ? filtered.vouchers
    : tab === "movements" ? filtered.movements
    : tab === "ledgers" ? filtered.ledgers
    : filtered.pushLogs;
  return rows.map((row) => columns.map((column) => cellToString((row as Record<string, unknown>)[column.key])));
}

function withinDateRange(dateText: string, from: string, to: string): boolean {
  if (!from && !to) return true;
  const value = dateText.slice(0, 10);
  if (from && value < from) return false;
  if (to && value > to) return false;
  return true;
}

function withinValueRange(amount: number, min: string, max: string): boolean {
  if (min && amount < Number(min)) return false;
  if (max && amount > Number(max)) return false;
  return true;
}

function matchesSearch(haystacks: Array<string | undefined | null>, search: string): boolean {
  if (!search.trim()) return true;
  const needle = search.trim().toLowerCase();
  return haystacks.some((value) => value?.toLowerCase().includes(needle));
}

function createDownload(blob: Blob, fileName: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

export function useDocumentsFinance(): DocumentsFinanceState {
  const [data, setData] = React.useState<DocumentsFinanceData>(EMPTY_DATA);
  const [tab, setTabState] = React.useState<DocumentFinanceTab>("invoices");
  const [docTypeFilter, setDocTypeFilter] = React.useState("all");
  const [statusFilter, setStatusFilter] = React.useState("all");
  const [pushFilter, setPushFilter] = React.useState<FinancePushStatus | "all">("all");
  const [searchText, setSearchText] = React.useState("");
  const [dateFrom, setDateFrom] = React.useState("");
  const [dateTo, setDateTo] = React.useState("");
  const [minValue, setMinValue] = React.useState("");
  const [maxValue, setMaxValue] = React.useState("");
  const [paymentStatusFilter, setPaymentStatusFilter] = React.useState("all");
  const [status, setStatus] = React.useState<"loading" | "ready" | "error">("loading");
  const [error, setError] = React.useState<string | null>(null);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const [busy, setBusy] = React.useState(false);
  const deadLetterIdByRecordId = React.useRef(new Map<string, string>());
  const deadLetterIdByLogId = React.useRef(new Map<string, string>());

  const query = useQuery({
    queryKey: ["documents-finance"],
    queryFn: async (): Promise<DocumentsFinanceData> => {
      const [receipts, branchRequests, kitchenRequests, adjustments, consumptions, deadLetters, locations, skus, documentsResponse] = await Promise.all([
        goodsReceiptsApi.list({ limit: 100, offset: 0 }).catch(() => [] as GoodsReceiptDetailResponse[]),
        branchRequestsApi.list({ limit: 100, offset: 0 }).catch(() => [] as BranchRequestResponse[]),
        kitchenRequestsApi.list({ limit: 100, offset: 0 }).catch(() => [] as KitchenRequestResponse[]),
        inventoryAdjustmentsApi.list({ limit: 100, offset: 0 }).catch(() => [] as InventoryAdjustmentResponse[]),
        employeeConsumptionsApi.list({ limit: 100, offset: 0 }).catch(() => [] as EmployeeConsumptionResponse[]),
        deadLettersApi.list({ destination: "Financial", limit: 100 }).catch(() => [] as DeadLetterSummary[]),
        locationsApi.list({ isActive: true }).catch(() => [] as LocationResponse[]),
        skusApi.list({ includeInactive: true }).catch(() => [] as Sku[]),
        factoryAdminApi.documents({ limit: 500 }).catch(() => ({ totalCount: 0, items: [] as AdminDocument[] })),
      ]);

      const locationsById = mapOfLocations(locations);
      const skusById = mapOfSkus(skus);
      const documentsByEntityId = new Map(documentsResponse.items.map((item) => [item.entityId, item]));
      const failedRecordIds = new Set(deadLetters.map((row) => row.recordId));
      deadLetterIdByRecordId.current = new Map(deadLetters.map((row) => [row.recordId, row.id]));

      const invoices = mapInvoiceUploads(receipts, documentsByEntityId, failedRecordIds).map((row) => ({
        ...row,
        linkedDeadLetterId: deadLetterIdByRecordId.current.get(row.invoiceId) ?? null,
      }));
      const branch = mapBranchVouchers(branchRequests, locationsById, failedRecordIds);
      const kitchen = mapKitchenVouchers(kitchenRequests, skusById, locationsById, failedRecordIds);
      const adjustmentData = mapInventoryExitVouchers(adjustments, "Adjustment", skusById, locationsById, failedRecordIds);
      const consumptionData = mapInventoryExitVouchers(consumptions, "Employee Consumption", skusById, locationsById, failedRecordIds);
      const vouchers = [...branch.vouchers, ...kitchen.vouchers, ...adjustmentData.vouchers, ...consumptionData.vouchers].map((row) => ({
        ...row,
        linkedDeadLetterId: deadLetterIdByRecordId.current.get(row.voucherId) ?? null,
      }));
      const movements = [
        ...mapReceiptMovements(receipts),
        ...branch.movements,
        ...kitchen.movements,
        ...adjustmentData.movements,
        ...consumptionData.movements,
      ].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const ledgers = [...branch.ledgers, ...kitchen.ledgers].sort((a, b) => b.lastUpdate.localeCompare(a.lastUpdate));
      const financialPushLogs = buildFinanceLogs(invoices, vouchers, deadLetters);
      deadLetterIdByLogId.current = new Map(financialPushLogs.filter((row) => row.deadLetterId).map((row) => [row.logId, row.deadLetterId as string]));

      return {
        purchaseInvoices: invoices,
        transferVouchers: vouchers,
        stockMovements: movements,
        deliveryLedgers: ledgers,
        financialPushLogs,
      };
    },
  });

  React.useEffect(() => {
    if (query.isLoading) return;
    if (query.isError) {
      setError(query.error instanceof Error ? query.error.message : "Failed to load document and finance data.");
      setStatus("error");
      setData(EMPTY_DATA);
      return;
    }
    if (query.data) {
      setData(query.data);
      setStatus("ready");
      setError(null);
    }
  }, [query.isLoading, query.isError, query.data, query.error]);

  const load = React.useCallback(async () => {
    await query.refetch();
  }, [query]);

  React.useEffect(() => {
    if (typeof window === "undefined") return;
    const params = new URLSearchParams(window.location.search);
    const next = params.get("tab");
    if (next !== "invoices" && next !== "vouchers" && next !== "movements" && next !== "ledgers" && next !== "push-log") return;
    let active = true;
    queueMicrotask(() => {
      if (active) setTabState(next);
    });
    return () => {
      active = false;
    };
  }, []);

  /** Clears every filter dimension back to its neutral value. */
  const resetFilters = React.useCallback(() => {
    setDocTypeFilter("all");
    setStatusFilter("all");
    setPushFilter("all");
    setPaymentStatusFilter("all");
    setSearchText("");
    setDateFrom("");
    setDateTo("");
    setMinValue("");
    setMaxValue("");
  }, []);

  const setTab = React.useCallback((next: DocumentFinanceTab) => {
    setTabState(next);
    resetFilters();
    setActionError(null);
  }, [resetFilters]);

  const filteredInvoices = React.useMemo(
    () =>
      data.purchaseInvoices.filter((row) => {
        if (docTypeFilter !== "all" && row.invoiceType !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false;
        if (paymentStatusFilter !== "all" && row.paymentStatus !== paymentStatusFilter) return false;
        if (!withinDateRange(row.documentDate, dateFrom, dateTo)) return false;
        if (!withinValueRange(row.totalAmount, minValue, maxValue)) return false;
        if (!matchesSearch([row.supplier, row.invoiceNumber, row.movementSummary, row.invoiceId], searchText)) return false;
        return true;
      }),
    [data.purchaseInvoices, docTypeFilter, statusFilter, pushFilter, paymentStatusFilter, dateFrom, dateTo, minValue, maxValue, searchText],
  );

  const filteredVouchers = React.useMemo(
    () =>
      data.transferVouchers.filter((row) => {
        if (docTypeFilter !== "all" && row.reason !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (pushFilter !== "all" && row.financePushStatus !== pushFilter) return false;
        if (!withinDateRange(row.documentDate, dateFrom, dateTo)) return false;
        if (!withinValueRange(row.totalAmount, minValue, maxValue)) return false;
        if (!matchesSearch([row.voucherNumber, row.sourceLocation, row.destinationLocation, row.voucherId], searchText)) return false;
        return true;
      }),
    [data.transferVouchers, docTypeFilter, statusFilter, pushFilter, dateFrom, dateTo, minValue, maxValue, searchText],
  );

  const filteredMovements = React.useMemo(
    () =>
      data.stockMovements.filter((row) => {
        if (docTypeFilter !== "all" && row.movementType !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (!withinDateRange(row.createdAt, dateFrom, dateTo)) return false;
        if (!withinValueRange(row.totalCost, minValue, maxValue)) return false;
        if (!matchesSearch([row.sku, row.linkedDocument, row.fromLocation, row.toLocation], searchText)) return false;
        return true;
      }),
    [data.stockMovements, docTypeFilter, statusFilter, dateFrom, dateTo, minValue, maxValue, searchText],
  );

  const filteredLedgers = React.useMemo(
    () =>
      data.deliveryLedgers.filter((row) => {
        if (docTypeFilter !== "all" && row.classification !== docTypeFilter) return false;
        if (statusFilter !== "all" && row.status !== statusFilter) return false;
        if (!withinDateRange(row.lastUpdate, dateFrom, dateTo)) return false;
        if (!matchesSearch([row.requestId, row.destination, row.ledgerId], searchText)) return false;
        return true;
      }),
    [data.deliveryLedgers, docTypeFilter, statusFilter, dateFrom, dateTo, searchText],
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

  const runAction = React.useCallback(async (action: () => Promise<void>) => {
    setBusy(true);
    setActionError(null);
    try {
      await action();
    } catch (cause) {
      setActionError(cause instanceof Error ? cause.message : "Action failed.");
    } finally {
      setBusy(false);
    }
  }, []);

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
    paymentStatusFilter,
    setPaymentStatusFilter,
    searchText,
    setSearchText,
    dateFrom,
    setDateFrom,
    dateTo,
    setDateTo,
    minValue,
    setMinValue,
    maxValue,
    setMaxValue,
    resetFilters,
    filteredInvoices,
    filteredVouchers,
    filteredMovements,
    filteredLedgers,
    filteredPushLogs,
    pushFailures: data.financialPushLogs.filter((row) => row.pushStatus === "Failed").length,
    awaitingFinanceReviewInvoices: data.purchaseInvoices.filter((row) => row.paymentStatus === "Overdue" || row.financePushStatus !== "Pushed").length,
    outstandingAP: data.purchaseInvoices.reduce((total, row) => total + Math.max(0, row.outstandingAmount), 0),
    transferVoucherTotal: data.transferVouchers.reduce((total, row) => total + row.totalAmount, 0),
    status,
    error,
    actionError,
    busy,
    reload: load,
    exportCsv: async (params = {}) =>
      runAction(async () => {
        const csv = await factoryAdminApi.documentsExportCsv(params);
        createDownload(new Blob([csv], { type: "text/csv;charset=utf-8" }), "factory-documents.csv");
      }),
    exportXlsx: async (params = {}) =>
      runAction(async () => {
        const blob = await factoryAdminApi.documentsExportXlsx(params);
        createDownload(blob, "factory-documents.xlsx");
      }),
    exportPdf: async (params = {}) =>
      runAction(async () => {
        const blob = await factoryAdminApi.documentsExportPdf(params);
        createDownload(blob, "factory-documents.pdf");
      }),
    exportReportCsv: async () =>
      runAction(async () => {
        const columns = TAB_EXPORT_COLUMNS[tab];
        const rows = buildExportRows(tab, {
          invoices: filteredInvoices,
          vouchers: filteredVouchers,
          movements: filteredMovements,
          ledgers: filteredLedgers,
          pushLogs: filteredPushLogs,
        });
        const csv = new Blob(
          [
            [columns.map((c) => c.labelEn).join(","), ...rows.map((row) => row.map((cell) => `"${cell.replace(/"/g, '""')}"`).join(","))].join("\n"),
          ],
          { type: "text/csv;charset=utf-8" },
        );
        createDownload(csv, `${TAB_EXPORT_TITLES[tab].en.toLowerCase().replace(/\s+/g, "-")}.csv`);
      }),
    exportReportXlsx: async () =>
      runAction(async () => {
        const title = TAB_EXPORT_TITLES[tab];
        const blob = await reportExportApi.xlsx({
          titleEn: title.en,
          titleAr: title.ar,
          columns: TAB_EXPORT_COLUMNS[tab],
          rows: buildExportRows(tab, {
            invoices: filteredInvoices,
            vouchers: filteredVouchers,
            movements: filteredMovements,
            ledgers: filteredLedgers,
            pushLogs: filteredPushLogs,
          }),
        });
        createDownload(blob, `${title.en.toLowerCase().replace(/\s+/g, "-")}.xlsx`);
      }),
    exportReportPdf: async () =>
      runAction(async () => {
        const title = TAB_EXPORT_TITLES[tab];
        const blob = await reportExportApi.pdf({
          titleEn: title.en,
          titleAr: title.ar,
          columns: TAB_EXPORT_COLUMNS[tab],
          rows: buildExportRows(tab, {
            invoices: filteredInvoices,
            vouchers: filteredVouchers,
            movements: filteredMovements,
            ledgers: filteredLedgers,
            pushLogs: filteredPushLogs,
          }),
        });
        createDownload(blob, `${title.en.toLowerCase().replace(/\s+/g, "-")}.pdf`);
      }),
    downloadAttachment: async (attachmentId, fileName) =>
      runAction(async () => {
        const blob = await attachmentsApi.download(attachmentId);
        createDownload(blob, fileName || `attachment-${attachmentId}.bin`);
      }),
    retryFailedRecord: async (recordId) =>
      runAction(async () => {
        const deadLetterId = deadLetterIdByRecordId.current.get(recordId);
        if (!deadLetterId) throw new Error("No failed finance export record was found for this document.");
        await deadLettersApi.retry(deadLetterId);
        await load();
      }),
    retryLog: async (logId) =>
      runAction(async () => {
        const deadLetterId = deadLetterIdByLogId.current.get(logId);
        if (!deadLetterId) throw new Error("This finance export entry cannot be retried.");
        await deadLettersApi.retry(deadLetterId);
        await load();
      }),
  };
}
