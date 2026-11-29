import type { TimestampedEntity, BilingualName } from "../dto";

// ─── Auth ───────────────────────────────────────────────────────────────────

export type FactoryLoginRequest = {
  username: string;
  password: string;
};

export type FactoryLoginResponse = {
  token: string;
  username: string;
  role: string;
  permissions: string[];
  expiresAtUtc: string;
};

export type FactoryCurrentUserResponse = {
  id: string;
  username: string;
  roleId: string;
  role: string;
  permissions: string[];
};

// ─── Suppliers ───────────────────────────────────────────────────────────────

export type Supplier = TimestampedEntity & {
  id: string;
  code: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
  isActive: boolean;
};

export type SupplierCreate = {
  /** Optional to callers because the supplier form generates this value before submission. */
  code?: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  address: string;
};

export type SupplierUpdate = Omit<SupplierCreate, "code">;

export type SupplierStatusUpdate = {
  isActive: boolean;
};

// ─── SKUs ────────────────────────────────────────────────────────────────────

export type UnitOfMeasureDefinition = {
  code: string;
  nameEn: string;
  nameAr: string;
  unitFamily: "mass" | "volume" | "count" | string;
  conversionFactorToBase: number;
  isBaseUnit: boolean;
  decimalPlaces: number;
};

export type Sku = TimestampedEntity &
  BilingualName & {
    id: string;
    code: string;
    classification: string;
    unitOfMeasure: string;
    currentStockG?: number;
    currentWacPerG?: number;
    lowStockThresholdG?: number | null;
    wacSpikeThresholdPercent?: number | null;
    deviationTolerancePercent: number;
    isActive: boolean;
    categoryCode?: string | null;
    categoryName?: string | null;
  };

export type SkuCategory = { code: string; name: string };

export type SkuCreate = BilingualName & {
  code: string;
  classification: string;
  unitOfMeasure: string;
  deviationTolerancePercent?: number;
  categoryCode?: string;
};

export type SkuUpdate = BilingualName & {
  classification: string;
  unitOfMeasure: string;
  deviationTolerancePercent?: number;
  /** Omit to keep the current category; an empty string clears it. */
  categoryCode?: string;
  /** The update replaces these, so send the current values back to keep them. */
  lowStockThresholdG?: number | null;
  wacSpikeThresholdPercent?: number | null;
};

export type SkuStatusUpdate = {
  isActive: boolean;
};

// ─── Inventory ───────────────────────────────────────────────────────────────

export type CurrentStockResponse = {
  skuId: string;
  skuCode: string;
  skuNameEn: string;
  skuNameAr: string;
  classification: string;
  locationId: string;
  locationCode: string;
  quantityG: number;
  quantity?: number;
  unitOfMeasure?: string;
  currentWacPerG: number;
  currentWacPerUnit?: number;
  stockValue: number;
  earliestExpiry?: string | null;
  lowStockThresholdG?: number | null;
  categoryCode?: string | null;
  categoryName?: string | null;
};

/** A single stock batch with the rate it actually carries, which the SKU average hides. */
export type StockBatchResponse = {
  id: string;
  skuId: string;
  locationId: string;
  remainingQtyG: number;
  unitPricePerG: number;
  remainingValue: number;
  expiryDate?: string | null;
  receivedAt: string;
  sourceDocumentId: string;
  sourceDocumentType: string;
};

export type StockBatchParams = {
  skuId: string;
  locationId: string;
};

export type CurrentStockParams = {
  skuId?: string;
  locationId?: string;
  /** Also list what a location has run out of, at zero. */
  includeEmpty?: boolean;
};

export type PostStockMovementsRequest = {
  referenceDocumentType: string;
  referenceDocumentId: string;
  requestId?: string | null;
  lines: PostStockMovementLineRequest[];
};

export type PostStockMovementLineRequest = {
  skuId: string;
  supplierId?: string | null;
  sourceDocumentId?: string | null;
  sourceDocumentType?: string | null;
  sourceLocationId?: string | null;
  destinationLocationId?: string | null;
  quantityG: number;
  unitPricePerG?: number | null;
  expiryDate?: string | null;
  movementType: string;
  classification: string;
};

export type PostStockMovementsResponse = {
  movements: StockMovementResponse[];
  currentStock: CurrentStockResponse[];
};

export type StockMovementResponse = {
  id: string;
  skuId: string;
  batchId?: string | null;
  sourceLocationId?: string | null;
  destinationLocationId?: string | null;
  quantityG: number;
  unitCostAtMovement: number;
  totalCost: number;
  movementType: string;
  classification: string;
  referenceDocumentType: string;
  referenceDocumentId: string;
  createdAt: string;
};

// ─── Locations ──────────────────────────────────────────────────────────────

export type LocationResponse = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  type: "Factory" | "Kitchen" | "Branch" | "Virtual" | string;
  isActive: boolean;
  isDefault: boolean;
  address: string | null;
};

export type ListLocationsParams = {
  type?: "Factory" | "Kitchen" | "Branch" | "Virtual" | string;
  isActive?: boolean;
};

export type LocationCreate = {
  code: string;
  nameEn: string;
  nameAr: string;
  type: "Factory" | "Kitchen" | "Branch" | "Virtual" | string;
  address?: string | null;
};

export type LocationUpdate = {
  nameEn?: string;
  nameAr?: string;
  address?: string | null;
  isActive?: boolean;
};

// ─── Kitchen dispatch / FEFO ───────────────────────────────────────────────

export type FefoPickListResponse = {
  requestId: string;
  lines: FefoPickListLineResponse[];
};

export type FefoPickListLineResponse = {
  lineId: string;
  skuId: string;
  sourceLocationId: string;
  requestedQtyG: number;
  approvedQtyG: number;
  batches: FefoPickListBatchResponse[];
  skuName?: string | null;
};

export type FefoPickListBatchResponse = {
  batchId: string;
  availableQtyG: number;
  pickedQtyG: number;
  expiryDate: string | null;
  unitCostPerG: number;
  receivedAt: string;
};

export type KitchenRequestResponse = {
  id: string;
  status: string;
  requestedByUserId: string;
  destinationLocationId?: string | null;
  submittedAt: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  dispatchVoucherId: string | null;
  decisionReason: string | null;
  rejectionReason: string | null;
  resolutionNote?: string | null;
  closedByUserId?: string | null;
  closedAt?: string | null;
  lines: KitchenRequestLineResponse[];
  /** Null on a request a human submitted; set on every auto-generated part request. */
  parentRequestId?: string | null;
  origin?: KitchenRequestOrigin;
  /** 0 for the original request, then 1, 2, 3… down the part-request chain. */
  backorderSequence?: number;
  /** True while the part request is parked waiting for stock — not decidable, not dispatchable. */
  awaitingStock?: boolean;
  shortfallReason?: string | null;
};

export type KitchenRequestOrigin = "Manual" | "Backorder";

export type KitchenRequestLineResponse = {
  id: string;
  itemId: string;
  requestedQtyG: number;
  approvedQtyG?: number | null;
  needByDate: string;
  itemName?: string | null;
};

/**
 * One line, across ALL kitchen requests regardless of current status, whose last
 * recorded delivery ever breached the 5% auto-close tolerance — survives after the
 * request is closed, unlike the live GM-dashboard discrepancy widget.
 */
export type KitchenDiscrepancyReportLineResponse = {
  requestId: string;
  lineId: string;
  itemId: string;
  destinationLocationId: string | null;
  approvedQtyG: number;
  receivedQtyG: number;
  varianceQtyG: number;
  variancePercent: number;
  status: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  resolutionNote: string | null;
  closedByUserId: string | null;
  closedAt: string | null;
  itemName?: string | null;
};

export type KitchenRequestCreate = {
  destinationLocationId?: string | null;
  lines: KitchenRequestCreateLine[];
};

export type KitchenRequestCreateLine = {
  itemId: string;
  requestedQtyG: number;
  needByDate: string;
};

export type PartialApprovalRequest = {
  approvedQtyByLineId: Record<string, number>;
  reason: string;
  /** Kitchen requests only: false drops the remainder instead of opening a part request. */
  createFollowUpRequest?: boolean;
};

export type KitchenAvailabilityResponse = {
  skuId: string;
  skuName?: string | null;
  onHandG: number;
  requestedG: number;
  sufficient: boolean;
  /** The request line these numbers belong to. */
  lineId?: string | null;
  /** Grams FEFO would actually be willing to pick at FACTORY-MAIN, net of open approvals. */
  availableAtMainG?: number;
  /** Requested minus available, floored at zero — what would become a part request. */
  shortfallG?: number;
  /** When the warehouse was asked. Shown to the approver, because it goes stale immediately. */
  checkedAt?: string | null;
};

export type KitchenRequestChainNode = {
  id: string;
  parentRequestId: string | null;
  origin: KitchenRequestOrigin;
  backorderSequence: number;
  status: string;
  submittedAt: string;
  requestedQtyG: number;
  approvedQtyG: number;
  receivedQtyG: number;
  shortfallReason: string | null;
};

/** How much of the original ask was committed, and how much ever arrived, across the chain. */
export type KitchenRequestChainResponse = {
  rootRequestId: string;
  totalRequestedQtyG: number;
  totalApprovedQtyG: number;
  totalReceivedQtyG: number;
  nodes: KitchenRequestChainNode[];
};

export type KitchenDiscrepancyReportRequest = {
  notes: string;
  costImpact?: number | null;
  attachmentIds?: string[];
};

export type KitchenTransferRequest = {
  fromLocationId: string;
  toLocationId: string;
  lines: KitchenTransferLineRequest[];
};

export type KitchenTransferLineRequest = {
  skuId: string;
  batchId: string;
  quantityG: number;
};

/** Prep converts raw stock into a prepared SKU batch while retaining the full raw input cost. */
export type CreatePrepBatchRequest = {
  rawSkuId: string;
  locationId: string;
  rawInputWeightG: number;
  preparedOutputWeightG: number;
};

export type PrepBatchRequest = {
  rawInputWeightG: number;
  preparedOutputWeightG: number;
};

export type PrepBatchResponse = {
  rawBatchId: string;
  preparedBatchId: string;
  skuId: string;
  preparedSkuId: string;
  weightInG: number;
  weightOutG: number;
  lostQtyG: number;
  ratePerGBefore: number;
  ratePerGAfter: number;
  retainedValue: number;
  rawSkuName: string;
  preparedSkuName: string;
};

export type KitchenTransferResponse = {
  id: string;
  voucherNumber: string;
  fromLocationId: string;
  toLocationId: string;
  createdByUserId: string;
  lines: KitchenTransferLineResponse[];
};

export type KitchenTransferLineResponse = {
  skuId: string;
  skuName: string;
  batchId: string;
  quantityG: number;
};

export type ListKitchenRequestsParams = {
  status?: string;
  requesterId?: string;
  from?: string;
  to?: string;
  /** Narrows the queue to auto-generated part requests, or to human-submitted ones. */
  origin?: KitchenRequestOrigin;
  limit?: number;
  offset?: number;
};

// ─── Branch dispatch / FEFO ────────────────────────────────────────────────

export type BranchRequestResponse = {
  id: string;
  branchLocationId: string;
  externalRequestNumber: string | null;
  status: string;
  submittedByUserId: string;
  submittedAt: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  dispatchedAt: string | null;
  receivedAt: string | null;
  dispatchVoucherId: string | null;
  decisionReason: string | null;
  rejectionReason: string | null;
  resolutionNote: string | null;
  closedByUserId: string | null;
  closedAt: string | null;
  lines: BranchRequestLineResponse[];
};

export type BranchRequestLineResponse = {
  id: string;
  skuId: string;
  sourceLocationId: string;
  requestedQtyG: number;
  approvedQtyG: number | null;
  dispatchedQtyG: number | null;
  receivedQtyG: number | null;
  needByDate: string;
  skuName?: string | null;
};

/** Kitchen-only. "LOST_IN_TRANSIT" writes off the shortfall as a stock loss; "NEVER_LEFT_SOURCE"
 *  credits it back to the dispatch source (the dispatch record overstated what left);
 *  "OTHER" has no stock effect. Branch discrepancy closure ignores this field. */
export type KitchenDiscrepancyDisposition = "LOST_IN_TRANSIT" | "NEVER_LEFT_SOURCE" | "OTHER";

export type CloseDiscrepancyRequest = {
  resolutionNote: string;
  disposition?: KitchenDiscrepancyDisposition;
  /** Kitchen-only. When true, spins up a linked follow-up request for the shortfall —
   *  the GM confirming the kitchen still needs it, not something inferred automatically. */
  createFollowUpRequest?: boolean;
};

/**
 * One line, across ALL branch requests regardless of current status, where the
 * received quantity ever differed from what was dispatched — survives after the
 * request is closed, unlike the live GM-dashboard discrepancy widget.
 */
export type BranchDiscrepancyReportLineResponse = {
  requestId: string;
  externalRequestNumber: string | null;
  branchLocationId: string;
  lineId: string;
  skuId: string;
  dispatchedQtyG: number;
  receivedQtyG: number;
  varianceQtyG: number;
  variancePercent: number;
  status: string;
  dispatchedAt: string | null;
  receivedAt: string | null;
  resolutionNote: string | null;
  closedByUserId: string | null;
  closedAt: string | null;
  skuName?: string | null;
};

export type BranchRequestCreate = {
  branchLocationId: string;
  externalRequestNumber?: string | null;
  lines: BranchRequestCreateLine[];
};

export type BranchRequestCreateLine = {
  skuId: string;
  requestedQtyG: number;
  needByDate: string;
};

export type BranchAvailabilityResponse = {
  lineId: string;
  skuId: string;
  sourceLocationId: string;
  requestedQtyG: number;
  onHandQtyG: number;
  isAvailable: boolean;
  skuName?: string | null;
};

export type BranchCostReportResponse = {
  branchRequestId: string;
  branchLocationId: string;
  totalCost: number;
  lines: BranchCostReportLineResponse[];
};

export type BranchCostReportLineResponse = {
  lineId: string;
  skuId: string;
  dispatchedQtyG: number;
  receivedQtyG: number;
  unitCostAtMovement: number;
  totalCost: number;
  skuName?: string | null;
};

export type BranchCostReportSummaryResponse = {
  from: string | null;
  to: string | null;
  branchLocationId: string | null;
  totalCost: number;
  lines: BranchCostReportSummaryLineResponse[];
};

export type BranchCostReportSummaryLineResponse = {
  skuId: string;
  totalQuantityG: number;
  totalCost: number;
  requestCount: number;
  skuName?: string | null;
};

export type BranchCostReportSummaryParams = {
  from?: string;
  to?: string;
  branchLocationId?: string;
};

export type ListBranchRequestsParams = {
  status?: string;
  branchLocationId?: string;
  externalRequestNumber?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

export type ConfirmReceiptRequest = {
  receivedQtyByLineId: Record<string, number>;
  // Optional — lets the receiver explain a shortfall in the same call as confirming
  // receipt, instead of a mandatory separate follow-up once it lands in review.
  discrepancyNotes?: string | null;
  discrepancyCostImpact?: number | null;
  discrepancyAttachmentIds?: string[];
};

// ─── Inventory Adjustments ──────────────────────────────────────────────────

export type InventoryAdjustmentRequest = {
  reasonCode: string;
  sourceLocationId: string;
  notes?: string | null;
  lines: InventoryAdjustmentLineRequest[];
};

export type InventoryAdjustmentLineRequest = {
  skuId: string;
  quantityG: number;
  notes?: string | null;
};

export type InventoryAdjustmentResponse = {
  id: string;
  adjustmentNumber: string;
  reasonCode: string;
  sourceLocationId: string;
  status: string;
  notes: string | null;
  transferVoucherId: string | null;
  lines: InventoryAdjustmentLineResponse[];
  approvedByUserId?: string | null;
  approvedAt?: string | null;
  rejectedByUserId?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
};

export type InventoryAdjustmentLineResponse = {
  id: string;
  skuId: string;
  quantityG: number;
  notes: string | null;
};

export type ListInventoryAdjustmentsParams = {
  status?: string;
  reasonCode?: string;
  sourceLocationId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

export type RejectRequest = {
  reason: string;
};

// ─── Users ──────────────────────────────────────────────────────────────────

/**
 * Id-to-name pair from `GET /api/identity/users/directory`.
 *
 * The full `UserResponse` needs `users.read`, which operational roles do not
 * hold; this is the door they can use to turn a record's user id into a name.
 */
export type UserDirectoryEntry = {
  id: string;
  fullName: string;
};

export type UserResponse = {
  id: string;
  username: string;
  email: string;
  fullName: string;
  isActive: boolean;
  roleId: string;
  role: string;
  permissions: string[];
};

export type RoleResponse = {
  id: string;
  name: string;
  permissions: string[];
};

export type PermissionResponse = {
  code: string;
  name: string;
  description: string;
};

export type UserCreateRequest = {
  username: string;
  email: string;
  fullName: string;
  password: string;
  roleId: string;
  permissions?: string[];
};

export type UserRoleUpdateRequest = {
  roleId: string;
};

export type UserProfileUpdateRequest = {
  username: string;
  email: string;
  fullName: string;
};

export type UserPasswordChangeRequest = {
  newPassword: string;
};

export type UserPermissionsUpdateRequest = {
  permissions: string[];
};

export type RolePermissionsUpdateRequest = {
  permissions: string[];
};

export type UserStatusUpdateRequest = {
  isActive: boolean;
};

// ─── Employee Consumption ───────────────────────────────────────────────────

export type EmployeeConsumptionRequest = {
  consumptionDate: string;
  sourceLocationId: string;
  notes?: string | null;
  lines: EmployeeConsumptionLineRequest[];
};

export type EmployeeConsumptionLineRequest = {
  skuId: string;
  quantityG: number;
  notes?: string | null;
};

export type EmployeeConsumptionResponse = {
  id: string;
  consumptionNumber: string;
  consumptionDate: string;
  sourceLocationId: string;
  status: string;
  notes: string | null;
  transferVoucherId: string | null;
  lines: EmployeeConsumptionLineResponse[];
  approvedByUserId?: string | null;
  approvedAt?: string | null;
  rejectedByUserId?: string | null;
  rejectedAt?: string | null;
  rejectionReason?: string | null;
  submittedByUserId?: string | null;
  submittedAt?: string | null;
};

export type EmployeeConsumptionLineResponse = {
  id: string;
  skuId: string;
  quantityG: number;
  notes: string | null;
  skuName?: string | null;
};

export type ListEmployeeConsumptionsParams = {
  status?: string;
  sourceLocationId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

// ─── General Manager Approval Queue ─────────────────────────────────────────

export type ApprovalQueueResponse = {
  totalCount: number;
  items: ApprovalQueueItem[];
};

export type ApprovalQueueItem = {
  requestId: string;
  requestType: string;
  status: string;
  submittedByUserId: string;
  submittedAt: string;
  summary: string;
  detailPath: string;
  approvePath: string;
  rejectPath: string;
};

export type ApprovalQueueParams = {
  limit?: number;
};

export type AdminDashboardResponse = {
  inventoryValue: number;
  currentStockG: number;
  activeSkuCount: number;
  lowStockSkuCount: number;
  expiringBatchCount: number;
  pendingApprovalCount: number;
  discrepancyCount: number;
  pendingFinancialOutboundCount: number;
  approvalBreakdown: { requestType: string; count: number }[];
  analytics: AdminAnalyticsResponse;
};

export type AdminAnalyticsResponse = {
  currency: "EGP";
  periods: AdminAnalyticsPeriod[];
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

export type AdminAnalyticsPeriod = {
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

export type AuditLogParams = {
  actorId?: string;
  action?: string;
  area?: string;
  affectedEntity?: string;
  affectedId?: string;
  from?: string;
  to?: string;
  limit?: number;
};

export type AuditLogResponse = {
  totalCount: number;
  items: AuditLogItem[];
};

export type AuditLogItem = {
  id: string;
  actorId: string | null;
  actorName: string | null;
  action: string;
  area: string;
  affectedEntity: string;
  affectedId: string;
  beforeState: Record<string, unknown> | unknown[] | null;
  afterState: Record<string, unknown> | unknown[] | null;
  isSelfApproval: boolean;
  idempotencyKey: string | null;
  reference: string | null;
  documentDate: string | null;
  backdatedDays: number | null;
  occurredAt: string;
};

export type DeadLetterSummary = {
  id: string;
  originalMessageId: string;
  destination: string;
  recordType: string;
  recordId: string;
  attemptCount: number;
  finalError: string;
  deadLetteredAt: string;
  manuallyRetriedAt: string | null;
  manuallyRetriedByUserId: string | null;
};

export type DeadLetterDetail = DeadLetterSummary & {
  payloadJson: string;
  originalCreatedAt: string;
};

export type OutboundIntegrationQueueRow = {
  id: string;
  destination: string;
  recordType: string;
  recordId: string;
  payloadJson: string;
  status: string;
  attemptCount: number;
  lastAttemptAt: string | null;
  pushedAt: string | null;
  lastError: string | null;
  nextAttemptAt: string;
  createdAt: string;
};

export type ListDeadLettersParams = {
  destination?: string;
  from?: string;
  to?: string;
  limit?: number;
};

// ─── HR / Attendance ────────────────────────────────────────────────────────

export type EmployeeResponse = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  phone?: string | null;
  email?: string | null;
  department?: string | null;
  jobTitle?: string | null;
  userId?: string | null;
  status: string;
  hireDate?: string | null;
};

export type EmployeeRequest = {
  code?: string | null;
  nameEn: string;
  nameAr: string;
  phone?: string | null;
  email?: string | null;
  department?: string | null;
  jobTitle?: string | null;
  userId?: string | null;
  hireDate?: string | null;
};

export type ShiftResponse = {
  id: string;
  code: string;
  nameEn: string;
  nameAr: string;
  startsAt: string;
  endsAt: string;
  graceMinutes: number;
  lateAfterMinutes: number;
  isActive: boolean;
};

export type ShiftRequest = {
  code: string;
  nameEn: string;
  nameAr: string;
  startsAt: string;
  endsAt: string;
  graceMinutes: number;
  lateAfterMinutes: number;
};

export type ShiftAssignmentResponse = {
  id: string;
  employeeId: string;
  shiftId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type ListShiftAssignmentsParams = {
  employeeId?: string;
};

export type ShiftAssignmentRequest = {
  employeeId: string;
  shiftId: string;
  effectiveFrom: string;
  effectiveTo?: string | null;
};

export type FingerprintDeviceResponse = {
  id: string;
  code: string;
  name: string;
  locationId?: string | null;
  isActive: boolean;
  registeredAt: string;
};

export type FingerprintDeviceRequest = {
  code: string;
  name: string;
  locationId?: string | null;
};

export type PunchLogRequest = {
  employeeId: string;
  fingerprintDeviceId: string;
  punchedAt: string;
  direction: "IN" | "OUT";
  externalPunchId?: string | null;
  rawPayloadJson?: string | null;
};

export type PunchLogResponse = {
  id: string;
  employeeId: string;
  fingerprintDeviceId: string;
  punchedAt: string;
  direction: "IN" | "OUT" | string;
  externalPunchId?: string | null;
  importedAt: string;
};

export type ProcessAttendanceRequest = {
  workDate: string;
};

export type ProcessAttendanceRangeRequest = {
  fromDate: string;
  toDate: string;
};

export type ListAttendanceParams = {
  workDate?: string;
  fromDate?: string;
  toDate?: string;
  employeeId?: string;
};

export type AttendanceRecordResponse = {
  id: string;
  employeeId: string;
  shiftId: string;
  workDate: string;
  clockInAt?: string | null;
  clockOutAt?: string | null;
  status: "PRESENT" | "ABSENT" | "LATE" | "EARLY_CHECKOUT" | string;
  isManuallyCorrected: boolean;
  correctedByUserId?: string | null;
  correctedAt?: string | null;
  correctionReason?: string | null;
};

export type AttendanceCorrectionRequest = {
  clockInAt?: string | null;
  clockOutAt?: string | null;
  status: string;
  reason: string;
};

// ─── Notifications / Documents ──────────────────────────────────────────────

export type FactoryNotification = {
  id: string;
  recipientUserId: string;
  type: string;
  priority: string;
  titleEn: string;
  titleAr: string;
  messageEn?: string | null;
  messageAr?: string | null;
  metadataJson?: string | null;
  isRead: boolean;
  createdAt: string;
  readAt?: string | null;
  sourceEventId?: string | null;
};

export type DocumentSearchParams = {
  entityType?: string;
  entityId?: string;
  linkType?: string;
  limit?: number;
};

export type AdminDocument = {
  linkId: string;
  attachmentId: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedByUserId: string;
  uploadedAt: string;
  entityType: string;
  entityId: string;
  linkType: string;
  linkedByUserId: string;
  linkedAt: string;
};

export type DocumentSearchResponse = {
  totalCount: number;
  items: AdminDocument[];
};

export type SetDefaultReceivingLocationRequest = {
  locationId: string;
};

// ─── Recipes ────────────────────────────────────────────────────────────────

export type RecipeSummaryResponse = {
  id: string;
  name: string;
  nameAr: string | null;
  category: string;
  primaryRecipeFlag: boolean;
  isPublic: boolean;
  currentVersionId: string | null;
  outputSkuId: string | null;
  versionCount: number;
  /** "Recipe Addition": BOM lines are other recipes' finished outputs, produced through the
   * streamlined compose action instead of the cook/freeze production pipeline. */
  isComposed: boolean;
};

export type ListRecipesParams = {
  category?: string;
  isPublic?: boolean;
  limit?: number;
  offset?: number;
};

export type RecipeResponse = {
  id: string;
  name: string;
  nameAr: string | null;
  category: string;
  primaryRecipeFlag: boolean;
  isPublic: boolean;
  currentVersionId: string | null;
  outputSkuId: string | null;
  versions: RecipeVersionResponse[];
  isComposed: boolean;
};

export type RecipeVersionResponse = {
  id: string;
  versionNumber: number;
  effectiveFrom: string;
  effectiveTo: string | null;
  isArchived: boolean;
  expectedCookingLossFactor: number;
  expectedFreezingLossFactor: number;
  bomLines: RecipeBomLineResponse[];
};

export type RecipeBomLineResponse = {
  id: string;
  ingredientItemId: string;
  quantityPerUnit: number;
  /** The loss carrier: charged with the batch's whole cook-and-freeze shrink. */
  isPrimary: boolean;
};

export type RecipeCreateRequest = {
  name: string;
  nameAr?: string | null;
  category: string;
  isPublic: boolean;
  bomLines: RecipeBomLineRequest[];
  /** A plan, not a price: measured against what the stages actually weigh. */
  expectedCookingLossFactor: number;
  expectedFreezingLossFactor: number;
  /** "Recipe Addition": combine other recipes' outputs instead of cooking raw ingredients. */
  isComposed?: boolean;
};

/** How many whole units of a composed recipe to produce — same convention as a normal
 * production batch's own multiplier (integer, no fractional units). Combining already-finished
 * outputs loses no weight, so the output quantity is simply what the multiplier draws from
 * each component. No location: components are drawn from wherever their stock actually sits
 * (possibly split across kitchens) and the output always lands in Main Kitchen — never a
 * per-request choice. */
export type ComposeRecipeRequest = {
  multiplier: number;
};

export type ComposeRecipeComponentResponse = {
  componentSkuId: string;
  consumedQuantityG: number;
  costPerG: number;
  cost: number;
};

export type ComposeRecipeResponse = {
  recipeId: string;
  outputSkuId: string;
  outputQuantityG: number;
  totalCost: number;
  costPerG: number;
  components: ComposeRecipeComponentResponse[];
};

export type RecipeVersionCreateRequest = {
  effectiveFrom?: string;
  bomLines: RecipeBomLineRequest[];
  expectedCookingLossFactor: number;
  expectedFreezingLossFactor: number;
};

export type RecipeBomLineRequest = {
  ingredientItemId: string;
  quantityPerUnit: number;
  isPrimary: boolean;
};

// ─── Production Batches ─────────────────────────────────────────────────────

export type ProductionBatchSummaryParams = {
  status?: string;
  recipeVersionId?: string;
  outputLocationId?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

export type ProductionBatchCreateRequest = {
  recipeVersionId: string;
  outputLocationId: string;
  multiplier?: number;
};

export type ProductionRunCreateRequest = {
  outputLocationId: string;
  lines: Array<{ recipeVersionId: string; multiplier: number }>;
};

export type ProductionRunResponse = {
  id: string;
  runCode: string;
  batches: ProductionBatchResponse[];
};

/**
 * What the kitchen actually weighed out, keyed by ingredient SKU id. Every BOM line must
 * appear. The recipe supplies only the expectation these are measured against.
 */
export type ProductionBatchConsumeRequest = {
  actualQtyGByIngredientSkuId: Record<string, number>;
};

export type ProductionBatchResponse = {
  id: string;
  /** Public identity shown to users (BATCH-YYYY-NNNNNN). `id` is internal only. */
  batchCode: string;
  recipeVersionId: string;
  outputSkuId: string;
  outputLocationId: string;
  plannedOutputQtyG?: number;
  frozenOutputWeightG?: number | null;
  status: "IN_PROGRESS" | "FINALIZED" | string;
  startedAt: string;
  startedByUserId: string;
  finalizedAt?: string | null;
  finalizedByUserId?: string | null;
  effectiveCostPerG?: number | null;
  hasDeviation: boolean;
  deviationAcknowledgedAt?: string | null;
  deviationAcknowledgedByUserId?: string | null;
  deviationAcknowledgedNotes?: string | null;
  deviationStatus?: ProductionExceptionStatus | null;
  deviationReviewedAt?: string | null;
  deviationReviewedByUserId?: string | null;
  deviationReviewNotes?: string | null;
  /** Shrink the carrier ingredient ran out of weight to absorb; null when attribution balanced. */
  unabsorbedShrinkG?: number | null;
  stages: ProductionBatchStageResponse[];
  ingredients: ProductionBatchIngredientResponse[];
  recipeName?: string | null;
  outputSkuName?: string | null;
  productionRunId?: string | null;
  productionRunCode?: string | null;
  multiplier: number;
  /** Optional proof of the yield (photo, scale ticket) — never required. */
  evidenceAttachmentId?: string | null;
};

export type ProductionBatchStageResponse = {
  id: string;
  stageName: string;
  quantityG: number;
  recordedByUserId: string;
  recordedAt: string;
  notes?: string | null;
};

export type ProductionBatchIngredientResponse = {
  id: string;
  ingredientSkuId: string;
  plannedQuantityG: number;
  isCarrier?: boolean;
  consumedQuantityG?: number | null;
  costPerUnitG?: number | null;
  /** Weight left in the finished output once the batch's shrink was charged to the carrier. */
  finalQuantityG?: number | null;
  ingredientSkuName?: string | null;
};

/** A stage's measured loss beside the recipe's expectation for it. */
export type ProductionStageYieldResponse = {
  stageName: string;
  inputWeightG: number;
  outputWeightG: number;
  actualLossFactor: number;
  expectedLossFactor?: number | null;
  varianceFactor?: number | null;
  isOutsideStandard: boolean;
};

export type ProductionBatchStageRequest = {
  stageName: "RECEIVING" | "PREPARATION" | "COOKING" | "FREEZING" | string;
  quantityG: number;
  recordedAt?: string | null;
  notes?: string | null;
};

export type RecordFrozenOutputRequest = {
  frozenOutputWeightG: number;
  recordedAt?: string | null;
  notes?: string | null;
  /** Optional proof of the yield (photo, scale ticket) — never required. */
  evidenceAttachmentId?: string | null;
};

export type AcknowledgeDeviationsRequest = {
  notes: string;
  attachmentIds: string[];
};

export type ProductionExceptionStatus =
  | "AWAITING_EXPLANATION"
  | "AWAITING_GM_REVIEW"
  | "NEEDS_INFORMATION"
  | "RESOLVED"
  | "ESCALATED"
  | "INVESTIGATION_CLOSED"
  | string;

export type ProductionExceptionResponse = {
  batchId: string;
  /** Public identity shown to users (BATCH-YYYY-NNNNNN). batchId is internal only. */
  batchCode: string;
  recipeVersionId: string;
  outputLocationId: string;
  startedAt: string;
  batchStatus: string;
  exceptionStatus: ProductionExceptionStatus;
  ingredientDeviationCount: number;
  yieldDeviationCount: number;
  explainedAt?: string | null;
  explainedByUserId?: string | null;
  explanation?: string | null;
  evidenceAttachmentIds: string[];
  reviewedAt?: string | null;
  reviewedByUserId?: string | null;
  reviewNotes?: string | null;
  /**
   * Every round of the deviation conversation, oldest first. `explanation` and `reviewNotes`
   * above hold only the latest of each; this is the full accountability record.
   */
  history?: ProductionDeviationNote[];
  /** Set once escalated: who is accountable for the resulting investigation. */
  investigationOwnerUserId?: string | null;
  investigationClosedAt?: string | null;
  investigationClosedByUserId?: string | null;
  investigationOutcome?: string | null;
};

export type ProductionDeviationNote = {
  id: string;
  /** EXPLANATION — Kitchen Manager. REVIEW — General Manager. */
  kind: "EXPLANATION" | "REVIEW" | string;
  /** Review entries only. */
  decision?: "RESOLVE" | "REQUEST_INFORMATION" | "ESCALATE" | string | null;
  notes: string;
  authorUserId: string;
  recordedAt: string;
};

export type ReviewProductionDeviationRequest = {
  decision: "RESOLVE" | "REQUEST_INFORMATION" | "ESCALATE";
  notes: string;
  /** Required when decision is ESCALATE. */
  investigationOwnerUserId?: string | null;
};

export type CloseDeviationInvestigationRequest = { outcome: string };

export type ProductionBatchCostResponse = {
  batchId: string;
  effectiveCostPerG?: number | null;
  totalInputCost?: number | null;
  plannedOutputQtyG?: number;
  frozenOutputWeightG?: number | null;
};

export type ProductionBatchDeviationResponse = {
  id: string;
  ingredientSkuId: string;
  ingredientSkuCode: string;
  ingredientNameEn: string;
  ingredientNameAr: string;
  expectedQtyG: number;
  actualQtyG: number;
  variancePercent: number;
  tolerancePercent: number;
  /** Actual minus expected: positive means more was consumed than planned. */
  differenceG: number;
  decision: "Exceeded" | "WithinTolerance";
  createdAt: string;
};

// ─── Attachments ────────────────────────────────────────────────────────────

export type AttachmentResponse = {
  id: string;
  storageKey: string;
  fileName: string;
  contentType: string;
  sizeBytes: number;
  uploadedByUserId: string;
  uploadedAt: string;
};

// ─── Goods Receipts ──────────────────────────────────────────────────────────

export type GoodsReceiptRequest = {
  invoiceNumber?: string;
  supplierId: string;
  locationId: string;
  invoiceDate: string;
  /** @deprecated New receipts store tax treatment and rate per line. */
  vatRate?: number;
  notes?: string | null;
  lines: GoodsReceiptLineRequest[];
  attachmentId?: string | null;
};

export type GoodsReceiptLineRequest = {
  skuId: string;
  quantityReceived: number;
  unitCost: number;
  expiryDate?: string | null;
  paymentType: "cash" | "credit";
  paymentTerms?: "net-30" | "net-60" | "custom" | null;
  dueDate?: string | null;
  taxTreatment: "taxable" | "zero-rated" | "exempt";
  taxRate: number;
};

export type GoodsReceiptResponse = {
  purchaseInvoiceId: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  invoiceDate: string;
  receivedDateUtc: string;
  backdatedDays: number;
  subtotal: number;
  vatAmount: number;
  totalAmount: number;
  lines: GoodsReceiptLineResponse[];
};

export type GoodsReceiptDetailResponse = GoodsReceiptResponse & {
  status: string;
  vatRate: number;
  notes: string | null;
  attachmentId: string | null;
  signedReceiptAttachmentId: string | null;
};

export type UpdateGoodsReceiptRequest = {
  invoiceNumber: string;
  invoiceDate: string;
  notes?: string | null;
  lines?: UpdateGoodsReceiptLineRequest[];
  reason?: string | null;
};

export type UpdateGoodsReceiptLineRequest = {
  inventoryBatchId: string;
  quantityReceived: number;
  unitCost: number;
};

export type GoodsReceiptEditRequestResponse = {
  id: string;
  purchaseInvoiceId: string;
  status: string;
  reason: string;
  submittedByUserId: string;
  submittedAt: string;
  approvedByUserId: string | null;
  approvedAt: string | null;
  rejectionReason: string | null;
  proposedInvoiceNumber: string;
  proposedInvoiceDate: string;
  proposedNotes: string | null;
  lines: UpdateGoodsReceiptLineRequest[];
};

export type GoodsReceiptLineResponse = {
  skuId: string;
  skuCode: string;
  skuName: string;
  unitOfMeasure: string;
  quantityReceived: number;
  unitCost: number;
  totalAmount: number;
  inventoryBatchId: string;
  expiryDate?: string | null;
  paymentType?: "cash" | "credit" | null;
  paymentTerms?: "net-30" | "net-60" | "custom" | null;
  dueDate?: string | null;
  taxTreatment?: "taxable" | "zero-rated" | "exempt" | null;
  taxRate?: number | null;
  subtotal?: number | null;
  taxAmount?: number | null;
  /** Null when reading a stored receipt back — only the recording call knows the prior WAC. */
  previousWac?: number | null;
  newWac?: number | null;
  stockAfterReceiptG?: number | null;
};

export type ListGoodsReceiptsParams = {
  status?: string;
  supplierId?: string;
  invoiceNumber?: string;
  from?: string;
  to?: string;
  limit?: number;
  offset?: number;
};

// ─── Factory Safe / Wallet ──────────────────────────────────────────────────

export type WalletTransactionResponse = {
  id: string;
  type: "Deposit" | "CashPurchase" | "PayableSettlement" | "FactoryExpense" | "Reversal";
  amount: number;
  balanceEffect: number;
  balanceAfter: number;
  note: string | null;
  createdByName: string;
  createdAtUtc: string;
  purchaseInvoiceLineId: string | null;
  supplierName: string | null;
  invoiceNumber: string | null;
  skuCode: string | null;
  skuNameEn: string | null;
  skuNameAr: string | null;
};

export type WalletPayableResponse = {
  purchaseInvoiceLineId: string;
  purchaseInvoiceId: string;
  invoiceNumber: string;
  supplierId: string;
  supplierName: string;
  skuId: string;
  skuCode: string;
  skuNameEn: string;
  skuNameAr: string;
  dueDate: string | null;
  originalAmount: number;
  paidAmount: number;
  outstandingAmount: number;
  isOverdue: boolean;
};

export type WalletResponse = {
  balance: number;
  totalOutstandingPayables: number;
  overduePayablesCount: number;
  cashPaidToday: number;
  expensesToday: number;
  payables: WalletPayableResponse[];
  transactions: WalletTransactionResponse[];
};

export type WalletAmountRequest = { amount: number; note?: string | null };

// ─── Supplier statement ─────────────────────────────────────────────────────

export type SupplierStatementRow = {
  date: string;
  type: string;
  invoiceNumber: string | null;
  description: string | null;
  amount: number;
  runningBalance: number;
  createdByName: string;
};

export type SupplierStatementResponse = {
  supplierId: string;
  supplierName: string;
  from: string | null;
  to: string | null;
  openingBalance: number;
  closingBalance: number;
  rows: SupplierStatementRow[];
};

// ─── Employee ledger / statement ────────────────────────────────────────────

export type EmployeeLedgerEntryType = "Salary" | "Advance" | "Deduction" | "Allowance" | "Adjustment";

export type RecordEmployeeLedgerEntryRequest = {
  type: EmployeeLedgerEntryType;
  amount: number;
  entryDate: string;
  note?: string | null;
};

export type EmployeeLedgerEntryResponse = {
  id: string;
  employeeId: string;
  type: string;
  amount: number;
  balanceEffect: number;
  runningBalance: number;
  entryDate: string;
  note: string | null;
  createdByName: string;
  createdAtUtc: string;
};

export type EmployeeStatementResponse = {
  employeeId: string;
  employeeName: string;
  from: string | null;
  to: string | null;
  openingBalance: number;
  closingBalance: number;
  rows: EmployeeLedgerEntryResponse[];
};

// ─── Factory Expenses ───────────────────────────────────────────────────────

export type FactoryExpenseCategory = "Maintenance" | "Utilities" | "Transport" | "Cleaning" | "Office" | "Employee" | "Other";

export type FactoryExpenseResponse = {
  id: string;
  expenseNumber: string;
  category: FactoryExpenseCategory;
  description: string;
  payee: string | null;
  amount: number;
  expenseDate: string;
  status: "Recorded" | "Cancelled";
  cancellationReason: string | null;
  createdByUserId: string;
  createdByName: string;
  createdAtUtc: string;
  cancelledByUserId: string | null;
  cancelledAtUtc: string | null;
};

export type CreateFactoryExpenseRequest = {
  category: FactoryExpenseCategory;
  description: string;
  payee?: string | null;
  amount: number;
  expenseDate: string;
};

export type ListFactoryExpensesParams = {
  from?: string;
  to?: string;
  category?: string;
  status?: string;
};

// ─── Common query params ─────────────────────────────────────────────────────

export type ListSuppliersParams = {
  includeInactive?: boolean;
};

export type ListSkusParams = {
  includeInactive?: boolean;
  classification?: string;
};

// ─── Generic report export ───────────────────────────────────────────────────

export type ReportExportColumn = {
  key: string;
  labelEn: string;
  labelAr: string;
};

export type ReportExportRequest = {
  titleEn: string;
  titleAr: string;
  columns: ReportExportColumn[];
  rows: string[][];
  /** Opens the sheet right-to-left. Defaults to the page direction. */
  rightToLeft?: boolean;
};

export type StockCountExportRequest = {
  groupLabel: string;
  rows: {
    code: string;
    name: string;
    categoryCode?: string | null;
    categoryName?: string | null;
    unit: string;
    quantity: number;
    value: number;
  }[];
};
