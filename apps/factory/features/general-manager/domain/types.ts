import type { Tone } from "@/lib";

export type GmApprovalType = "Kitchen Request" | "Inventory Adjustment" | "Employee Consumption" | "Branch Distribution" | "Spoilage / Theft" | "Goods Receipt Edit";
export type GmApprovalStatus = "Pending" | "Approved" | "Rejected" | "Escalated";
export type GmRisk = "Critical" | "High" | "Medium" | "Low";
export type GmKpiIconKey =
  | "approvals"
  | "risk"
  | "exposure"
  | "resolved"
  | "activeBatches"
  | "attendance"
  | "discrepancies"
  | "slaBreaches"
  | "partialFulfillments"
  | "expiryAlerts"
  | "apBalances"
  | "financialPushLog";

export type GmKpi = {
  id: string;
  iconKey: GmKpiIconKey;
  label?: string;
  labelKey?: string;
  value: string;
  sub?: string;
  subKey?: string;
  subParams?: Record<string, string | number>;
  tone: Tone;
};

export type GmApproval = {
  id: string;
  type: GmApprovalType;
  requester: string;
  department: "Inventory" | "Main Kitchen" | "Spices" | "Warehouse";
  summary?: string;
  reference?: string;
  reasonKey?: string | null;
  amountImpact: number;
  quantityGrams: number;
  risk: GmRisk;
  status: GmApprovalStatus;
  age?: string;
  ageMinutes?: number;
  sourceLocationId?: string | null;
  notes?: string | null;
  decisionReason?: string | null;
  evidenceStatus?: "Provided" | "Not provided" | "Not applicable";
  lines?: Array<{
    lineId?: string;
    skuId: string;
    skuCode: string;
    quantityGrams: number;
    availableStockGrams: number;
    earliestExpiry?: string | null;
  }>;
  approvePath?: string;
  rejectPath?: string;
  /** Present when the workflow supports per-line partial approval (kitchen/branch requests). */
  partialApprovePath?: string;
};

export type GmSignalStatus = "actionRequired" | "reviewFefo" | "waitingReceiverNote" | "technicalRetry" | "escalate";

export type GmOperationalSignal = {
  id: string;
  area: "Inventory" | "Main Kitchen" | "Spices" | "Finance Export" | "Delivery";
  /** Catalogue key taking a `{count}` param, e.g. "generalManager.signal.lowStock". */
  titleKey: string;
  titleCount: number;
  /** Role slug (e.g. "inventory_manager") — translate with `roleLabel`. */
  owner: string;
  status: GmSignalStatus;
  tone: Tone;
  linkedRoute: string;
};

export type GmAnalyticsPoint = {
  /** ISO date for locale-aware presentation and deterministic sorting. */
  period: string;
  approvalSla: number;
  kitchenFulfillment: number;
  deliveryClosure: number;
  financeExportHealth: number;
  inventoryValue: number;
  inventoryExceptions: number;
  productionActualKg: number;
  productionPlanKg: number;
  ordersCompleted: number;
  ordersDelayed: number;
};

export type GmAnalytics = {
  currency: "EGP";
  periods: GmAnalyticsPoint[];
  approvalStatus: Array<{
    status: "Approved" | "Pending" | "Rejected" | "Escalated";
    count: number;
  }>;
  inventoryByLocation: Array<{
    location: string;
    locationAr: string;
    value: number;
    atRiskValue: number;
  }>;
  performanceByArea: Array<{
    area: string;
    actual: number;
    target: number;
  }>;
};

export type GmDiscrepancySource = "Kitchen" | "Branch";

export type GmDiscrepancyLine = {
  skuCode: string;
  skuName: string;
  dispatchedQtyG: number;
  receivedQtyG: number;
};

export type GmDiscrepancy = {
  id: string;
  source: GmDiscrepancySource;
  reference: string;
  summary?: string;
  summaryKey?: string;
  submittedBy: string;
  age?: string;
  ageMinutes?: number;
  closeDiscrepancyPath: string;
  /** Per-line dispatched-vs-received breakdown, when the source tracks it (Branch today). */
  lines?: GmDiscrepancyLine[];
};

export type GeneralManagerWorkspace = {
  generatedAt: string;
  kpis: GmKpi[];
  approvals: GmApproval[];
  discrepancies: GmDiscrepancy[];
  signals: GmOperationalSignal[];
  analytics: GmAnalytics;
};
