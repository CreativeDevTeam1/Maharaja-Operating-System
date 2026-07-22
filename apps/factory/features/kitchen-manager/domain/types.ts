import type { Tone } from "@/lib";

export type KitchenArea = "Main Kitchen" | "Spices";
export type KitchenRequestStatus = "Draft" | "Pending GM Approval" | "Approved" | "Partially Fulfilled" | "Fulfilled" | "Rejected";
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

export type KitchenConsumption = {
  id: string;
  area: KitchenArea;
  sku: string;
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
  title: string;
  owner: string;
  age: string;
  linkedRecord: string;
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
