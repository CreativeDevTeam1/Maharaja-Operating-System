/**
 * Rows below carry `areaLocationId` — the kitchen a row belongs to, as a location id
 * rather than a fixed label. One Kitchen Manager runs every kitchen, so the set of
 * kitchens is data: adding a virtual kitchen must not require a code change here or a
 * new entry in a hardcoded union. The label is resolved at render time via
 * `useLocationNames`, which also picks the right language.
 */
export type KitchenRequestStatus = "Draft" | "Pending GM Approval" | "Approved" | "Partially Fulfilled" | "Fulfilled" | "Discrepancy Review" | "Rejected";
export type KitchenDeliveryStatus = "In transit" | "Ready for confirmation" | "Partial" | "Confirmed" | "Exception";
export type KitchenAlertPriority = "Critical" | "High" | "Medium";
export type KitchenRequestItem = {
  id?: string;
  name: string;
  requestedGrams: number;
  approvedGrams?: number;
};

export type KitchenRequest = {
  id: string;
  areaLocationId: string | null;
  station: string;
  skuSummary: string;
  requestedGrams: number;
  approvedGrams: number;
  status: KitchenRequestStatus;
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
  areaLocationId: string | null;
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
  areaLocationId: string | null;
  sku: string;
  plannedGrams: number;
  actualGrams: number;
  varianceGrams: number;
  batch: string;
  status: "On plan" | "Over plan" | "Under plan";
};

export type KitchenAlert = {
  id: string;
  areaLocationId: string | null;
  priority: KitchenAlertPriority;
  title: string;
  owner: string;
  age: string;
  linkedRecord: string;
};

export type KitchenDiscrepancyCase = {
  requestId: string;
  areaLocationId: string | null;
  dispatchedGrams: number;
  updatedAt: string;
};

export type KitchenManagerWorkspace = {
  generatedAt: string;
  /** Active Kitchen locations in the system — the scope one Kitchen Manager covers. */
  kitchenCount: number;
  /**
   * Requests still awaiting GM approval more than 24 h after submission. Counted at
   * fetch time rather than during render: "now" is not a pure value, and the workspace
   * re-renders on a 2 s poll.
   */
  overdueRequestCount: number;
  requestQueue: KitchenRequest[];
  deliveries: KitchenDelivery[];
  discrepancies: KitchenDiscrepancyCase[];
  consumption: KitchenConsumption[];
  alerts: KitchenAlert[];
};
