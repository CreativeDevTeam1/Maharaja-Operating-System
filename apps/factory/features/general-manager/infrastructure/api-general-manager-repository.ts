import type {
  ApprovalQueueItem,
  AttendanceRecordResponse,
  BranchRequestResponse,
  CurrentStockResponse,
  EmployeeConsumptionResponse,
  GoodsReceiptEditRequestResponse,
  InventoryAdjustmentResponse,
  KitchenDiscrepancyDisposition,
  KitchenRequestResponse,
  ProductionBatchResponse,
  Sku,
} from "@maharaja/api/factory";
import {
  attendanceApi,
  branchRequestsApi,
  deadLettersApi,
  employeeConsumptionsApi,
  factoryAdminApi,
  factoryApiClient,
  goodsReceiptsApi,
  inventoryAdjustmentsApi,
  inventoryApi,
  kitchenRequestsApi,
  productionBatchesApi,
  skusApi,
} from "@/lib/api";
import { emptyAdminAnalyticsResponse, parseSummary, shortId, userName } from "@/lib";


import type { GeneralManagerRepository } from "../application/general-manager-service";
import type { GeneralManagerWorkspace, GmApproval, GmApprovalType, GmDiscrepancy, GmOperationalSignal, GmRisk } from "../domain/types";

function typeFromBackend(value: string): GmApprovalType {
  if (value === "goods_receipt_edit") return "Goods Receipt Edit";
  if (value === "KitchenRequest" || value === "kitchen_request") return "Kitchen Request";
  if (value === "InventoryAdjustment" || value === "inventory_adjustment") return "Inventory Adjustment";
  if (value === "EmployeeConsumption" || value === "employee_consumption" || value === "consumption") return "Employee Consumption";
  if (value === "BranchRequest" || value === "branch_request") return "Branch Distribution";
  if (value === "Theft" || value === "Spoilage") return "Spoilage / Theft";
  return "Inventory Adjustment";
}

async function toGoodsReceiptEditApproval(item: ApprovalQueueItem): Promise<GmApproval> {
  const detail: GoodsReceiptEditRequestResponse = await goodsReceiptsApi.getEditRequest(item.requestId);
  const receipt = await goodsReceiptsApi.get(detail.purchaseInvoiceId);
  const oldByBatch = new Map(receipt.lines.map((line) => [line.inventoryBatchId, line]));
  const oldTotal = receipt.lines.reduce((sum, line) => sum + line.totalAmount, 0);
  const newTotal = detail.lines.reduce((sum, line) => {
    const old = oldByBatch.get(line.inventoryBatchId);
    return sum + line.quantityReceived * line.unitCost * (1 + (old?.taxRate ?? 0) / 100);
  }, 0);
  return {
    id: item.requestId,
    type: "Goods Receipt Edit",
    requester: await userName(item.submittedByUserId),
    department: "Inventory",
    summary: `${receipt.invoiceNumber} → ${detail.proposedInvoiceNumber}`,
    amountImpact: Math.abs(newTotal - oldTotal),
    quantityGrams: detail.lines.reduce((sum, line) => sum + line.quantityReceived, 0),
    risk: "High",
    status: "Pending",
    ageMinutes: ageSince(item.submittedAt),
    notes: detail.reason,
    evidenceStatus: "Not applicable",
    lines: detail.lines.map((line) => {
      const old = oldByBatch.get(line.inventoryBatchId);
      return {
        lineId: line.inventoryBatchId,
        skuId: old?.skuId ?? line.inventoryBatchId,
        skuCode: old?.skuCode ?? line.inventoryBatchId,
        quantityGrams: line.quantityReceived,
        availableStockGrams: old?.quantityReceived ?? 0,
      };
    }),
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
  };
}

function riskFor(item: ApprovalQueueItem): GmRisk {
  if ((item.requestType === "InventoryAdjustment" || item.requestType === "inventory_adjustment") && item.summary.toUpperCase().includes("THEFT")) return "Critical";
  if (item.requestType === "InventoryAdjustment" || item.requestType === "inventory_adjustment") return "High";
  if (item.requestType === "EmployeeConsumption" || item.requestType === "employee_consumption" || item.requestType === "consumption") return "Medium";
  return "High";
}

function departmentFor(item: ApprovalQueueItem): GmApproval["department"] {
  if (item.requestType === "KitchenRequest" || item.requestType === "kitchen_request") return "Main Kitchen";
  if (item.requestType === "EmployeeConsumption" || item.requestType === "employee_consumption" || item.requestType === "consumption") return "Warehouse";
  return "Inventory";
}

/** Age in minutes — the unit words are chosen at render time by `formatDuration`. */
function ageSince(value: string) {
  const then = new Date(value).getTime();
  if (!Number.isFinite(then)) return 0;
  return Math.max(0, Math.floor((Date.now() - then) / 60_000));
}

function sumQuantity(lines: Array<{ quantityG: number }>) {
  return lines.reduce((total, line) => total + line.quantityG, 0);
}

const MAIN_INVENTORY_CODE = "FACTORY-MAIN";

async function toKitchenApproval(
  item: ApprovalQueueItem,
  detail: KitchenRequestResponse,
  currentStock: CurrentStockResponse[],
  skuById: Map<string, Sku>,
): Promise<GmApproval> {
  const lines = detail.lines.map((line) => {
    const stock = currentStock.find((row) => row.skuId === line.itemId && row.locationCode === MAIN_INVENTORY_CODE);
    return {
      lineId: line.id,
      skuId: line.itemId,
      skuCode: stock?.skuCode ?? skuById.get(line.itemId)?.code ?? line.itemId,
      quantityGrams: line.requestedQtyG,
      availableStockGrams: stock?.quantityG ?? 0,
      earliestExpiry: stock?.earliestExpiry ?? null,
    };
  });
  const amountImpact = detail.lines.reduce((total, line) => {
    const stock = currentStock.find((row) => row.skuId === line.itemId && row.locationCode === MAIN_INVENTORY_CODE);
    return total + line.requestedQtyG * (stock?.currentWacPerG ?? 0);
  }, 0);

  return {
    id: item.requestId,
    type: "Kitchen Request",
    requester: await userName(item.submittedByUserId),
    department: "Main Kitchen",
    ...parseSummary(item.summary),
    amountImpact,
    quantityGrams: lines.reduce((total, line) => total + line.quantityGrams, 0),
    risk: riskFor(item),
    status: item.status === "SUBMITTED" || item.status === "Submitted" ? "Pending" : "Escalated",
    ageMinutes: ageSince(item.submittedAt),
    sourceLocationId: MAIN_INVENTORY_CODE,
    notes: null,
    evidenceStatus: "Not applicable",
    lines,
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
    partialApprovePath: `/api/factory/kitchen/requests/${item.requestId}/approve-partial`,
    decisionReason: detail.decisionReason ?? detail.rejectionReason ?? null,
  };
}

async function toBranchApproval(
  item: ApprovalQueueItem,
  detail: BranchRequestResponse,
  currentStock: CurrentStockResponse[],
  skuById: Map<string, Sku>,
): Promise<GmApproval> {
  const lines = detail.lines.map((line) => {
    const stock =
      currentStock.find((row) => row.skuId === line.skuId && row.locationId === line.sourceLocationId) ??
      currentStock.find((row) => row.skuId === line.skuId && row.locationCode === MAIN_INVENTORY_CODE);
    return {
      lineId: line.id,
      skuId: line.skuId,
      skuCode: stock?.skuCode ?? skuById.get(line.skuId)?.code ?? line.skuId,
      quantityGrams: line.requestedQtyG,
      availableStockGrams: stock?.quantityG ?? 0,
      earliestExpiry: stock?.earliestExpiry ?? null,
    };
  });
  const amountImpact = detail.lines.reduce((total, line) => {
    const stock = currentStock.find((row) => row.skuId === line.skuId && row.locationId === line.sourceLocationId);
    return total + line.requestedQtyG * (stock?.currentWacPerG ?? 0);
  }, 0);
  const sourceCodes = Array.from(
    new Set(
      detail.lines
        .map((line) => currentStock.find((row) => row.locationId === line.sourceLocationId)?.locationCode ?? line.sourceLocationId)
        .filter(Boolean),
    ),
  );

  return {
    id: item.requestId,
    type: "Branch Distribution",
    requester: await userName(item.submittedByUserId),
    department: "Inventory",
    ...parseSummary(item.summary),
    amountImpact,
    quantityGrams: lines.reduce((total, line) => total + line.quantityGrams, 0),
    risk: riskFor(item),
    status: item.status === "SUBMITTED" || item.status === "Submitted" ? "Pending" : "Escalated",
    ageMinutes: ageSince(item.submittedAt),
    sourceLocationId: sourceCodes.join(", ") || MAIN_INVENTORY_CODE,
    notes: null,
    evidenceStatus: "Not applicable",
    lines,
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
    partialApprovePath: `/api/factory/branch-requests/${item.requestId}/approve-partial`,
    decisionReason: detail.decisionReason ?? detail.rejectionReason ?? null,
  };
}

function sumStockValue(rows: CurrentStockResponse[]) {
  return rows.reduce((total, row) => total + row.stockValue, 0);
}

function todayIsoDate() {
  return new Date().toISOString().slice(0, 10);
}

async function toApproval(
  item: ApprovalQueueItem,
  detail?: EmployeeConsumptionResponse | InventoryAdjustmentResponse,
  currentStock: CurrentStockResponse[] = [],
): Promise<GmApproval> {
  const quantityGrams = detail ? sumQuantity(detail.lines) : 0;
  const reference =
    detail && "consumptionNumber" in detail
      ? detail.consumptionNumber
      : detail && "adjustmentNumber" in detail
        ? detail.adjustmentNumber
        : undefined;
  const sourceLocationId = detail?.sourceLocationId ?? null;
  const lines = detail?.lines.map((line) => {
    const stock = currentStock.find((row) => row.skuId === line.skuId && row.locationId === sourceLocationId);
    return {
      skuId: line.skuId,
      skuCode: stock?.skuCode ?? line.skuId,
      quantityGrams: line.quantityG,
      availableStockGrams: stock?.quantityG ?? 0,
    };
  }) ?? [];
  const amountImpact = lines.reduce((total, line) => {
    const stock = currentStock.find((row) => row.skuId === line.skuId && row.locationId === sourceLocationId);
    return total + line.quantityGrams * (stock?.currentWacPerG ?? 0);
  }, 0);
  const adjustmentType = detail && "adjustmentNumber" in detail
    && (detail.reasonCode === "THEFT" || detail.reasonCode === "SPOILAGE")
    ? "Spoilage / Theft"
    : typeFromBackend(item.requestType);

  return {
    id: item.requestId,
    type: adjustmentType,
    requester: await userName(item.submittedByUserId),
    department: departmentFor(item),
    ...parseSummary(reference && !item.summary.includes(reference) ? `${item.summary} (${reference})` : item.summary),
    amountImpact,
    quantityGrams,
    risk: riskFor(item),
    status: item.status === "Submitted" ? "Pending" : "Escalated",
    ageMinutes: ageSince(item.submittedAt),
    sourceLocationId,
    notes: detail?.notes ?? null,
    evidenceStatus: "Not applicable",
    lines,
    approvePath: item.approvePath,
    rejectPath: item.rejectPath,
    decisionReason: decisionReasonFor(detail),
  };
}

function decisionReasonFor(detail?: EmployeeConsumptionResponse | InventoryAdjustmentResponse) {
  if (!detail) return null;
  return detail.rejectionReason ?? null;
}

function adjustmentQueueItem(row: InventoryAdjustmentResponse): ApprovalQueueItem {
  return {
    requestId: row.id,
    requestType: "InventoryAdjustment",
    status: row.status,
    submittedByUserId: "Inventory Manager",
    submittedAt: new Date().toISOString(),
    summary: `${row.reasonCode} adjustment ${row.adjustmentNumber}`,
    detailPath: `/api/factory/inventory-adjustments/${row.id}`,
    approvePath: `/api/factory/inventory-adjustments/${row.id}/approve`,
    rejectPath: `/api/factory/inventory-adjustments/${row.id}/reject`,
  };
}

function consumptionQueueItem(row: EmployeeConsumptionResponse): ApprovalQueueItem {
  return {
    requestId: row.id,
    requestType: "EmployeeConsumption",
    status: row.status,
    submittedByUserId: "Inventory Manager",
    submittedAt: row.consumptionDate,
    summary: `Employee consumption ${row.consumptionNumber}`,
    detailPath: `/api/factory/employee-consumptions/${row.id}`,
    approvePath: `/api/factory/employee-consumptions/${row.id}/approve`,
    rejectPath: `/api/factory/employee-consumptions/${row.id}/reject`,
  };
}

function assertBackendDecisionPath(path: string) {
  if (!path.startsWith("/api/factory/")) {
    throw new Error(`Unsupported approval path: ${path}`);
  }
  return path;
}

async function safeList<T>(loader: () => Promise<T[]>): Promise<T[]> {
  try {
    return await loader();
  } catch {
    return [];
  }
}

function ageSinceIso(value: string | undefined | null) {
  return value ? ageSince(value) : 0;
}

async function toDiscrepancy(
  item: KitchenRequestResponse,
  source: GmDiscrepancy["source"],
  reference: string,
): Promise<GmDiscrepancy> {
  return {
    id: item.id,
    source,
    reference,
    summaryKey: "generalManager.discrepancy.quantityMismatch",
    submittedBy: await userName(item.requestedByUserId),
    ageMinutes: ageSinceIso(item.submittedAt),
    closeDiscrepancyPath:
      source === "Kitchen"
        ? `/api/factory/kitchen/requests/${item.id}/close-discrepancy`
        : `/api/factory/branch-requests/${item.id}/close-discrepancy`,
  };
}

async function toBranchDiscrepancy(item: BranchRequestResponse, skuById: Map<string, Sku>): Promise<GmDiscrepancy> {
  return {
    id: item.id,
    source: "Branch",
    reference: item.externalRequestNumber ?? shortId(item.id, "BR"),
    summaryKey: "generalManager.discrepancy.branchPendingClosure",
    submittedBy: await userName(item.submittedByUserId),
    ageMinutes: ageSinceIso(item.submittedAt),
    closeDiscrepancyPath: `/api/factory/branch-requests/${item.id}/close-discrepancy`,
    lines: item.lines
      .filter((line) => line.receivedQtyG != null && line.receivedQtyG !== (line.dispatchedQtyG ?? 0))
      .map((line) => {
        const sku = skuById.get(line.skuId);
        return {
          skuCode: sku?.code ?? shortId(line.skuId, "SKU"),
          skuName: sku?.nameEn ?? line.skuId,
          dispatchedQtyG: line.dispatchedQtyG ?? 0,
          receivedQtyG: line.receivedQtyG ?? 0,
        };
      }),
  };
}

function isPartial(row: ApprovalQueueItem) {
  return /partial/i.test(row.summary);
}

function isSlaBreach(row: GmApproval) {
  return row.risk === "Critical" || row.risk === "High";
}

function toKpis(
  approvals: GmApproval[],
  inventoryValue: number,
  activeBatches: ProductionBatchResponse[],
  attendanceRows: AttendanceRecordResponse[],
  discrepancies: GmDiscrepancy[],
  pendingFinancialOutboundCount: number,
  expiringBatchCount: number,
  queueItems: ApprovalQueueItem[],
  financialDeadLetters: Array<{ id: string; recordId: string; destination: string; finalError: string }>,
) {
  const uniqueShifts = new Set(attendanceRows.map((row) => row.shiftId));
  const partialFulfillments = queueItems.filter(isPartial).length;
  const slaBreaches = approvals.filter(isSlaBreach).length;
  return [
    { id: "inventory-value", iconKey: "exposure" as const, labelKey: "dashboardKpi.inventoryValue", value: inventoryValue.toLocaleString("en-US", { maximumFractionDigits: 0 }), subKey: inventoryValue > 0 ? "gmKpi.inventoryValueLive" : "gmKpi.inventoryValueEmpty", tone: "info" as const },
    { id: "pending-approvals", iconKey: "approvals" as const, labelKey: "dashboardKpi.pendingApprovals", value: String(approvals.length), subKey: "gmKpi.criticalCount", subParams: { count: approvals.filter((item) => item.risk === "Critical").length }, tone: approvals.length > 0 ? "danger" as const : "default" as const },
    { id: "active-batches", iconKey: "activeBatches" as const, labelKey: "dashboardKpi.activeBatches", value: String(activeBatches.length), subKey: "gmKpi.batchesInProgress", tone: activeBatches.length > 0 ? "warning" as const : "default" as const },
    { id: "attendance-per-shift", iconKey: "attendance" as const, labelKey: "dashboardKpi.attendance", value: String(attendanceRows.length), subKey: "gmKpi.shiftsToday", subParams: { count: uniqueShifts.size }, tone: attendanceRows.length > 0 ? "default" as const : "warning" as const },
    { id: "discrepancies", iconKey: "discrepancies" as const, labelKey: "dashboardKpi.discrepancies", value: String(discrepancies.length), subKey: "dashboardKpi.discrepanciesDesc", subParams: { count: discrepancies.length }, tone: discrepancies.length > 0 ? "warning" as const : "default" as const },
    { id: "sla-breaches", iconKey: "slaBreaches" as const, labelKey: "dashboardKpi.slaBreaches", value: String(slaBreaches), subKey: "gmKpi.slaSub", tone: slaBreaches > 0 ? "danger" as const : "default" as const },
    { id: "partial-fulfillments", iconKey: "partialFulfillments" as const, labelKey: "dashboardKpi.partialFulfillments", value: String(partialFulfillments), subKey: "gmKpi.partialSub", tone: partialFulfillments > 0 ? "warning" as const : "default" as const },
    { id: "expiry-alerts", iconKey: "expiryAlerts" as const, labelKey: "dashboardKpi.expiryAlerts", value: String(expiringBatchCount), subKey: "dashboardKpi.expiryAlertsDesc", subParams: { count: expiringBatchCount }, tone: expiringBatchCount > 0 ? "warning" as const : "default" as const },
    { id: "ap-balances", iconKey: "apBalances" as const, labelKey: "dashboardKpi.apBalances", value: String(pendingFinancialOutboundCount), subKey: "dashboardKpi.apBalancesDesc", subParams: { count: pendingFinancialOutboundCount }, tone: pendingFinancialOutboundCount > 0 ? "warning" as const : "default" as const },
    { id: "financial-push-log", iconKey: "financialPushLog" as const, labelKey: "dashboardKpi.financialPushLog", value: String(financialDeadLetters.length), subKey: "dashboardKpi.financialPushLogDesc", subParams: { count: financialDeadLetters.length }, tone: financialDeadLetters.length > 0 ? "danger" as const : "default" as const },
  ];
}


/**
 * Signals are a derived view, not a stored entity — the backend has no signals
 * table. Each row is raised only when its underlying count is non-zero, so an
 * empty panel genuinely means "nothing needs attention".
 */
function buildSignals(
  lowStockSkuCount: number,
  expiringBatchCount: number,
  discrepancies: GmDiscrepancy[],
  financialDeadLetters: Array<{ id: string }>,
  approvals: GmApproval[],
): GmOperationalSignal[] {
  const signals: GmOperationalSignal[] = [];

  if (lowStockSkuCount > 0)
    signals.push({
      id: "SIG-LOW-STOCK", area: "Inventory",
      titleKey: "generalManager.signal.lowStock", titleCount: lowStockSkuCount,
      owner: "inventory_manager", status: "actionRequired", tone: "danger",
      linkedRoute: "/dashboard/inventory/alerts-monitoring",
    });

  if (expiringBatchCount > 0)
    signals.push({
      id: "SIG-EXPIRY", area: "Inventory",
      titleKey: "generalManager.signal.expiry", titleCount: expiringBatchCount,
      owner: "inventory_manager", status: "reviewFefo", tone: "warning",
      linkedRoute: "/dashboard/inventory/alerts-monitoring",
    });

  if (discrepancies.length > 0)
    signals.push({
      id: "SIG-DISCREPANCY", area: "Delivery",
      titleKey: "generalManager.signal.discrepancy", titleCount: discrepancies.length,
      owner: "kitchen_manager", status: "waitingReceiverNote", tone: "warning",
      linkedRoute: "/dashboard/kitchen/deliveries",
    });

  if (financialDeadLetters.length > 0)
    signals.push({
      id: "SIG-FINANCE", area: "Finance Export",
      titleKey: "generalManager.signal.finance", titleCount: financialDeadLetters.length,
      owner: "inventory_manager", status: "technicalRetry", tone: "danger",
      linkedRoute: "/dashboard/inventory/documents-finance-status",
    });

  const critical = approvals.filter((row) => row.risk === "Critical").length;
  if (critical > 0)
    signals.push({
      id: "SIG-APPROVALS", area: "Inventory",
      titleKey: "generalManager.signal.criticalApprovals", titleCount: critical,
      owner: "general_manager", status: "escalate", tone: "danger",
      linkedRoute: "/dashboard/general-manager",
    });

  return signals;
}

export class ApiGeneralManagerRepository implements GeneralManagerRepository {
  async getWorkspace(): Promise<GeneralManagerWorkspace> {
    const [queue, employeeConsumptions, inventoryAdjustments, kitchenRequests, branchRequests, kitchenDiscrepancyItems, branchDiscrepancyItems, currentStock, skus, productionBatches, attendanceRows, financialDeadLetters, dashboard] =
      await Promise.all([
        factoryAdminApi.approvalQueue({ limit: 100 }).catch(() => ({ totalCount: 0, items: [] })),
        safeList(() => employeeConsumptionsApi.list({ status: "Submitted", limit: 100 })),
        safeList(() => inventoryAdjustmentsApi.list({ status: "Submitted", limit: 100 })),
        safeList(() => kitchenRequestsApi.list({ status: "SUBMITTED", limit: 100 })),
        safeList(() => branchRequestsApi.list({ status: "SUBMITTED", limit: 100 })),
        safeList(() => kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100 })),
        safeList(() => branchRequestsApi.list({ status: "DISCREPANCY_REVIEW", limit: 100 })),
        safeList(() => inventoryApi.currentStock()),
        safeList(() => skusApi.list()),
        safeList(() => productionBatchesApi.list({ status: "IN_PROGRESS", limit: 100 })),
        safeList(() => attendanceApi.list({ workDate: todayIsoDate() })),
        safeList(() => deadLettersApi.list({ destination: "Financial", limit: 100 })) as Promise<Array<{ id: string; recordId: string; destination: string; finalError: string }>>,
        factoryAdminApi.dashboard().catch(() => ({
          inventoryValue: 0,
          currentStockG: 0,
          activeSkuCount: 0,
          pendingApprovalCount: 0,
          approvalBreakdown: [],
          expiringBatchCount: 0,
          lowStockSkuCount: 0,
          discrepancyCount: 0,
          pendingFinancialOutboundCount: 0,
          analytics: emptyAdminAnalyticsResponse,
        })),
      ]);

    const employeeById = new Map(employeeConsumptions.map((item) => [item.id, item]));
    const adjustmentById = new Map(inventoryAdjustments.map((item) => [item.id, item]));
    const kitchenById = new Map(kitchenRequests.map((item) => [item.id, item]));
    const branchById = new Map(branchRequests.map((item) => [item.id, item]));
    const skuById = new Map(skus.map((sku) => [sku.id, sku]));
    const queuedIds = new Set(queue.items.map((item) => item.requestId));
    const fallbackItems = [
      ...inventoryAdjustments.filter((item) => !queuedIds.has(item.id)).map(adjustmentQueueItem),
      ...employeeConsumptions.filter((item) => !queuedIds.has(item.id)).map(consumptionQueueItem),
    ];
    const queueItems = [...queue.items, ...fallbackItems];
    const approvals = await Promise.all(queueItems.map((item) => {
      if (item.requestType === "goods_receipt_edit") return toGoodsReceiptEditApproval(item);
      const kitchenDetail = kitchenById.get(item.requestId);
      if (kitchenDetail) return toKitchenApproval(item, kitchenDetail, currentStock, skuById);
      const branchDetail = branchById.get(item.requestId);
      if (branchDetail) return toBranchApproval(item, branchDetail, currentStock, skuById);
      return toApproval(item, employeeById.get(item.requestId) ?? adjustmentById.get(item.requestId), currentStock);
    }));

    const discrepancies: GmDiscrepancy[] = [
      ...(await Promise.all(
        kitchenDiscrepancyItems.map((item) => toDiscrepancy(item, "Kitchen", shortId(item.id, "KR"))),
      )),
      ...(await Promise.all(branchDiscrepancyItems.map((item) => toBranchDiscrepancy(item, skuById)))),
    ];

    const inventoryValue = sumStockValue(currentStock);

    return {
      generatedAt: new Date().toLocaleString("en-GB"),
      discrepancies,
      kpis: toKpis(
        approvals,
        inventoryValue,
        productionBatches,
        attendanceRows,
        discrepancies,
        dashboard.pendingFinancialOutboundCount,
        dashboard.expiringBatchCount,
        queueItems,
        financialDeadLetters,
      ),
      approvals,
      analytics: dashboard.analytics,
      signals: buildSignals(
        dashboard.lowStockSkuCount,
        dashboard.expiringBatchCount,
        discrepancies,
        financialDeadLetters,
        approvals,
      ),
    };
  }

  async approve(path: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), {});
  }

  async approvePartial(path: string, approvedQtyByLineId: Record<string, number>, reason: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), { approvedQtyByLineId, reason });
  }

  async reject(path: string, reason: string): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), { reason });
  }

  async closeDiscrepancy(
    path: string,
    resolutionNote: string,
    disposition?: KitchenDiscrepancyDisposition,
    createFollowUpRequest?: boolean,
  ): Promise<void> {
    await factoryApiClient.post<void>(assertBackendDecisionPath(path), { resolutionNote, disposition, createFollowUpRequest });
  }
}
