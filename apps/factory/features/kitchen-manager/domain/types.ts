/**
 * Rows below carry `areaLocationId` — the kitchen a row belongs to, as a location id
 * rather than a fixed label. One Kitchen Manager runs every kitchen, so the set of
 * kitchens is data: adding a virtual kitchen must not require a code change here or a
 * new entry in a hardcoded union. The label is resolved at render time via
 * `useLocationNames`, which also picks the right language.
 */
/**
 * "Pending approval" is no longer GM-only — the Inventory Manager decides these too — so the
 * status reads by what it is waiting for, not who it is waiting on.
 *
 * "Awaiting stock" is a part request the warehouse cannot serve yet. It is deliberately
 * distinct from "Pending approval": nobody can act on it until goods arrive, and showing it
 * as pending would put an undecidable row in the approver's queue.
 */
export type KitchenRequestStatus = "Draft" | "Pending approval" | "Awaiting stock" | "Approved" | "Partially Fulfilled" | "In Transit" | "Fulfilled" | "Discrepancy Review" | "Rejected";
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
  /** Set on a part request — the request whose shortfall this one carries forward. */
  parentRequestId?: string | null;
  origin?: "Manual" | "Backorder";
  backorderSequence?: number;
  /** Part requests still open beneath this one, for the parent-row badge. */
  openPartRequestCount?: number;
  shortfallReason?: string | null;
  /** True once the need-by date has passed — surfaced, never silently extended. */
  overdue?: boolean;
};

/**
 * Requested / available / shortfall for one line, as of the last time the warehouse was
 * asked. Availability is stale the moment it renders, which is why `checkedAt` travels with
 * the numbers rather than being inferred at display time.
 */
export type KitchenLineAvailability = {
  lineId: string;
  itemId: string;
  /** Catalogue name — a Guid tells the approver nothing about which ingredient is short. */
  itemName: string;
  requestedG: number;
  availableG: number;
  shortfallG: number;
};

export type KitchenAvailabilitySnapshot = {
  requestId: string;
  checkedAt: string;
  lines: KitchenLineAvailability[];
};

/** How completely the warehouse can serve a line — drives colour AND the text label. */
export type CoverageLevel = "full" | "partial" | "none";

export type KitchenChainNode = {
  id: string;
  parentRequestId: string | null;
  origin: "Manual" | "Backorder";
  backorderSequence: number;
  status: KitchenRequestStatus;
  rawStatus: string;
  submittedAt: string;
  requestedGrams: number;
  approvedGrams: number;
  receivedGrams: number;
};

export type KitchenRequestChain = {
  rootRequestId: string;
  totalRequestedGrams: number;
  totalApprovedGrams: number;
  totalReceivedGrams: number;
  nodes: KitchenChainNode[];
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
  itemName: string;
  requestedQtyG: number;
  approvedQtyG: number;
};

/** Optional — supplied alongside confirm-receipt when the receiver already knows
 *  why the quantity is short, so it posts in the same action instead of a
 *  mandatory follow-up once the request lands in discrepancy review. */
export type DiscrepancyNoteInput = {
  notes?: string;
  costImpact?: number | null;
  files?: File[];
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
   * Requests still awaiting a decision more than 24 h after submission. Counted at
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
