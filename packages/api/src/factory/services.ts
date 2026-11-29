import type { ApiClient, RequestOptions } from "../clients";
import type {
  AdminDashboardResponse,
  AcknowledgeDeviationsRequest,
  ApprovalQueueParams,
  ApprovalQueueResponse,
  AttachmentResponse,
  AttendanceCorrectionRequest,
  AttendanceRecordResponse,
  AuditLogParams,
  AuditLogResponse,
  BranchAvailabilityResponse,
  BranchCostReportResponse,
  BranchCostReportSummaryParams,
  BranchCostReportSummaryResponse,
  BranchDiscrepancyReportLineResponse,
  BranchRequestCreate,
  BranchRequestResponse,
  CloseDiscrepancyRequest,
  ConfirmReceiptRequest,
  CurrentStockParams,
  CurrentStockResponse,
  StockBatchParams,
  StockBatchResponse,
  DocumentSearchParams,
  DocumentSearchResponse,
  DeadLetterDetail,
  DeadLetterSummary,
  EmployeeConsumptionRequest,
  EmployeeConsumptionResponse,
  EmployeeLedgerEntryResponse,
  EmployeeRequest,
  EmployeeResponse,
  EmployeeStatementResponse,
  RecordEmployeeLedgerEntryRequest,
  FactoryLoginRequest,
  FactoryLoginResponse,
  FactoryCurrentUserResponse,
  FactoryNotification,
  FactoryExpenseCategory,
  FactoryExpenseResponse,
  CreateFactoryExpenseRequest,
  FefoPickListResponse,
  FingerprintDeviceRequest,
  FingerprintDeviceResponse,
  GoodsReceiptDetailResponse,
  GoodsReceiptEditRequestResponse,
  GoodsReceiptRequest,
  GoodsReceiptResponse,
  UpdateGoodsReceiptRequest,
  InventoryAdjustmentRequest,
  InventoryAdjustmentResponse,
  KitchenAvailabilityResponse,
  KitchenRequestChainResponse,
  KitchenDiscrepancyReportLineResponse,
  KitchenDiscrepancyReportRequest,
  KitchenRequestCreate,
  KitchenRequestResponse,
  KitchenTransferRequest,
  KitchenTransferResponse,
  CreatePrepBatchRequest,
  PrepBatchRequest,
  PrepBatchResponse,
  ListAttendanceParams,
  ListBranchRequestsParams,
  ListDeadLettersParams,
  ListEmployeeConsumptionsParams,
  ListGoodsReceiptsParams,
  ListFactoryExpensesParams,
  ListInventoryAdjustmentsParams,
  ListKitchenRequestsParams,
  ListLocationsParams,
  LocationCreate,
  ListRecipesParams,
  ListShiftAssignmentsParams,
  ListSkusParams,
  ListSuppliersParams,
  LocationResponse,
  LocationUpdate,
  OutboundIntegrationQueueRow,
  PartialApprovalRequest,
  PermissionResponse,
  PostStockMovementsRequest,
  PostStockMovementsResponse,
  ProcessAttendanceRangeRequest,
  ProcessAttendanceRequest,
  ProductionBatchConsumeRequest,
  ProductionBatchCostResponse,
  ProductionBatchCreateRequest,
  ProductionBatchDeviationResponse,
  ProductionExceptionResponse,
  ReviewProductionDeviationRequest,
  CloseDeviationInvestigationRequest,
  UserDirectoryEntry,
  ProductionBatchResponse,
  ProductionRunCreateRequest,
  ProductionRunResponse,
  ProductionBatchStageRequest,
  RecordFrozenOutputRequest,
  ProductionStageYieldResponse,
  ProductionBatchSummaryParams,
  PunchLogRequest,
  PunchLogResponse,
  ComposeRecipeRequest,
  ComposeRecipeResponse,
  RecipeCreateRequest,
  RecipeResponse,
  RecipeSummaryResponse,
  RecipeVersionCreateRequest,
  RecipeVersionResponse,
  RejectRequest,
  ReportExportRequest,
  RolePermissionsUpdateRequest,
  RoleResponse,
  ShiftAssignmentRequest,
  ShiftAssignmentResponse,
  ShiftRequest,
  ShiftResponse,
  Sku,
  SkuCategory,
  StockCountExportRequest,
  SkuCreate,
  SkuStatusUpdate,
  SkuUpdate,
  UnitOfMeasureDefinition,
  Supplier,
  SupplierCreate,
  SupplierStatementResponse,
  SupplierStatusUpdate,
  SupplierUpdate,
  SetDefaultReceivingLocationRequest,
  UserCreateRequest,
  UserPasswordChangeRequest,
  UserPermissionsUpdateRequest,
  UserProfileUpdateRequest,
  UserResponse,
  UserRoleUpdateRequest,
  UserStatusUpdateRequest,
  WalletAmountRequest,
  WalletResponse,
} from "./dto";

function qs(record: Record<string, string | number | boolean | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(record)) {
    if (value === undefined || value === null || value === "") continue;
    search.set(key, String(value));
  }
  const s = search.toString();
  return s ? `?${s}` : "";
}

/**
 * Factory Auth API.
 */
export function authApi(client: ApiClient) {
  return {
    login: (body: FactoryLoginRequest) =>
      client.post<FactoryLoginResponse>("/api/identity/auth/login", body),
    me: () => client.get<FactoryCurrentUserResponse>("/api/identity/auth/me"),
  };
}

/**
 * Factory Suppliers API.
 *
 * Every mutation accepts a `RequestOptions` argument so callers can supply an
 * explicit `idempotencyKey` when retrying — the client otherwise generates a
 * fresh UUID per call.
 */
export function suppliersApi(client: ApiClient) {
  return {
    list: (params: ListSuppliersParams = {}) =>
      client.get<Supplier[]>(
        `/api/factory/suppliers${qs({ includeInactive: params.includeInactive })}`,
      ),
    get: (id: string) => client.get<Supplier>(`/api/factory/suppliers/${id}`),
    create: (body: SupplierCreate, opts?: RequestOptions) =>
      client.post<Supplier>("/api/factory/suppliers", body, opts),
    update: (id: string, body: SupplierUpdate, opts?: RequestOptions) =>
      client.put<void>(`/api/factory/suppliers/${id}`, body, opts),
    updateStatus: (id: string, body: SupplierStatusUpdate, opts?: RequestOptions) =>
      client.put<Supplier>(`/api/factory/suppliers/${id}/status`, body, opts),
    deactivate: (id: string, opts?: RequestOptions) =>
      client.put<Supplier>(`/api/factory/suppliers/${id}/status`, { isActive: false }, opts),
    delete: (id: string, opts?: RequestOptions) =>
      client.delete<void>(`/api/factory/suppliers/${id}`, opts),
    statement: (id: string, params: { from?: string; to?: string } = {}) =>
      client.get<SupplierStatementResponse>(`/api/factory/suppliers/${id}/statement${qs(params)}`),
  };
}

/**
 * Factory SKUs API. Same idempotency contract as suppliers.
 */
export function skusApi(client: ApiClient) {
  return {
    classifications: () =>
      client.get<string[]>("/api/factory/skus/classifications"),
    unitsOfMeasure: () =>
      client.get<UnitOfMeasureDefinition[]>("/api/factory/skus/units-of-measure"),
    categories: () => client.get<SkuCategory[]>("/api/factory/skus/categories"),
    list: (params: ListSkusParams = {}) =>
      client.get<Sku[]>(
        `/api/factory/skus${qs({
          includeInactive: params.includeInactive,
          classification: params.classification,
        })}`,
      ),
    get: (id: string) => client.get<Sku>(`/api/factory/skus/${id}`),
    create: (body: SkuCreate, opts?: RequestOptions) =>
      client.post<Sku>("/api/factory/skus", body, opts),
    update: (id: string, body: SkuUpdate, opts?: RequestOptions) =>
      client.put<void>(`/api/factory/skus/${id}`, body, opts),
    updateStatus: (id: string, body: SkuStatusUpdate, opts?: RequestOptions) =>
      client.put<Sku>(`/api/factory/skus/${id}/status`, body, opts),
    deactivate: (id: string, opts?: RequestOptions) =>
      client.put<Sku>(`/api/factory/skus/${id}/status`, { isActive: false }, opts),
    delete: (id: string, opts?: RequestOptions) =>
      client.delete<void>(`/api/factory/skus/${id}`, opts),
  };
}

/**
 * Factory Inventory API.
 */
export function inventoryApi(client: ApiClient) {
  return {
    currentStock: (params: CurrentStockParams = {}) =>
      client.get<CurrentStockResponse[]>(
        `/api/factory/inventory/current-stock${qs({ skuId: params.skuId, locationId: params.locationId, includeEmpty: params.includeEmpty })}`,
      ),
    postStockMovements: (body: PostStockMovementsRequest, opts?: RequestOptions) =>
      client.post<PostStockMovementsResponse>("/api/factory/inventory/stock-movements", body, opts),
    batches: (params: StockBatchParams) =>
      client.get<StockBatchResponse[]>(
        `/api/factory/inventory/batches${qs({ skuId: params.skuId, locationId: params.locationId })}`,
      ),
    recompute: (opts?: RequestOptions) =>
      client.post<void>("/api/factory/inventory/recompute", {}, opts),
  };
}

/**
 * Factory Locations API.
 */
export function locationsApi(client: ApiClient) {
  return {
    list: (params: ListLocationsParams = {}) =>
      client.get<LocationResponse[]>(`/api/factory/locations${qs({ type: params.type, isActive: params.isActive })}`),
    create: (body: LocationCreate, opts?: RequestOptions) =>
      client.post<LocationResponse>("/api/factory/locations", body, opts),
    update: (id: string, body: LocationUpdate, opts?: RequestOptions) =>
      client.put<LocationResponse>(`/api/factory/locations/${id}`, body, opts),
  };
}

/**
 * Kitchen request workflow API.
 */
export function kitchenRequestsApi(client: ApiClient) {
  return {
    create: (body: KitchenRequestCreate, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>("/api/factory/kitchen/requests", body, opts),
    list: (params: ListKitchenRequestsParams = {}) =>
      client.get<KitchenRequestResponse[]>(
        `/api/factory/kitchen/requests${qs({
          status: params.status,
          requesterId: params.requesterId,
          from: params.from,
          to: params.to,
          origin: params.origin,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    pickList: (id: string) => client.get<FefoPickListResponse>(`/api/factory/kitchen/requests/${id}/pick-list`),
    availability: (id: string) =>
      client.get<KitchenAvailabilityResponse[]>(`/api/factory/kitchen/requests/${id}/availability`),
    chain: (id: string) =>
      client.get<KitchenRequestChainResponse>(`/api/factory/kitchen/requests/${id}/chain`),
    approveFull: (id: string, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/approve-full`, {}, opts),
    approvePartial: (id: string, body: PartialApprovalRequest, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/approve-partial`, body, opts),
    reject: (id: string, body: RejectRequest, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/reject`, body, opts),
    dispatch: (id: string) => client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/dispatch`, {}),
    confirmReceipt: (id: string, body: ConfirmReceiptRequest, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/confirm-receipt`, body, opts),
    closeDiscrepancy: (id: string, body: CloseDiscrepancyRequest, opts?: RequestOptions) =>
      client.post<KitchenRequestResponse>(`/api/factory/kitchen/requests/${id}/close-discrepancy`, body, opts),
    discrepancyReport: (id: string, body: KitchenDiscrepancyReportRequest, opts?: RequestOptions) =>
      client.post<{ requestId: string; status: string; reported: boolean }>(
        `/api/factory/kitchen/requests/${id}/discrepancy-report`,
        body,
        opts,
      ),
    discrepancyHistory: (params: { from?: string; to?: string } = {}) =>
      client.get<KitchenDiscrepancyReportLineResponse[]>(
        `/api/factory/kitchen/requests/discrepancy-history${qs({ from: params.from, to: params.to })}`,
      ),
  };
}

export function kitchenTransfersApi(client: ApiClient) {
  return {
    create: (body: KitchenTransferRequest, opts?: RequestOptions) =>
      client.post<KitchenTransferResponse>("/api/factory/kitchen/transfers", body, opts),
  };
}

export function kitchenStockApi(client: ApiClient) {
  return {
    createPrepBatch: (body: CreatePrepBatchRequest, opts?: RequestOptions) =>
      client.post<PrepBatchResponse>("/api/factory/kitchen/prep-batches", body, opts),
    recordPrepBatch: (batchId: string, body: PrepBatchRequest, opts?: RequestOptions) =>
      client.post<PrepBatchResponse>(`/api/factory/kitchen/stock/${batchId}/prep-batches`, body, opts),
  };
}

/**
 * Branch request workflow API.
 */
export function branchRequestsApi(client: ApiClient) {
  return {
    create: (body: BranchRequestCreate, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>("/api/factory/branch-requests", body, opts),
    list: (params: ListBranchRequestsParams = {}) =>
      client.get<BranchRequestResponse[]>(
        `/api/factory/branch-requests${qs({
          status: params.status,
          branchLocationId: params.branchLocationId,
          externalRequestNumber: params.externalRequestNumber,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    get: (id: string) => client.get<BranchRequestResponse>(`/api/factory/branch-requests/${id}`),
    pickList: (id: string) => client.get<FefoPickListResponse>(`/api/factory/branch-requests/${id}/pick-list`),
    availability: (id: string) =>
      client.get<BranchAvailabilityResponse[]>(`/api/factory/branch-requests/${id}/availability`),
    costReport: (id: string) =>
      client.get<BranchCostReportResponse>(`/api/factory/branch-requests/${id}/cost-report`),
    costReportSummary: (params: BranchCostReportSummaryParams = {}) =>
      client.get<BranchCostReportSummaryResponse>(
        `/api/factory/branch-requests/cost-report-summary${qs({
          from: params.from,
          to: params.to,
          branchLocationId: params.branchLocationId,
        })}`,
      ),
    approveFull: (id: string, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/approve-full`, {}, opts),
    approvePartial: (id: string, body: PartialApprovalRequest, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/approve-partial`, body, opts),
    reject: (id: string, body: RejectRequest, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/reject`, body, opts),
    dispatch: (id: string) => client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/dispatch`, {}),
    confirmReceipt: (id: string, body: ConfirmReceiptRequest, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/confirm-receipt`, body, opts),
    closeDiscrepancy: (id: string, body: CloseDiscrepancyRequest, opts?: RequestOptions) =>
      client.post<BranchRequestResponse>(`/api/factory/branch-requests/${id}/close-discrepancy`, body, opts),
    discrepancyReport: (params: BranchCostReportSummaryParams = {}) =>
      client.get<BranchDiscrepancyReportLineResponse[]>(
        `/api/factory/branch-requests/discrepancy-report${qs({
          from: params.from,
          to: params.to,
          branchLocationId: params.branchLocationId,
        })}`,
      ),
  };
}

/**
 * Factory Inventory Adjustments API.
 */
export function inventoryAdjustmentsApi(client: ApiClient) {
  return {
    list: (params: ListInventoryAdjustmentsParams = {}) =>
      client.get<InventoryAdjustmentResponse[]>(
        `/api/factory/inventory-adjustments${qs({
          status: params.status,
          reasonCode: params.reasonCode,
          sourceLocationId: params.sourceLocationId,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    create: (body: InventoryAdjustmentRequest, opts?: RequestOptions) =>
      client.post<InventoryAdjustmentResponse>("/api/factory/inventory-adjustments", body, opts),
    approve: (id: string, opts?: RequestOptions) =>
      client.post<InventoryAdjustmentResponse>(`/api/factory/inventory-adjustments/${id}/approve`, {}, opts),
    reject: (id: string, body: RejectRequest, opts?: RequestOptions) =>
      client.post<InventoryAdjustmentResponse>(`/api/factory/inventory-adjustments/${id}/reject`, body, opts),
  };
}

/**
 * Factory Employee Consumption API.
 */
export function employeeConsumptionsApi(client: ApiClient) {
  return {
    list: (params: ListEmployeeConsumptionsParams = {}) =>
      client.get<EmployeeConsumptionResponse[]>(
        `/api/factory/employee-consumptions${qs({
          status: params.status,
          sourceLocationId: params.sourceLocationId,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    create: (body: EmployeeConsumptionRequest, opts?: RequestOptions) =>
      client.post<EmployeeConsumptionResponse>("/api/factory/employee-consumptions", body, opts),
  };
}

/**
 * Factory admin workflow API.
 */
export function factoryAdminApi(client: ApiClient) {
  return {
    dashboard: () => client.get<AdminDashboardResponse>("/api/factory/admin/dashboard"),
    approvalQueue: (params: ApprovalQueueParams = {}) =>
      client.get<ApprovalQueueResponse>(`/api/factory/admin/approval-queue${qs({ limit: params.limit })}`),
    // Role-aware audit endpoint: GM/FactoryAdmin see the full trail, other
    // roles are server-scoped to their own actions (end-of-day self-audit).
    audit: (params: AuditLogParams = {}) =>
      client.get<AuditLogResponse>(
        `/api/factory/audit${qs({
          actorId: params.actorId,
          action: params.action,
          area: params.area,
          affectedEntity: params.affectedEntity,
          affectedId: params.affectedId,
          from: params.from,
          to: params.to,
          limit: params.limit,
        })}`,
      ),
    documents: (params: DocumentSearchParams = {}) =>
      client.get<DocumentSearchResponse>(
        `/api/factory/admin/documents${qs({
          entityType: params.entityType,
          entityId: params.entityId,
          linkType: params.linkType,
          limit: params.limit,
        })}`,
      ),
    documentsExportCsv: (params: DocumentSearchParams = {}) =>
      client.get<string>(
        `/api/factory/admin/documents/export.csv${qs({
          entityType: params.entityType,
          entityId: params.entityId,
          linkType: params.linkType,
        })}`,
      ),
    documentsExportXlsx: (params: DocumentSearchParams = {}) =>
      client.blob(
        `/api/factory/admin/documents/export.xlsx${qs({
          entityType: params.entityType,
          entityId: params.entityId,
          linkType: params.linkType,
        })}`,
      ),
    documentsExportPdf: (params: DocumentSearchParams = {}) =>
      client.blob(
        `/api/factory/admin/documents/export.pdf${qs({
          entityType: params.entityType,
          entityId: params.entityId,
          linkType: params.linkType,
        })}`,
      ),
    setDefaultReceivingLocation: (body: SetDefaultReceivingLocationRequest, opts?: RequestOptions) =>
      client.put<LocationResponse>("/api/factory/locations/default-receiving", body, opts),
  };
}

export function usersApi(client: ApiClient) {
  return {
    list: () => client.get<UserResponse[]>("/api/identity/users"),
    /** Id + name for every user; readable by any signed-in role, unlike list(). */
    directory: () => client.get<UserDirectoryEntry[]>("/api/identity/users/directory"),
    roles: () => client.get<RoleResponse[]>("/api/identity/users/roles"),
    permissions: () => client.get<PermissionResponse[]>("/api/identity/users/permissions"),
    create: (body: UserCreateRequest, opts?: RequestOptions) =>
      client.post<UserResponse>("/api/identity/users", body, opts),
    updateRole: (id: string, body: UserRoleUpdateRequest, opts?: RequestOptions) =>
      client.put<UserResponse>(`/api/identity/users/${id}/role`, body, opts),
    updateProfile: (id: string, body: UserProfileUpdateRequest, opts?: RequestOptions) =>
      client.put<UserResponse>(`/api/identity/users/${id}`, body, opts),
    changePassword: (id: string, body: UserPasswordChangeRequest, opts?: RequestOptions) =>
      client.put<UserResponse>(`/api/identity/users/${id}/password`, body, opts),
    updatePermissions: (id: string, body: UserPermissionsUpdateRequest, opts?: RequestOptions) =>
      client.put<UserResponse>(`/api/identity/users/${id}/permissions`, body, opts),
    updateRolePermissions: (id: string, body: RolePermissionsUpdateRequest, opts?: RequestOptions) =>
      client.put<RoleResponse>(`/api/identity/users/roles/${id}/permissions`, body, opts),
    updateStatus: (id: string, body: UserStatusUpdateRequest, opts?: RequestOptions) =>
      client.put<UserResponse>(`/api/identity/users/${id}/status`, body, opts),
  };
}

export function deadLettersApi(client: ApiClient) {
  return {
    list: (params: ListDeadLettersParams = {}) =>
      client.get<DeadLetterSummary[]>(
        `/api/factory/admin/dead-letters${qs({
          destination: params.destination,
          from: params.from,
          to: params.to,
          limit: params.limit,
        })}`,
      ),
    get: (id: string) => client.get<DeadLetterDetail>(`/api/factory/admin/dead-letters/${id}`),
    retry: (id: string, opts?: RequestOptions) =>
      client.post<OutboundIntegrationQueueRow>(`/api/factory/admin/dead-letters/${id}/retry`, {}, opts),
  };
}

export function employeesApi(client: ApiClient) {
  return {
    list: () => client.get<EmployeeResponse[]>("/api/factory/admin/employees"),
    create: (body: EmployeeRequest, opts?: RequestOptions) =>
      client.post<EmployeeResponse>("/api/factory/admin/employees", body, opts),
    update: (id: string, body: EmployeeRequest, opts?: RequestOptions) =>
      client.put<EmployeeResponse>(`/api/factory/admin/employees/${id}`, body, opts),
    deactivate: (id: string, opts?: RequestOptions) =>
      client.post<EmployeeResponse>(`/api/factory/admin/employees/${id}/deactivate`, {}, opts),
    reactivate: (id: string, opts?: RequestOptions) =>
      client.post<EmployeeResponse>(`/api/factory/admin/employees/${id}/reactivate`, {}, opts),
    recordLedgerEntry: (id: string, body: RecordEmployeeLedgerEntryRequest, opts?: RequestOptions) =>
      client.post<EmployeeLedgerEntryResponse>(`/api/factory/employees/${id}/ledger`, body, opts),
    statement: (id: string, params: { from?: string; to?: string } = {}) =>
      client.get<EmployeeStatementResponse>(`/api/factory/employees/${id}/statement${qs(params)}`),
  };
}

export function shiftsApi(client: ApiClient) {
  return {
    list: () => client.get<ShiftResponse[]>("/api/factory/admin/shifts"),
    create: (body: ShiftRequest, opts?: RequestOptions) =>
      client.post<ShiftResponse>("/api/factory/admin/shifts", body, opts),
  };
}

export function shiftAssignmentsApi(client: ApiClient) {
  return {
    list: (params: ListShiftAssignmentsParams = {}) =>
      client.get<ShiftAssignmentResponse[]>(
        `/api/factory/admin/shift-assignments${qs({ employeeId: params.employeeId })}`,
      ),
    create: (body: ShiftAssignmentRequest, opts?: RequestOptions) =>
      client.post<ShiftAssignmentResponse>("/api/factory/admin/shift-assignments", body, opts),
  };
}

export function fingerprintDevicesApi(client: ApiClient) {
  return {
    list: () => client.get<FingerprintDeviceResponse[]>("/api/factory/admin/fingerprint-devices"),
    create: (body: FingerprintDeviceRequest, opts?: RequestOptions) =>
      client.post<FingerprintDeviceResponse>("/api/factory/admin/fingerprint-devices", body, opts),
  };
}

export function attendanceApi(client: ApiClient) {
  return {
    createPunchLog: (body: PunchLogRequest, opts?: RequestOptions) =>
      client.post<PunchLogResponse>("/api/factory/admin/attendance/punch-logs", body, opts),
    process: (body: ProcessAttendanceRequest, opts?: RequestOptions) =>
      client.post<AttendanceRecordResponse[]>("/api/factory/admin/attendance/process", body, opts),
    processRange: (body: ProcessAttendanceRangeRequest, opts?: RequestOptions) =>
      client.post<AttendanceRecordResponse[]>("/api/factory/admin/attendance/process-range", body, opts),
    list: (params: ListAttendanceParams = {}) =>
      client.get<AttendanceRecordResponse[]>(
        `/api/factory/admin/attendance${qs({ workDate: params.workDate, fromDate: params.fromDate, toDate: params.toDate, employeeId: params.employeeId })}`,
      ),
    correct: (id: string, body: AttendanceCorrectionRequest, opts?: RequestOptions) =>
      client.post<AttendanceRecordResponse>(`/api/factory/admin/attendance/${id}/correct`, body, opts),
  };
}

export function recipesApi(client: ApiClient) {
  return {
    list: (params: ListRecipesParams = {}) =>
      client.get<RecipeSummaryResponse[]>(
        `/api/factory/recipes${qs({
          category: params.category,
          isPublic: params.isPublic,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    get: (id: string) => client.get<RecipeResponse>(`/api/factory/recipes/${id}`),
    create: (body: RecipeCreateRequest, opts?: RequestOptions) =>
      client.post<RecipeResponse>("/api/factory/recipes", body, opts),
    addVersion: (id: string, body: RecipeVersionCreateRequest, opts?: RequestOptions) =>
      client.post<RecipeVersionResponse>(`/api/factory/recipes/${id}/versions`, body, opts),
    archiveVersion: (id: string, versionId: string, opts?: RequestOptions) =>
      client.post<RecipeVersionResponse>(`/api/factory/recipes/${id}/archive${qs({ versionId })}`, {}, opts),
    setPrimary: (id: string, opts?: RequestOptions) =>
      client.put<RecipeResponse>(`/api/factory/recipes/${id}/primary`, {}, opts),
    compose: (id: string, body: ComposeRecipeRequest, opts?: RequestOptions) =>
      client.post<ComposeRecipeResponse>(`/api/factory/recipes/${id}/compose`, body, opts),
  };
}

export function productionBatchesApi(client: ApiClient) {
  return {
    list: (params: ProductionBatchSummaryParams = {}) =>
      client.get<ProductionBatchResponse[]>(
        `/api/factory/production-batches${qs({
          status: params.status,
          recipeVersionId: params.recipeVersionId,
          outputLocationId: params.outputLocationId,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    create: (body: ProductionBatchCreateRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>("/api/factory/production-batches", body, opts),
    createRun: (body: ProductionRunCreateRequest, opts?: RequestOptions) =>
      client.post<ProductionRunResponse>("/api/factory/production-batches/runs", body, opts),
    get: (id: string) => client.get<ProductionBatchResponse>(`/api/factory/production-batches/${id}`),
    addStage: (id: string, body: ProductionBatchStageRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/stages`, body, opts),
    consume: (id: string, body: ProductionBatchConsumeRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/consume`, body, opts),
    recordFrozenOutput: (id: string, body: RecordFrozenOutputRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/frozen-output`, body, opts),
    acknowledgeDeviations: (id: string, body: AcknowledgeDeviationsRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/acknowledge-deviations`, body, opts),
    exceptions: (status?: string) =>
      client.get<ProductionExceptionResponse[]>(
        `/api/factory/production-batches/exceptions${qs({ status, limit: 100, offset: 0 })}`,
      ),
    reviewDeviations: (id: string, body: ReviewProductionDeviationRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/review-deviations`, body, opts),
    closeInvestigation: (id: string, body: CloseDeviationInvestigationRequest, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/close-investigation`, body, opts),
    cost: (id: string) => client.get<ProductionBatchCostResponse>(`/api/factory/production-batches/${id}/cost`),
    deviations: (id: string) =>
      client.get<ProductionBatchDeviationResponse[]>(`/api/factory/production-batches/${id}/deviations`),
    yield: (id: string) =>
      client.get<ProductionStageYieldResponse[]>(`/api/factory/production-batches/${id}/yield`),
    finalize: (id: string, opts?: RequestOptions) =>
      client.post<ProductionBatchResponse>(`/api/factory/production-batches/${id}/finalize`, {}, opts),
  };
}

export function attachmentsApi(client: ApiClient) {
  return {
    upload: (file: File, opts?: RequestOptions) => {
      const body = new FormData();
      body.set("file", file);
      return client.post<AttachmentResponse>("/api/factory/attachments", body, opts);
    },
    download: (id: string) => client.blob(`/api/factory/attachments/${id}`),
    downloadWithName: (id: string) => client.blobWithName(`/api/factory/attachments/${id}`),
  };
}

/**
 * Factory Notifications API.
 */
export function notificationsApi(client: ApiClient) {
  return {
    unreadCount: () => client.get<number>("/api/factory/notifications/unread-count"),
    recent: (limit = 50) => client.get<FactoryNotification[]>(`/api/factory/notifications/recent${qs({ limit })}`),
    markRead: (id: string, opts?: RequestOptions) =>
      client.post<FactoryNotification>(`/api/factory/notifications/${id}/read`, {}, opts),
    markAllRead: (opts?: RequestOptions) =>
      client.post<void>("/api/factory/notifications/mark-all-read", {}, opts),
  };
}

/**
 * Factory Goods Receipts API.
 */
export function goodsReceiptsApi(client: ApiClient) {
  return {
    list: (params: ListGoodsReceiptsParams = {}) =>
      client.get<GoodsReceiptDetailResponse[]>(
        `/api/factory/goods-receipts${qs({
          status: params.status,
          supplierId: params.supplierId,
          invoiceNumber: params.invoiceNumber,
          from: params.from,
          to: params.to,
          limit: params.limit,
          offset: params.offset,
        })}`,
      ),
    get: (id: string) =>
      client.get<GoodsReceiptDetailResponse>(`/api/factory/goods-receipts/${id}`),
    record: (body: GoodsReceiptRequest, opts?: RequestOptions) =>
      client.post<GoodsReceiptResponse>("/api/factory/goods-receipts", body, opts),
    update: (id: string, body: UpdateGoodsReceiptRequest, opts?: RequestOptions) =>
      client.put<GoodsReceiptDetailResponse>(`/api/factory/goods-receipts/${id}`, body, opts),
    requestLateEdit: (id: string, body: UpdateGoodsReceiptRequest, opts?: RequestOptions) =>
      client.post<GoodsReceiptEditRequestResponse>(`/api/factory/goods-receipts/${id}/edit-requests`, body, opts),
    getEditRequest: (id: string) =>
      client.get<GoodsReceiptEditRequestResponse>(`/api/factory/goods-receipts/edit-requests/${id}`),
    void: (id: string, opts?: RequestOptions) =>
      client.post<GoodsReceiptDetailResponse>(`/api/factory/goods-receipts/${id}/void`, {}, opts),
    attachSignedReceipt: (id: string, attachmentId: string, opts?: RequestOptions) =>
      client.post<void>(`/api/factory/goods-receipts/${id}/signed-receipt`, { attachmentId }, opts),
    attachSupplierInvoice: (id: string, attachmentId: string, opts?: RequestOptions) =>
      client.post<void>(`/api/factory/goods-receipts/${id}/supplier-invoice`, { attachmentId }, opts),
  };
}

export function walletApi(client: ApiClient) {
  return {
    get: () => client.get<WalletResponse>("/api/factory/wallet"),
    deposit: (body: WalletAmountRequest, opts?: RequestOptions) =>
      client.post<{ id: string }>("/api/factory/wallet/deposits", body, opts),
    settle: (purchaseInvoiceLineId: string, body: WalletAmountRequest, opts?: RequestOptions) =>
      client.post<{ id: string }>(`/api/factory/wallet/payables/${purchaseInvoiceLineId}/settlements`, body, opts),
  };
}

export function factoryExpensesApi(client: ApiClient) {
  return {
    list: (params: ListFactoryExpensesParams = {}) => client.get<FactoryExpenseResponse[]>(
      `/api/factory/factory-expenses${qs(params)}`,
    ),
    categories: () => client.get<FactoryExpenseCategory[]>("/api/factory/factory-expenses/categories"),
    record: (body: CreateFactoryExpenseRequest, opts?: RequestOptions) =>
      client.post<FactoryExpenseResponse>("/api/factory/factory-expenses", body, opts),
    cancel: (id: string, reason: string, opts?: RequestOptions) =>
      client.post<FactoryExpenseResponse>(`/api/factory/factory-expenses/${id}/cancel`, { reason }, opts),
  };
}

export function reportExportApi(client: ApiClient) {
  return {
    xlsx: (body: ReportExportRequest) =>
      client.postBlob("/api/factory/reports/export/xlsx", {
        rightToLeft: typeof document !== "undefined" && document.documentElement.dir === "rtl",
        ...body,
      }),
    pdf: (body: ReportExportRequest) => client.postBlob("/api/factory/reports/export/pdf", body),
    stockCount: (body: StockCountExportRequest) => client.postBlob("/api/factory/reports/export/stock-count", body),
  };
}

export type SuppliersApi = ReturnType<typeof suppliersApi>;
export type ReportExportApi = ReturnType<typeof reportExportApi>;
export type SkusApi = ReturnType<typeof skusApi>;
export type AttachmentsApi = ReturnType<typeof attachmentsApi>;
export type AuthApi = ReturnType<typeof authApi>;
export type BranchRequestsApi = ReturnType<typeof branchRequestsApi>;
export type DeadLettersApi = ReturnType<typeof deadLettersApi>;
export type EmployeesApi = ReturnType<typeof employeesApi>;
export type EmployeeConsumptionsApi = ReturnType<typeof employeeConsumptionsApi>;
export type FactoryAdminApi = ReturnType<typeof factoryAdminApi>;
export type FingerprintDevicesApi = ReturnType<typeof fingerprintDevicesApi>;
export type InventoryApi = ReturnType<typeof inventoryApi>;
export type InventoryAdjustmentsApi = ReturnType<typeof inventoryAdjustmentsApi>;
export type AttendanceApi = ReturnType<typeof attendanceApi>;
export type KitchenRequestsApi = ReturnType<typeof kitchenRequestsApi>;
export type KitchenTransfersApi = ReturnType<typeof kitchenTransfersApi>;
export type KitchenStockApi = ReturnType<typeof kitchenStockApi>;
export type LocationsApi = ReturnType<typeof locationsApi>;
export type GoodsReceiptsApi = ReturnType<typeof goodsReceiptsApi>;
export type NotificationsApi = ReturnType<typeof notificationsApi>;
export type ProductionBatchesApi = ReturnType<typeof productionBatchesApi>;
export type RecipesApi = ReturnType<typeof recipesApi>;
export type ShiftAssignmentsApi = ReturnType<typeof shiftAssignmentsApi>;
export type ShiftsApi = ReturnType<typeof shiftsApi>;
export type UsersApi = ReturnType<typeof usersApi>;
export type WalletApi = ReturnType<typeof walletApi>;
export type FactoryExpensesApi = ReturnType<typeof factoryExpensesApi>;
