# Factory OS Frontend API Integration Guide

This is the frontend handoff for the current Factory OS API surface. It maps app UX areas and personas to the available endpoints, request/response DTOs, statuses, auth requirements, and known scope limits.

SLA flows are intentionally excluded because the client disapproved them.

## Integration Defaults

Base API path: `/api/factory`

Auth:
- Login with `POST /api/factory/auth/login`.
- Store `LoginResponse.token`.
- Send `Authorization: Bearer <token>` on protected endpoints.
- Use `LoginResponse.role` and `LoginResponse.permissions` to decide navigation and action visibility.

Mutation headers:
- For stock-impacting or external-sync mutations, send an `Idempotency-Key` header with a UUID.
- Known endpoints using idempotency internally include goods receipt recording, stock movement posting, adjustment approval, employee consumption approval, and similar stock posting actions.

Common HTTP handling:
- `400`: validation error. Show field or form-level validation message.
- `401`: unauthenticated. Send user to login/session-expired flow.
- `403`: authenticated but not allowed. Hide/disable the action for future renders.
- `404`: stale or missing record. Refresh the list and show "record not found".
- `409`: business rule conflict. Show the backend message as an operational blocker.
- `500`: unexpected server error. Show retry/support state.

List endpoint conventions:
- New operational list endpoints accept `limit` and `offset`.
- Valid range is `limit=1..500` and `offset>=0`.
- Unknown statuses currently return an empty array on the new list endpoints.

Core roles:
- `GeneralManager`: broad admin, approvals, branch flow, dashboard, documents.
- `KitchenManager`: kitchen requests, recipes, production batches.
- `InventoryManager`: inventory/stock-oriented permissions when assigned.
- Branch/POS role is not modeled yet. Branch request submission and receipt confirmation are currently guarded as `GeneralManager`.

## Recommended Frontend Modules

Use these modules as the main navigation shape:

- Auth/session
- GM dashboard and approval queue
- Kitchen request queue
- Branch request queue
- Production batches
- Goods receipts
- Inventory stock and stock posting
- Inventory adjustments
- Employee consumption
- Recipes
- Master data: SKUs and suppliers
- Users and permissions
- Admin operations: audit, documents, employees, shifts, attendance, dead letters
- Notifications
- Attachments
- Development stubs and health

## Auth

### Login

`POST /api/factory/auth/login`

Request DTO: `LoginRequest`

```json
{
  "username": "admin",
  "password": "password"
}
```

Response DTO: `LoginResponse`

```json
{
  "token": "...",
  "username": "admin",
  "role": "GeneralManager",
  "permissions": ["inventory.view"],
  "expiresAtUtc": "2026-06-01T12:00:00Z"
}
```

Frontend use:
- Build route guards from `role` and `permissions`.
- Use `expiresAtUtc` for proactive session expiry handling.

## GM Dashboard And Approval Queue

Persona: General Manager.

### Dashboard

`GET /api/factory/admin/dashboard`

Auth: `GeneralManager`

Response DTO: `FactoryDashboardResponse`

Use for first screen KPI cards:
- `inventoryValue`
- `currentStockG`
- `activeSkuCount`
- `lowStockSkuCount`
- `expiringBatchCount`
- `pendingApprovalCount`
- `discrepancyCount`
- `pendingFinancialOutboundCount`
- `approvalBreakdown`

### Approval Queue

`GET /api/factory/admin/approval-queue?limit=100`

Auth: `GeneralManager`

Response DTO: `ApprovalQueueResponse`

Each item includes:
- `requestId`
- `requestType`
- `status`
- `summary`
- `detailPath`
- `approvePath`
- `rejectPath`

Frontend use:
- Render a unified approval inbox.
- Use `detailPath`, `approvePath`, and `rejectPath` as backend-provided routing/action hints.
- Still apply endpoint-specific request bodies where required, for example reject reason or partial approval map.

## Kitchen Request Flow

Personas: Kitchen staff/user submits, Kitchen Manager or GM approves/dispatches, receiving user confirms.

Statuses:
- `DRAFT`
- `SUBMITTED`
- `APPROVED_FULL`
- `APPROVED_PARTIAL`
- `REJECTED`
- `DISPATCHED`
- `RECEIVED`
- `DISCREPANCY_REVIEW`
- `CLOSED`

### List Kitchen Requests

`GET /api/factory/kitchen/requests`

Auth: `GeneralManager,KitchenManager`

Query:
- `status`
- `requesterId`
- `from`
- `to`
- `limit`
- `offset`

Response: `KitchenRequestResponse[]`

Use for kitchen request queue, filtering, and history.

### Submit Kitchen Request

`POST /api/factory/kitchen/requests`

Auth: any authenticated user.

Request DTO: `CreateKitchenRequestRequest`

```json
{
  "lines": [
    {
      "itemId": "sku-guid",
      "requestedQtyG": 500,
      "needByDate": "2026-06-02T08:00:00Z"
    }
  ]
}
```

Response: `KitchenRequestResponse`

### Kitchen Approval Actions

`POST /api/factory/kitchen/requests/{id}/approve-full`

`POST /api/factory/kitchen/requests/{id}/approve-partial`

Request DTO for partial: `ApprovePartialKitchenRequestRequest`

```json
{
  "approvedQtyByLineId": {
    "line-guid": 250
  }
}
```

`POST /api/factory/kitchen/requests/{id}/reject`

Request:

```json
{
  "reason": "Not needed today"
}
```

Auth: `GeneralManager,KitchenManager`

UI rules:
- Show approval buttons only for `SUBMITTED`.
- Show reject only before dispatch.
- Backend returns `409` for invalid status transitions.

### Kitchen Availability And Pick List

`GET /api/factory/kitchen/requests/{id}/availability`

Response: `AvailabilityCheckResponse[]`

`GET /api/factory/kitchen/requests/{id}/pick-list`

Response: `FefoPickListResponse`

Use:
- Availability can be shown before approval.
- Pick list is only valid after approval.
- Pick list returns FEFO batch selections with batch id, available qty, picked qty, expiry, unit cost, and received date.
- Show `409` as "cannot generate pick list yet" or "insufficient stock".

### Kitchen Dispatch And Receipt

`POST /api/factory/kitchen/requests/{id}/dispatch`

Auth: `GeneralManager,KitchenManager`

`POST /api/factory/kitchen/requests/{id}/confirm-receipt`

Request DTO: `ConfirmReceiptRequest`

```json
{
  "receivedQtyByLineId": {
    "line-guid": 500
  }
}
```

`POST /api/factory/kitchen/requests/{id}/close-discrepancy`

Auth: `GeneralManager,KitchenManager`

UI rules:
- Dispatch after `APPROVED_FULL` or `APPROVED_PARTIAL`.
- Confirm receipt after `DISPATCHED`.
- If received qty differs from dispatched qty, expect discrepancy review.
- Close discrepancy from `DISCREPANCY_REVIEW`.

### Kitchen Direct Transfer

`POST /api/factory/kitchen/transfers`

Auth: `GeneralManager,KitchenManager`

Request DTO: `CreateKitchenTransferRequest`

```json
{
  "fromLocationId": "location-guid",
  "toLocationId": "location-guid",
  "lines": [
    {
      "skuId": "sku-guid",
      "batchId": "batch-guid",
      "quantityG": 100
    }
  ]
}
```

Use for manual kitchen-to-kitchen or internal stock transfer screens.

## Branch Request Flow

Persona: Branch/POS request, GM approves/dispatches, branch confirms receipt.

Important caveat:
- No dedicated Branch/POS role exists yet. Current branch submit and confirm endpoints require `GeneralManager`.

Statuses:
- `DRAFT`
- `SUBMITTED`
- `APPROVED_FULL`
- `APPROVED_PARTIAL`
- `REJECTED`
- `DISPATCHED`
- `DISCREPANCY_REVIEW`
- `CLOSED`

### List Branch Requests

`GET /api/factory/branch-requests`

Auth: `GeneralManager`

Query:
- `status`
- `branchLocationId`
- `externalRequestNumber`
- `from`
- `to`
- `limit`
- `offset`

Response: `BranchRequestResponse[]`

Use for branch request queue and POS-originated request history.

### Submit Branch Request

`POST /api/factory/branch-requests`

Auth: `GeneralManager`

Request DTO: `CreateBranchRequestRequest`

```json
{
  "branchLocationId": "location-guid",
  "externalRequestNumber": "POS-REQ-1001",
  "lines": [
    {
      "skuId": "sku-guid",
      "requestedQtyG": 1000,
      "needByDate": "2026-06-02T08:00:00Z"
    }
  ]
}
```

Response: `BranchRequestResponse`

### Branch Detail

`GET /api/factory/branch-requests/{id}`

Auth: any authenticated user at controller level, but frontend should treat this as GM-only until branch roles are finalized.

### Branch Availability And Pick List

`GET /api/factory/branch-requests/{id}/availability`

`GET /api/factory/branch-requests/{id}/pick-list`

Auth: `GeneralManager`

Use:
- Availability supports approval decisions.
- Pick list supports FEFO warehouse picking after approval.
- `409` means not approved yet or insufficient stock.

### Branch Approval, Dispatch, Receipt

`POST /api/factory/branch-requests/{id}/approve-full`

`POST /api/factory/branch-requests/{id}/approve-partial`

`POST /api/factory/branch-requests/{id}/reject`

`POST /api/factory/branch-requests/{id}/dispatch`

`POST /api/factory/branch-requests/{id}/confirm-receipt`

`POST /api/factory/branch-requests/{id}/close-discrepancy`

`GET /api/factory/branch-requests/{id}/cost-report`

Auth: `GeneralManager`

Partial approval request:

```json
{
  "approvedQtyByLineId": {
    "line-guid": 750
  }
}
```

Receipt request:

```json
{
  "receivedQtyByLineId": {
    "line-guid": 750
  }
}
```

UI rules:
- Backend blocks self-approval.
- Show cost report after dispatch/receipt when cost visibility is needed.
- Receipt discrepancies go to discrepancy review and can be closed by GM.

## Production Batch Flow

Personas: Kitchen Manager, GM.

Statuses:
- `IN_PROGRESS`
- `FINALIZED`

Required stages:
- `RECEIVING`
- `PREPARATION`
- `COOKING`

### List Batches

`GET /api/factory/production-batches`

Auth: `GeneralManager,KitchenManager`

Query:
- `status`
- `recipeVersionId`
- `outputLocationId`
- `from`
- `to`
- `limit`
- `offset`

Response: `ProductionBatchResponse[]`

### Start Batch

`POST /api/factory/production-batches`

Auth: `GeneralManager,KitchenManager`

Request DTO: `StartProductionBatchRequest`

```json
{
  "recipeVersionId": "recipe-version-guid",
  "outputSkuId": "sku-guid",
  "outputLocationId": "location-guid",
  "plannedOutputQtyG": 10000
}
```

### Batch Detail And Stage Recording

`GET /api/factory/production-batches/{id}`

`POST /api/factory/production-batches/{id}/stages`

Request DTO: `RecordProductionStageRequest`

```json
{
  "stageName": "RECEIVING",
  "quantityG": 10000,
  "recordedAt": "2026-06-01T09:00:00Z",
  "notes": "Received into prep"
}
```

### Consumption, Deviation, Cost, Finalize

`POST /api/factory/production-batches/{id}/consume`

Request DTO:

```json
{
  "consumeLocationId": "factory-source-location-guid"
}
```

`GET /api/factory/production-batches/{id}/deviations`

`POST /api/factory/production-batches/{id}/acknowledge-deviations`

```json
{ "notes": "Actual chicken trim exceeded the approved specification." }
```

The explanation is required and retained on the production batch for accountability.
Deviation rows include the GM-set `tolerancePercent` that was exceeded.

`GET /api/factory/production-batches/{id}/cost`

`POST /api/factory/production-batches/{id}/finalize`

Request DTO:

```json
{
  "actualOutputQtyG": 9800
}
```

UI rules:
- Record required stages before finalize.
- Consume ingredients before finalize and send the source `consumeLocationId`; the batch `outputLocationId` is not the ingredient deduction location.
- Send `actualOutputQtyG` on finalize. Default the UI from the recorded actual/cooking output when present, otherwise from planned output, and let the user correct it before finalization.
- If `hasDeviation` is true, fetch deviations and require acknowledgement before finalization where the backend demands it.
- Use `effectiveCostPerG` and cost endpoint for final cost display.

## Goods Receipt Flow

Persona: Inventory/receiving user with `goods_receipts.record` permission.

Statuses:
- `Draft`
- `Received`
- `Cancelled`

### List Goods Receipts

`GET /api/factory/goods-receipts`

Auth policy: `goods_receipts.record`

Query:
- `status`
- `supplierId`
- `invoiceNumber`
- `from`
- `to`
- `limit`
- `offset`

Response: `GoodsReceiptDetailResponseDto[]`

Use for GRN history, filtering, and invoice search.

### Get Goods Receipt

`GET /api/factory/goods-receipts/{id}`

Response: `GoodsReceiptDetailResponseDto`

### Record Goods Receipt

`POST /api/factory/goods-receipts`

Request DTO: `GoodsReceiptRequestDto`

```json
{
  "invoiceNumber": "INV-1001",
  "supplierId": "supplier-guid",
  "locationId": "warehouse-location-guid",
  "invoiceDate": "2026-06-01T00:00:00Z",
  "notes": "Delivered by supplier",
  "attachmentId": "optional-attachment-guid",
  "lines": [
    {
      "skuId": "sku-guid",
      "quantityReceived": 2500,
      "unitCost": 0.05,
      "paymentType": "credit",
      "paymentTerms": "net-30",
      "dueDate": "2026-07-01",
      "taxTreatment": "taxable",
      "taxRate": 14
    }
  ]
}
```

Response: `GoodsReceiptResponseDto`

Frontend use:
- Upload invoice image/PDF first if needed, then pass `attachmentId`.
- Show created inventory batch ids from response lines.
- Payment type, payment terms, due date, tax treatment, and tax rate belong to each SKU line. Cash lines send `null` terms and due date.

### Void Goods Receipt

`POST /api/factory/goods-receipts/{id}/void`

Response: `GoodsReceiptDetailResponseDto`

Caveat:
- Void changes invoice status to `Cancelled`/voided and performs a full reversal of the receipt stock and WAC when every receipt batch is still unused.
- If any received stock has already been consumed, transferred, or otherwise used, the backend returns `409 Conflict`; show a blocking message and leave the receipt unvoided.

## Inventory Stock

Personas: Inventory Manager, GM depending permissions.

### Current Stock

`GET /api/factory/inventory/current-stock`

Auth policy: `inventory.view`

Query:
- `skuId`
- `locationId`

Response: `CurrentStockResponse[]`

Use for inventory dashboard, availability screens, stock lookup, and low-stock views.

### Post Stock Movements

`POST /api/factory/inventory/stock-movements`

Auth policy: `inventory.post`

Request DTO: `PostStockMovementsRequest`

```json
{
  "referenceDocumentType": "Manual",
  "referenceDocumentId": "document-guid",
  "requestId": null,
  "lines": [
    {
      "skuId": "sku-guid",
      "supplierId": null,
      "sourceDocumentId": null,
      "sourceDocumentType": null,
      "sourceLocationId": "location-guid",
      "destinationLocationId": "location-guid",
      "quantityG": 100,
      "unitPricePerG": 0.05,
      "expiryDate": "2026-12-31",
      "movementType": "TRANSFER",
      "classification": "INTERNAL_TRANSFER"
    }
  ]
}
```

Known movement types:
- `RECEIPT`
- `ISSUANCE`
- `TRANSFER`
- `ADJUSTMENT`
- `CONSUMPTION`
- `DELIVERY_VARIANCE`
- `DISCREPANCY`
- `PRODUCTION_INPUT`
- `PRODUCTION_OUTPUT`
- `RETURN`
- `KITCHEN_DISPATCH`
- `KITCHEN_TRANSFER`
- `BRANCH_DISPATCH`

Known classifications:
- `PRODUCTION`
- `DIRECT_DISTRIBUTION`
- `EMPLOYEE_CONSUMPTION`
- `INTERNAL_TRANSFER`
- `KITCHEN_DISPATCH`
- `KITCHEN_TRANSFER`
- `BRANCH_DISPATCH`

### Recompute Stock

`POST /api/factory/inventory/recompute`

Auth policy: `stock.recompute`

Response: `204 No Content`

Use as admin-only repair/maintenance action, not a normal user flow.

## Inventory Adjustments

Persona: Inventory Manager or users with adjustment permissions.

Statuses:
- `Submitted`
- `Approved`
- `Rejected`

Reason codes:
- `SPOILAGE`
- `COUNT_VARIANCE`
- `EXPIRY`
- `OTHER`
- `THEFT`

### List Inventory Adjustments

`GET /api/factory/inventory-adjustments`

Auth policy: `adjustments.submit`

Query:
- `status`
- `reasonCode`
- `sourceLocationId`
- `from`
- `to`
- `limit`
- `offset`

Response: `InventoryAdjustmentResponseDto[]`

### Submit Inventory Adjustment

`POST /api/factory/inventory-adjustments`

Auth policy: `adjustments.submit`

Request DTO: `InventoryAdjustmentRequestDto`

```json
{
  "reasonCode": "SPOILAGE",
  "sourceLocationId": "location-guid",
  "notes": "Damaged packaging",
  "lines": [
    {
      "skuId": "sku-guid",
      "quantityG": 100,
      "notes": "Discarded"
    }
  ]
}
```

### Approve Or Reject Inventory Adjustment

`POST /api/factory/inventory-adjustments/{id}/approve`

`POST /api/factory/inventory-adjustments/{id}/reject`

Auth policy: `adjustments.approve`

Reject request DTO: `RejectionRequestDto`

```json
{
  "reason": "Count again before posting"
}
```

UI rules:
- Approve/reject only from `Submitted`.
- `THEFT` has stricter domain authorization; expect `403` for users without required access.

## Employee Consumption

Persona: Inventory/admin user recording employee meal or staff consumption stock exits.

Statuses:
- `Submitted`
- `Approved`
- `Rejected`

### List Employee Consumptions

`GET /api/factory/employee-consumptions`

Auth policy: `employee_consumption.submit`

Query:
- `status`
- `sourceLocationId`
- `from`
- `to`
- `limit`
- `offset`

Response: `EmployeeConsumptionResponseDto[]`

### Submit Employee Consumption

`POST /api/factory/employee-consumptions`

Auth policy: `employee_consumption.submit`

Request DTO: `EmployeeConsumptionRequestDto`

```json
{
  "consumptionDate": "2026-06-01",
  "sourceLocationId": "location-guid",
  "notes": "Staff meal",
  "lines": [
    {
      "skuId": "sku-guid",
      "quantityG": 1000,
      "notes": "Lunch"
    }
  ]
}
```

### Approve Or Reject Employee Consumption

`POST /api/factory/employee-consumptions/{id}/approve`

`POST /api/factory/employee-consumptions/{id}/reject`

Auth policy: `employee_consumption.approve`

UI rules:
- Approval deducts stock and creates transfer voucher/financial outbound rows.
- Show `409` for already-approved or invalid transitions.

## Legacy Adjustment And Consumption Endpoints

These endpoints still exist and are protected by authentication plus GM approval actions. Prefer the newer `/inventory-adjustments` and `/employee-consumptions` screens for the current UX because they include list/search endpoints and clearer permission policies.

### Legacy Adjustments

`POST /api/factory/adjustments`

`POST /api/factory/adjustments/{id}/approve`

`POST /api/factory/adjustments/{id}/reject`

`POST /api/factory/adjustments/{id}/cancel`

### Legacy Consumption

`POST /api/factory/consumption`

`POST /api/factory/consumption/{id}/approve`

`POST /api/factory/consumption/{id}/reject`

`POST /api/factory/consumption/{id}/cancel`

## Recipes

Personas: Kitchen Manager, GM.

### Create Recipe

`POST /api/factory/recipes`

Auth: `GeneralManager,KitchenManager`

Request DTO: `CreateRecipeRequest`

```json
{
  "name": "Base Sauce",
  "category": "Sauce",
  "isPublic": true,
  "expectedCookingLossFactor": 0.05,
  "expectedFreezingLossFactor": 0.02,
  "bomLines": [
    {
      "ingredientItemId": "sku-guid",
      "quantityPerUnit": 100,
      "isPrimary": true
    }
  ]
}
```

Exactly one BOM line must be the loss carrier. Ingredient deviation standards are
configured on the SKU master by the General Manager and cannot be overridden by a recipe.

### Recipe Detail

`GET /api/factory/recipes/{id}`

Auth: `GeneralManager,KitchenManager`

### Add Version

`POST /api/factory/recipes/{id}/versions`

Auth: `GeneralManager,KitchenManager`

Request DTO: `AddRecipeVersionRequest`

### Archive Version

`POST /api/factory/recipes/{id}/archive?versionId={versionId}`

Auth: `GeneralManager,KitchenManager`

### Set Primary Recipe

`PUT /api/factory/recipes/{id}/primary`

Auth: `GeneralManager`

Frontend gap:
- There is no recipe list endpoint in the current controller. Frontend needs either a list endpoint added or must enter via known IDs from other flows.

## Master Data: SKUs

Auth policy for protected SKU endpoints: `skus.manage`

### Classifications

`GET /api/factory/skus/classifications`

Auth: anonymous.

Use to populate classification dropdowns before login or in setup forms.

### SKU CRUD

`GET /api/factory/skus?includeInactive=false&classification=Raw`

`GET /api/factory/skus/{id}`

`POST /api/factory/skus`

`PUT /api/factory/skus/{id}`

`DELETE /api/factory/skus/{id}`

Create DTO: `SkuCreateRequest`

Update DTO: `SkuUpdateRequest`

Response DTO: `SkuResponse`

`deviationTolerancePercent` is the ingredient-specific deviation standard. Only a
General Manager may set it; other SKU editors must omit it.

Frontend use:
- Use `GET /skus` for item selectors across goods receipts, requests, recipes, adjustments, consumption, and production.
- Treat delete as deactivate.

## Master Data: Suppliers

Auth policy: `suppliers.manage`

`GET /api/factory/suppliers?includeInactive=false`

`GET /api/factory/suppliers/{id}`

`POST /api/factory/suppliers`

`PUT /api/factory/suppliers/{id}`

`DELETE /api/factory/suppliers/{id}`

Create DTO: `SupplierCreateRequest`

Update DTO: `SupplierUpdateRequest`

Response DTO: `SupplierResponse`

Frontend use:
- Supplier selector for goods receipt and SKU supplier relation.
- Treat delete as deactivate.

## Users And Permissions

Auth policy: `users.manage`

### Permissions

`GET /api/factory/users/permissions`

Response: `PermissionResponse[]`

Use to render permission checklist.

### Users

`GET /api/factory/users`

`POST /api/factory/users`

`PUT /api/factory/users/{id}/role`

`PUT /api/factory/users/{id}/permissions`

`PUT /api/factory/users/{id}/status`

DTOs:
- `CreateUserRequest`
- `UpdateUserRoleRequest`
- `UpdateUserPermissionsRequest`
- `UpdateUserStatusRequest`
- `UserResponse`

Frontend use:
- User admin table.
- Role selector.
- Fine-grained permission override editor.
- Active/inactive switch.

## Admin Operations

Auth: `GeneralManager`

### Audit

`GET /api/factory/admin/audit`

Query:
- `actorId`
- `action`
- `area`
- `affectedEntity`
- `affectedId`
- `from`
- `to`
- `limit`

Response: `AuditSearchResponse`

Use for audit log screen and self-approval checks.

### Documents

`GET /api/factory/admin/documents`

Query:
- `entityType`
- `entityId`
- `linkType`
- `limit`

Response: `DocumentSearchResponse`

Exports:
- `GET /api/factory/admin/documents/export.csv`
- `GET /api/factory/admin/documents/export.xlsx`
- `GET /api/factory/admin/documents/export.pdf`

Use for document library and export actions.

### Employees

`GET /api/factory/admin/employees`

`POST /api/factory/admin/employees`

`PUT /api/factory/admin/employees/{id}`

`POST /api/factory/admin/employees/{id}/deactivate`

DTOs:
- `EmployeeRequest`
- `EmployeeResponse`

### Shifts

`GET /api/factory/admin/shifts`

`POST /api/factory/admin/shifts`

DTOs:
- `ShiftRequest`
- `ShiftResponse`

### Shift Assignments

`GET /api/factory/admin/shift-assignments?employeeId={id}`

`POST /api/factory/admin/shift-assignments`

DTOs:
- `ShiftAssignmentRequest`
- `ShiftAssignmentResponse`

### Fingerprint Devices

`GET /api/factory/admin/fingerprint-devices`

`POST /api/factory/admin/fingerprint-devices`

DTOs:
- `FingerprintDeviceRequest`
- `FingerprintDeviceResponse`

### Attendance

`POST /api/factory/admin/attendance/punch-logs`

`POST /api/factory/admin/attendance/process`

`GET /api/factory/admin/attendance?workDate=2026-06-01&employeeId={id}`

`POST /api/factory/admin/attendance/{id}/correct`

DTOs:
- `PunchLogRequest`
- `ProcessAttendanceRequest`
- `AttendanceCorrectionRequest`
- `AttendanceRecordResponse`

Known attendance statuses:
- `PRESENT`
- `LATE`
- `ABSENT`
- `MISSING_PUNCH`
- `CORRECTED`

Known punch directions:
- `IN`
- `OUT`
- `UNKNOWN`

### Dead Letters

`GET /api/factory/admin/dead-letters`

Query:
- `destination`
- `from`
- `to`
- `limit`

`GET /api/factory/admin/dead-letters/{id}`

`POST /api/factory/admin/dead-letters/{id}/retry`

Use for integration failure monitoring and retry.

## Attachments

Auth policy: `attachments.manage`

### Upload

`POST /api/factory/attachments`

Request: multipart form-data with field `file`.

Response: `AttachmentMetadata`

Use before creating goods receipts or linking documents.

### Download

`GET /api/factory/attachments/{id}`

Response: file stream.

## Notifications

Auth policy: `notifications.view`

`GET /api/factory/notifications/unread-count`

Response:

```json
{
  "count": 3
}
```

`GET /api/factory/notifications/recent?limit=50`

`POST /api/factory/notifications/{id}/read`

`POST /api/factory/notifications/mark-all-read`

Frontend use:
- Header badge.
- Notification drawer.
- Mark read and mark all read actions.

## Health And Local Integration Stubs

### Health

`GET /healthz`

Auth: none.

Use for deployment checks.

### Local Stubs

These are development/testing endpoints only and return `404` unless local stubs are enabled in Development or Testing.

`POST /stubs/financial/receive`

`POST /stubs/attendance/receive`

`POST /stubs/pos/receive`

`DELETE /stubs/reset`

Request DTO: `StubPayload`

```json
{
  "messageId": "message-guid",
  "recordType": "transfer-voucher",
  "recordId": "record-guid",
  "payloadJson": "{}",
  "attemptCount": 1
}
```

## Screen-To-Endpoint Checklist

### Login Screen

- `POST /api/factory/auth/login`

### GM Home

- `GET /api/factory/admin/dashboard`
- `GET /api/factory/admin/approval-queue`
- `GET /api/factory/notifications/unread-count`
- `GET /api/factory/notifications/recent`

### Kitchen Request Queue

- `GET /api/factory/kitchen/requests`
- `POST /api/factory/kitchen/requests`
- `GET /api/factory/kitchen/requests/{id}/availability`
- `GET /api/factory/kitchen/requests/{id}/pick-list`
- approval, reject, dispatch, receipt, close discrepancy endpoints

### Branch Request Queue

- `GET /api/factory/branch-requests`
- `POST /api/factory/branch-requests`
- `GET /api/factory/branch-requests/{id}`
- `GET /api/factory/branch-requests/{id}/availability`
- `GET /api/factory/branch-requests/{id}/pick-list`
- approval, reject, dispatch, receipt, close discrepancy endpoints
- `GET /api/factory/branch-requests/{id}/cost-report`

### Production Workspace

- `GET /api/factory/production-batches`
- `POST /api/factory/production-batches`
- `GET /api/factory/production-batches/{id}`
- stages, consume, deviations, acknowledge, cost, finalize endpoints
- recipe endpoints for setup/versioning

### Receiving / Goods Receipt

- `GET /api/factory/suppliers`
- `GET /api/factory/skus`
- `POST /api/factory/attachments`
- `POST /api/factory/goods-receipts`
- `GET /api/factory/goods-receipts`
- `GET /api/factory/goods-receipts/{id}`
- `POST /api/factory/goods-receipts/{id}/void`

### Inventory Control

- `GET /api/factory/inventory/current-stock`
- `POST /api/factory/inventory/stock-movements`
- `POST /api/factory/inventory/recompute`

### Inventory Adjustments

- `GET /api/factory/inventory-adjustments`
- `POST /api/factory/inventory-adjustments`
- `POST /api/factory/inventory-adjustments/{id}/approve`
- `POST /api/factory/inventory-adjustments/{id}/reject`

### Employee Consumption

- `GET /api/factory/employee-consumptions`
- `POST /api/factory/employee-consumptions`
- `POST /api/factory/employee-consumptions/{id}/approve`
- `POST /api/factory/employee-consumptions/{id}/reject`

### Master Data

- SKU classifications, SKU CRUD
- Supplier CRUD
- User and permission management

### Admin Back Office

- audit search
- document search/export
- employee, shift, shift assignment, device, attendance endpoints
- dead letter list/detail/retry

## Known Frontend Discussion Points

- Branch/POS user role is missing. Current branch request endpoints are GM-only for submit/confirm.
- Recipe list endpoint is missing. Add it before building a full recipe browser.
- Legacy `/adjustments` and `/consumption` endpoints should not be the primary UX unless the team decides to keep them.
- Location management endpoints are not present in the controller inventory. Existing flows use known/seeded location IDs.
- SLA screens should not be designed unless client scope changes.

## Stock Location Semantics (changed 2026-06-10)

Frontend impact points:

1. Goods receipts credit received batches into the receipt `locationId`; voiding a receipt fully reverses those batches and WAC only while the received stock is still unused.
2. Production batch `outputLocationId` is the destination for finished output, not the source for ingredient consumption.
3. Production consume must send `consumeLocationId`; FEFO ingredient deduction and input stock movements are scoped to that selected source location.
4. Production finalize must send `actualOutputQtyG`; use the recorded actual/cooking output as the default when available, and fall back to planned output only as an editable starting value.
5. Treat `409 Conflict` from goods receipt void as “stock already used”; keep the receipt detail open and show the blocking error instead of navigating away.

## Backend Verification Status

The current integration and endpoint changes were verified with:

```bash
dotnet test Mahraja.Tests/Mahraja.Tests.csproj --no-restore
```

Result at the time of this handoff: `241 passed, 0 failed`.
