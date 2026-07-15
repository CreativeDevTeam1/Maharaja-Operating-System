import type { Tone } from "@/lib";

export type GmApprovalType = "Kitchen Request" | "Inventory Adjustment" | "Employee Consumption" | "Branch Distribution" | "Spoilage / Theft";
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
  label: string;
  value: string;
  sub: string;
  tone: Tone;
};

export type GmApproval = {
  id: string;
  type: GmApprovalType;
  requester: string;
  department: "Inventory" | "Main Kitchen" | "Spices" | "Warehouse";
  summary: string;
  amountImpact: number;
  quantityGrams: number;
  risk: GmRisk;
  status: GmApprovalStatus;
  age: string;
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

export type GmOperationalSignal = {
  id: string;
  area: "Inventory" | "Main Kitchen" | "Spices" | "Finance Export" | "Delivery";
  title: string;
  owner: string;
  status: string;
  tone: Tone;
  linkedRoute: string;
};

export type GmAnalytics = {
  label: string;
  value: string;
  target: string;
  tone: Tone;
};

export type GmDiscrepancySource = "Kitchen" | "Branch";

export type GmDiscrepancy = {
  id: string;
  source: GmDiscrepancySource;
  reference: string;
  summary: string;
  submittedBy: string;
  age: string;
  closeDiscrepancyPath: string;
};

export type GeneralManagerWorkspace = {
  generatedAt: string;
  kpis: GmKpi[];
  approvals: GmApproval[];
  discrepancies: GmDiscrepancy[];
  signals: GmOperationalSignal[];
  analytics: GmAnalytics[];
};
