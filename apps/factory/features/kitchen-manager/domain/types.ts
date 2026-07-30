import type { Tone } from "@/lib";

export type KitchenArea = "Main Kitchen" | "Spices";
/**
 * The backend lifecycle verbatim (`KitchenRequest.Statuses` on the API).
 *
 * The previous display-string union had no member for CLOSED or
 * DISCREPANCY_REVIEW, so those rows fell through to "Draft", and it gave
 * APPROVED_PARTIAL and DISPATCHED the same label. Carrying the API's own codes
 * keeps the states distinct; the UI translates them through
 * `workflowStatusKey` at render time.
 */
export type KitchenRequestStatus =
  | "DRAFT"
  | "SUBMITTED"
  | "APPROVED_FULL"
  | "APPROVED_PARTIAL"
  | "REJECTED"
  | "DISPATCHED"
  | "RECEIVED"
  | "CLOSED"
  | "DISCREPANCY_REVIEW";
export type KitchenDeliveryStatus = "In transit" | "Ready for confirmation" | "Partial" | "Confirmed" | "Exception";
export type KitchenAlertPriority = "Critical" | "High" | "Medium";
export type KitchenKpiIconKey = "requests" | "approved" | "deliveries" | "sla";

export type KitchenKpi = {
  id: string;
  iconKey: KitchenKpiIconKey;
  label: string;
  value: string;
  sub: string;
  tone: Tone;
};

export type KitchenRequestItem = {
  id?: string;
  name: string;
  requestedGrams: number;
  approvedGrams?: number;
};

export type KitchenRequest = {
  id: string;
  area: KitchenArea;
  station: string;
  skuSummary: string;
  requestedGrams: number;
  approvedGrams: number;
  status: KitchenRequestStatus;
  priority: KitchenAlertPriority;
  neededBy: string;
  owner: string;
  assignedStaff?: string;
  createdAt?: string;
  updatedAt?: string;
  operationalNote?: string;
  requestedItems?: KitchenRequestItem[];
};

export type KitchenDelivery = {
  id: string;
  requestId: string;
  area: KitchenArea;
  dispatchedGrams: number;
  receivedGrams: number;
  varianceGrams: number;
  status: KitchenDeliveryStatus;
  driverNote: string;
  updatedAt: string;
  lines?: KitchenDeliveryLine[];
};

export type KitchenDeliveryLine = {
  id: string;
  itemId: string;
  requestedQtyG: number;
  approvedQtyG: number;
};

/**
 * Names and composed sentences are resolved for both locales when the row is
 * built, because the repository has no access to the active language — the same
 * contract the inventory workspace uses.
 */
export type Bilingual = { en: string; ar: string };

/**
 * One ingredient line of a production batch run in a kitchen: what the recipe
 * planned against what the batch actually consumed.
 */
export type KitchenConsumption = {
  id: string;
  area: KitchenArea;
  sku: Bilingual;
  plannedGrams: number;
  actualGrams: number;
  varianceGrams: number;
  batch: string;
  status: "On plan" | "Over plan" | "Under plan";
};

export type KitchenAlert = {
  id: string;
  area: KitchenArea;
  priority: KitchenAlertPriority;
  title: Bilingual;
  /** Role accountable for clearing the alert — the API exposes no user directory to a kitchen manager. */
  owner: Bilingual;
  age: string;
  linkedRecord: string;
  /** Screen that can actually action the alert. */
  linkedHref: string;
};

export type KitchenDiscrepancyCase = {
  requestId: string;
  area: KitchenArea;
  dispatchedGrams: number;
  updatedAt: string;
};

export type KitchenManagerWorkspace = {
  generatedAt: string;
  kpis: KitchenKpi[];
  requestQueue: KitchenRequest[];
  deliveries: KitchenDelivery[];
  discrepancies: KitchenDiscrepancyCase[];
  consumption: KitchenConsumption[];
  alerts: KitchenAlert[];
};
