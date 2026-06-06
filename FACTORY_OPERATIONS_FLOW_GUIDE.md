# Factory OS Operations Flow Guide

This guide is for normal day-to-day users testing or using the Factory OS. It avoids developer language as much as possible and explains what each screen is for, what buttons to press, what should happen, and what different scenarios mean.

HR screens exist, but HR is not the focus of this guide. The core operational flows are:

1. Master data: suppliers and SKUs.
2. Receiving stock from suppliers.
3. Viewing stock.
4. Requesting, approving, dispatching, and receiving kitchen stock.
5. Requesting, approving, dispatching, and receiving branch stock.
6. Recording inventory adjustments.
7. Recording employee consumption.
8. Recipes and production batches.
9. General Manager approvals, audit, documents, and exceptions.

## Who Uses the System

The Factory OS is not one screen for one person. Different people use different parts of the same operational chain.

This section explains each persona in normal language: what their job is, what they should use, what they should not touch, and what they should report if something looks wrong.

### General Manager

The General Manager is the main approval and control person.

Their job is not to do every stock transaction manually. Their job is to control risk, approve sensitive actions, and see the whole operation.

Main responsibilities:

1. Review approval queue.
2. Approve or reject inventory adjustments.
3. Approve or reject employee consumption records.
4. Approve branch requests.
5. Review discrepancies.
6. Monitor audit, dead letters, finance export status, and high-risk operational issues.
7. Manage users if acting as system admin.

Main screens:

```text
/dashboard/general-manager
/dashboard/general-manager/approvals
/dashboard/inventory/branch-requests
/dashboard/admin/audit
/dashboard/admin/dead-letters
/dashboard/admin/users
/dashboard/inventory/documents-finance-status
```

What the General Manager should test:

- Can see the GM dashboard.
- Can see approval queue.
- Can approve and reject adjustment/consumption records.
- Can create/approve/reject branch requests.
- Can open audit.
- Can open dead-letter queue.
- Can retry a dead-letter only when it is safe.
- Can view finance export status.

What the General Manager should not do inside Factory OS:

- Mark supplier invoices as paid.
- Reconcile payments.
- Edit accounting records.
- Override Finance app accounting errors.

Those belong to the standalone Finance app.

### Inventory Manager

The Inventory Manager owns the truth of stock inside the factory.

Their job is to receive stock, dispatch approved stock, record controlled stock exits, and monitor inventory problems.

Main responsibilities:

1. Create and maintain suppliers when allowed.
2. Create and maintain SKUs when allowed.
3. Record goods receipts from suppliers.
4. Review saved receipts.
5. Watch current stock.
6. Dispatch approved kitchen requests.
7. Dispatch approved branch requests.
8. Record inventory adjustments.
9. Record employee consumption.
10. Monitor alerts, expiry, low stock, WAC spikes, and finance export send failures.

Main screens:

```text
/dashboard/inventory
/dashboard/inventory/new-goods-receipt
/dashboard/inventory/goods-receipts
/dashboard/inventory/kitchen-dispatch-queue
/dashboard/inventory/branch-direct-distribution-queue
/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation
/dashboard/inventory/inventory-adjustment
/dashboard/inventory/employee-consumption-record
/dashboard/inventory/documents-finance-status
/dashboard/suppliers
/dashboard/skus
```

What the Inventory Manager should test:

- Can receive stock from a supplier.
- Can see the new stock in inventory.
- Can dispatch kitchen approved requests.
- Can dispatch branch approved requests.
- Can confirm branch delivery if this responsibility is assigned operationally.
- Can submit adjustments.
- Can submit employee consumption.
- Can see finance export status.

What the Inventory Manager should not do:

- Approve their own governed stock reductions if GM approval is required.
- Create fake SKUs for every delivery.
- Dispatch unapproved requests.
- Change finance/accounting outcomes.

### Kitchen Manager

The Kitchen Manager owns kitchen demand and kitchen-side receipt confirmation.

They request ingredients. They do not directly reduce warehouse stock.

Main responsibilities:

1. Create kitchen ingredient requests.
2. Track whether requests are submitted, approved, rejected, or dispatched.
3. Confirm what the kitchen actually received.
4. Report shortages and delivery mismatches.
5. Follow recipe/production workflows if assigned.

Main screens:

```text
/dashboard/kitchen
/dashboard/kitchen/new-request
/dashboard/kitchen/requests
/dashboard/kitchen/deliveries
/dashboard/production/recipes
/dashboard/production/batches
```

What the Kitchen Manager should test:

- Can create a kitchen request.
- Can see the request in kitchen request list.
- Can confirm received quantities after inventory dispatches.
- Can enter exact received quantity.
- Can enter lower received quantity to trigger discrepancy behavior.
- Can use recipe and production batch pages if the kitchen team owns production.

What the Kitchen Manager should not do:

- Dispatch from main inventory.
- Approve their own governed requests if approval is required.
- Directly edit stock.
- Create supplier receipts.

### Factory Administrator

The Factory Administrator supports the system itself.

This person is not necessarily the operational decision maker. They help configure users and troubleshoot system/integration issues.

Main responsibilities:

1. Manage users.
2. Assign roles and permissions.
3. Review audit events.
4. Review dead-letter queue.
5. Help troubleshoot integration problems.

Main screens:

```text
/dashboard/admin/users
/dashboard/admin/audit
/dashboard/admin/dead-letters
```

What the Factory Administrator should test:

- Can create users.
- Can activate/deactivate users.
- Can change user role.
- Can assign permission codes.
- Can inspect audit.
- Can inspect failed integration messages.

What the Factory Administrator should not do:

- Pretend to be Finance inside Factory OS.
- Mark invoices paid.
- Change accounting records.

### Purchasing / Procurement

Purchasing coordinates suppliers and procurement documents before goods arrive.

In the current frontend, purchasing is not a fully separate role yet. Some supplier/SKU screens may be handled by Inventory Manager or General Manager depending on permissions.

Main responsibilities:

1. Keep supplier information accurate.
2. Help follow up with suppliers.
3. Support goods receipt documentation.

Likely screens:

```text
/dashboard/suppliers
/dashboard/skus
/dashboard/inventory/goods-receipts
```

What Purchasing should not do:

- Post stock movements.
- Approve governed stock changes.
- Dispatch inventory.
- Change finance outcomes.

### Warehouse Staff

Warehouse staff help physically receive and pick stock, but the system confirmation is controlled by Inventory Manager.

Main responsibilities:

1. Help check delivered quantities.
2. Help identify batch labels and expiry dates.
3. Pick stock according to the FEFO plan.
4. Report physical mismatch to Inventory Manager.

Likely screens if access is granted later:

```text
/dashboard/inventory/kitchen-dispatch-queue
/dashboard/inventory/branch-direct-distribution-queue
/dashboard/inventory/new-goods-receipt
```

What Warehouse Staff should not do:

- Approve stock changes.
- Override FEFO.
- Dispatch unapproved requests.
- Close discrepancies without manager review.

### Finance App User

Finance is not handled inside Factory OS.

The Finance user works in the standalone Finance app after Factory OS sends operational documents.

Factory OS can show:

- Purchase invoice document was created.
- Transfer voucher was created.
- Finance export status.
- Export retry state.

Factory OS should not do:

- Payment reconciliation.
- Mark invoice paid.
- Accounting journal edits.
- Finance-side posting override.

## Who Can See What

There are two layers of access control:

1. Backend authorization: this is the final authority. If backend says 401 or 403, the user cannot perform the action.
2. Frontend visibility: the menu and pages hide or guard screens using permission checks so users do not see actions that do not belong to them.

Important: GeneralManager receives the full backend permission catalog. Permission names and endpoint policy requirements are fixed by backend code; GeneralManager configures which roles and users receive those permissions.

### Frontend Navigation Access Today

The frontend uses the backend permission catalog where the backend has normalized policies. The source of truth is:

```text
GET /api/factory/auth/me
```

The response contains the effective permission list for the signed-in user:

```ts
type CurrentUserResponse = {
  id: string;
  username: string;
  roleId: string;
  role: string;
  permissions: string[];
};
```

The frontend does not expand permissions from role names anymore. It stores backend permission strings directly. For backend areas that are still role-based, the frontend uses role guards until backend adds real policy names.

| Area | Main route | Frontend check today | Expected owner |
| --- | --- | --- | --- |
| Dashboard shell | `/dashboard` | Authenticated session only | All authenticated Factory users |
| Inventory workspace | `/dashboard/inventory` | `inventory.view` | Inventory Manager, General Manager |
| Kitchen workspace | `/dashboard/kitchen` | Role: GeneralManager or KitchenManager | Kitchen Manager, General Manager |
| General Manager workspace | `/dashboard/general-manager` | Role: GeneralManager | General Manager |
| Suppliers | `/dashboard/suppliers` | `suppliers.manage` | Inventory/Purchasing/GM depending setup |
| SKUs | `/dashboard/skus` | `skus.manage` | Inventory/Purchasing/GM depending setup |
| Goods receipt | `/dashboard/inventory/new-goods-receipt` | `goods_receipts.record` | Inventory Manager |
| Kitchen dispatch queue | `/dashboard/inventory/kitchen-dispatch-queue` | `inventory.post` | Inventory Manager |
| Branch distribution queue | `/dashboard/inventory/branch-direct-distribution-queue` | Role: GeneralManager | General Manager until branch permissions are normalized |
| Branch requests | `/dashboard/inventory/branch-requests` | Role: GeneralManager | General Manager |
| Inventory adjustment page | `/dashboard/inventory/inventory-adjustment` | `adjustments.read` | Authorized adjustment users |
| Inventory adjustment submit button | Same page | `adjustments.submit` | Inventory Manager or configured submitter |
| New kitchen request | `/dashboard/kitchen/new-request` | Role: GeneralManager or KitchenManager | Kitchen Manager |
| GM approval queue | `/dashboard/general-manager/approvals` | `adjustments.approve` or `employee_consumption.approve` | General Manager or configured approver |
| Finance export status | `/dashboard/inventory/documents-finance-status` | Role: GeneralManager, InventoryManager, or FactoryAdmin | Inventory Manager, GM, Admin |
| Finance export retry action | Same page | Role: GeneralManager or FactoryAdmin | GM/Admin |
| Notifications | `/dashboard/notifications` | `notifications.view` | All relevant users |
| Recipes | `/dashboard/production/recipes` | Role: GeneralManager or KitchenManager | GM, Kitchen Manager |
| Production batches | `/dashboard/production/batches` | Role: GeneralManager or KitchenManager | GM, Kitchen Manager |
| Users management page | `/dashboard/admin/users` | `users.read` | GM/Admin |
| Create/status/direct user permission edits | Same page | `users.manage` | GM/Admin |
| Role changes and role permission matrix | Same page | `roles.manage` | GM/Admin |
| Admin audit | `/dashboard/admin/audit` | Role: GeneralManager or FactoryAdmin | GM/Admin |
| Dead-letter queue | `/dashboard/admin/dead-letters` | Role: GeneralManager or FactoryAdmin | GM/Admin |
| HR administration | `/dashboard/admin/hr` | Role: GeneralManager or FactoryAdmin | GM/Admin, not core for now |

### Backend Roles and Policies Mentioned in the Contracts

| Capability | Backend access from contract | Notes |
| --- | --- | --- |
| Goods receipts | `GoodsReceipts.Record` policy | Used by inventory receiving flow |
| Kitchen create request | Any authenticated user | Frontend treats it as kitchen write |
| Kitchen approve full/partial/reject | GeneralManager or KitchenManager | Approval buttons should not be shown to normal kitchen users if self-approval is not allowed operationally |
| Kitchen dispatch | Business endpoint under kitchen requests | Inventory dispatch workflow uses it |
| Kitchen confirm receipt | Any authenticated user in backend contract | Frontend treats it as kitchen confirmation |
| Kitchen close discrepancy | GeneralManager or KitchenManager | Manager-level action |
| Branch requests | GeneralManager | Current backend branch flow is GM-only |
| Branch dispatch | GeneralManager in backend contract | Operationally Inventory Manager dispatches, but backend contract says GM for branch endpoints |
| Branch confirm receipt | GeneralManager | No branch role yet |
| Inventory adjustments submit | `adjustments.submit` | Inventory Manager submits |
| Inventory adjustments approve/reject | `adjustments.approve` | GM approval |
| Employee consumption submit | `employee_consumption.submit` | Inventory/authorized submitter |
| Employee consumption approve/reject | `employee_consumption.approve` | GM approval |
| Users list/page | `users.read` | User administration page access |
| Users create/status/direct permissions | `users.manage` | Create users, activate/deactivate users, edit direct user permissions |
| Role permission management | `roles.manage` | Change role assignments and role permission matrix |
| Admin dashboard/audit | GeneralManager | GM/Admin only |
| HR | GeneralManager | Not core for now |
| Dead letters | GeneralManager | GM/Admin only |
| Recipes | GeneralManager or KitchenManager | Production preparation |
| Production batches | GeneralManager or KitchenManager | Production operation |
| Attachments | `attachments.manage` | Used by document upload/download |

### Honest Implementation Note

The frontend does have route/menu guards, but it is not a replacement for backend authorization.

Current state:

- Navigation items use backend permission strings.
- Unnormalized backend areas still use role guards.
- Many pages also use `ProtectedRoute`.
- Backend still enforces the real role/policy rules.
- The frontend no longer maps backend permissions into legacy `factory.*` names.
- The frontend no longer derives permission lists from role names.
- Page access and action access are separated where the backend contract is normalized.
- Approval buttons are hidden unless the user has the workflow-specific approve permission.

What still needs tightening later:

1. Finish the backend permission pass for branch, kitchen, recipe, production, admin, and legacy adjustment/consumption controllers.
2. Align those remaining backend endpoints with the frontend domain permission names documented above, or update the frontend names to match the final backend catalog.
3. Add branch scoping when backend supports user branch assignment, branchId claims, and “own branch only” enforcement.
4. Add a proper Branch/POS role when backend supports it.
5. Add a Warehouse Staff role if physical picking should become a separate user workflow.

### Configurable Permissions

GeneralManager can configure which permissions a role or individual user receives.

The frontend uses these endpoints:

```text
GET /api/factory/users/permissions
GET /api/factory/users/roles
PUT /api/factory/users/roles/{id}/permissions
PUT /api/factory/users/{id}/permissions
PUT /api/factory/users/{id}/role
PUT /api/factory/users/{id}/status
```

Effective permissions:

```text
GeneralManager = full backend permission catalog
Other users = role permissions + direct user permissions
```

Important boundaries:

- GeneralManager can grant or remove existing permissions from roles/users.
- GeneralManager cannot create new permission names.
- GeneralManager cannot change what a permission means.
- Backend endpoint-to-permission rules remain hardcoded and are not configurable from the frontend.
- Branch scoping is not implemented yet: no user branch assignment, no branchId claim, and no “own branch only” enforcement.

## 0. Before You Start

### Login

Open the Factory app:

```text
http://localhost:3000/login
```

Use the seeded admin user:

```text
Username: admin
Password: Admin@123
```

If login fails, the error should appear under the username/password area. The app should not jump to the dashboard before the backend returns a successful login.

### Important Rule About Quantities

The system stores quantities in grams.

Use this conversion:

```text
1 kg = 1,000 g
40 kg = 40,000 g
5 kg = 5,000 g
```

If a supplier gives 40 kg of chicken today, enter:

```text
40000
```

If the supplier gives 30 kg tomorrow, enter:

```text
30000
```

### Important Business Meaning

SKU means the product master. Create it once.

Inventory batch means one delivery/receipt of that SKU. It is created every time stock enters.

Stock movement means the ledger record showing stock entered, left, or was adjusted.

Example:

```text
SKU: Chicken
Today receipt: Chicken, 40,000 g, cost 0.12, expiry 2026-06-08
Tomorrow receipt: Chicken, 30,000 g, cost 0.13, expiry 2026-06-09
```

Both receipts use the same Chicken SKU, but they create separate inventory batches.

## 1. Master Data Setup

Before testing operational flows, make sure the basic records exist.

### 1.1 Suppliers

Go to:

```text
/dashboard/suppliers
```

Use this page to create and manage supplier records.

What to test:

1. Create a new supplier.
2. Edit the supplier.
3. Deactivate the supplier.
4. Reactivate the supplier.
5. Delete the supplier.

Expected behavior:

- Deactivate/reactivate should update the supplier status without removing the record.
- Delete is a soft delete. The backend sets `isActive=false`.
- The list should update without needing a browser refresh.

Suggested test supplier:

```text
Code: SUP-CHICKEN-01
Name: Chicken Demo Supplier
Contact: Demo Contact
Phone: 01000000000
Email: chicken-demo@example.com
Address: Demo supplier address
```

### 1.2 SKUs

Go to:

```text
/dashboard/skus
```

Use this page to create the product master. Do not create a new SKU every time a supplier delivers the same product.

What to test:

1. Create a SKU.
2. Link it to a supplier if needed.
3. Edit the SKU.
4. Deactivate/reactivate the SKU.
5. Delete the SKU.

Suggested test SKU:

```text
Code: DEMO-CHICKEN
English name: Chicken
Arabic name: فراخ
Classification: Raw Material
Unit: g
Supplier: Chicken Demo Supplier
```

Expected behavior:

- SKU is the product master.
- Stock is not created by creating a SKU.
- Stock appears only after receiving goods or another stock-in workflow.

## 2. Goods Receipt Flow: Supplier Delivers Stock

This is the main way stock enters the factory.

### 2.1 Record a New Goods Receipt

Go to:

```text
/dashboard/inventory/new-goods-receipt
```

Use this when a supplier delivers goods and gives an invoice.

Steps:

1. Select the supplier.
2. Enter invoice number.
3. Select invoice date.
4. Choose invoice/payment type.
5. Add one or more SKU lines.
6. For each line, enter:
   - SKU.
   - Quantity in grams.
   - Unit cost per gram.
   - Expiry date if the item expires.
7. Save the receipt.

Example first chicken delivery:

```text
Invoice number: INV-CHICKEN-001
Supplier: Chicken Demo Supplier
Invoice date: 2026-06-02
SKU: DEMO-CHICKEN
Quantity: 40000
Unit cost: 0.12
Expiry date: 2026-06-08
```

Expected backend behavior:

- Creates a purchase invoice.
- Creates one inventory batch per receipt line.
- Increases SKU current stock.
- Recalculates weighted average cost.
- Creates receipt stock movement.
- Shows the generated batch ID in the result.

### 2.2 Record a Second Delivery of the Same SKU

Do not create a second Chicken SKU.

Go again to:

```text
/dashboard/inventory/new-goods-receipt
```

Example:

```text
Invoice number: INV-CHICKEN-002
Supplier: Chicken Demo Supplier
Invoice date: 2026-06-03
SKU: DEMO-CHICKEN
Quantity: 30000
Unit cost: 0.13
Expiry date: 2026-06-09
```

Expected behavior:

- Same SKU.
- New inventory batch.
- Stock increases again.
- WAC changes based on old stock and new cost.

### 2.3 Saved Receipts

Go to:

```text
/dashboard/inventory/goods-receipts
```

This page lists saved receipts.

Open a saved receipt to view:

- Supplier.
- Invoice number.
- Receipt status.
- SKU lines.
- Batch IDs.
- Expiry dates.
- Total value.

Expected behavior:

- Opening a saved receipt should not loop.
- Going back and forward should not require refreshing the browser.

### 2.4 Void Receipt

Open a saved receipt detail page.

Click:

```text
Void Receipt
```

Expected behavior:

- A confirmation dialog appears.
- After confirming, the receipt status updates to voided.
- Stock is reduced and WAC is unwound for every batch in the receipt.
- The void is blocked if any batch from the receipt has already been partially consumed or transferred. In that case, use an inventory adjustment instead.

Pass criteria for Test I:

1. Open saved receipt.
2. Click Void Receipt.
3. Confirm.
4. Go to inventory.
5. Verify stock decreased by the voided quantities.
6. Verify WAC updated correctly.

## 3. Current Stock

Go to:

```text
/dashboard/inventory
```

Use this page to see current stock by SKU/location.

What to verify after goods receipts:

1. Your SKU appears in stock.
2. Quantity increased by the received amount.
3. Stock value and WAC are updated.

Example:

If Chicken was received as:

```text
40000 g + 30000 g
```

Then total stock should reflect:

```text
70000 g
```

unless some stock was already dispatched, consumed, adjusted, or used in production.

## 4. Kitchen Request Flow

Kitchen flow is:

```text
Kitchen submits request
Manager approves request
Inventory dispatches stock using FEFO
Kitchen confirms received quantity
If mismatch is too high, discrepancy review opens
Manager closes discrepancy
```

FEFO means earliest expiry first. If two batches exist, the system should pick the batch expiring sooner before later batches.

### 4.1 Create Kitchen Request

Go to:

```text
/dashboard/kitchen/new-request
```

Steps:

1. Choose SKU.
2. Enter quantity in grams.
3. Enter needed-by date/time.
4. Submit request.

Expected behavior:

- A success message shows the created request ID.
- Request should appear in kitchen request list.

Go to:

```text
/dashboard/kitchen/requests
```

Expected status after create:

```text
SUBMITTED
```

### 4.2 Kitchen Approval

Current frontend has the kitchen queue and backend API support for:

- Approve full.
- Approve partial.
- Reject.
- Availability check.

If the approval buttons are visible in your current build, test these scenarios:

Scenario A: Approve full

1. Open a submitted request.
2. Check availability.
3. Approve full.

Expected status:

```text
APPROVED_FULL
```

Scenario B: Approve partial

1. Open a submitted request.
2. Enter approved quantity lower than requested quantity.
3. Approve partial.

Expected status:

```text
APPROVED_PARTIAL
```

Scenario C: Reject

1. Open a submitted request.
2. Enter rejection reason.
3. Reject.

Expected status:

```text
REJECTED
```

### 4.3 Kitchen Dispatch Queue

Go to:

```text
/dashboard/inventory/kitchen-dispatch-queue
```

This page shows approved kitchen requests ready for inventory dispatch.

You should see only requests with statuses:

```text
APPROVED_FULL
APPROVED_PARTIAL
```

If the page is empty, it usually means no approved kitchen request exists yet.

Seeded test requests may include:

```text
bbbbbbbb-0000-0000-0000-000000000901
bbbbbbbb-0000-0000-0000-000000000902
```

### 4.4 Preview FEFO Pick List

From the kitchen dispatch queue, open record dispatch.

Example URL:

```text
/dashboard/inventory/kitchen-dispatch-queue/record-dispatch?requestId=bbbbbbbb-0000-0000-0000-000000000901
```

Expected behavior:

- The page shows request lines.
- The page shows batches selected by FEFO.
- Earliest expiry should be picked first.
- If one batch is not enough, the system should split the pick across batches.

Example:

```text
Approved quantity: 5000 g
Batch A available: 3000 g, expiry 2026-06-20
Batch B available: 4000 g, expiry 2026-07-05
Expected pick:
Batch A: 3000 g
Batch B: 2000 g
```

### 4.5 Dispatch Kitchen Request

On the record dispatch page, dispatch the request.

Expected backend behavior:

- Deducts stock from batches using FEFO.
- Creates stock movements.
- Creates transfer voucher.
- Updates kitchen request status to:

```text
DISPATCHED
```

After dispatch, go to result page and verify:

- Dispatch voucher ID exists.
- Request status is dispatched.
- Batch pick list was shown before dispatch.

### 4.6 Kitchen Receipt Confirmation

Go to:

```text
/dashboard/kitchen/deliveries
```

This page shows dispatched kitchen requests waiting for kitchen receipt confirmation.

Steps:

1. Find the dispatched request.
2. Review each line.
3. Enter received quantity.
4. Click confirm.

Scenario A: Exact match

```text
Approved/dispatched: 24000 g
Received: 24000 g
```

Expected status:

```text
CLOSED
```

Scenario B: Small mismatch within backend threshold

Kitchen backend auto-closes if variance is within threshold.

Example:

```text
Dispatched: 24000 g
Received: 23500 g
```

Expected behavior:

- Backend may close the request if variance is within allowed percentage.
- Delivery ledger records the variance.

Scenario C: Large mismatch

Example:

```text
Dispatched: 24000 g
Received: 18000 g
```

Expected status:

```text
DISCREPANCY_REVIEW
```

Important:

Kitchen receipt mismatch creates delivery ledger entries. It does not create stock movement variance records.

### 4.7 Kitchen Discrepancy Close

If a kitchen request is in discrepancy review, manager can close discrepancy.

Expected status after close:

```text
CLOSED
```

## 5. Branch Request and Direct Distribution Flow

Branch flow is:

```text
Branch request is created
GM approves full/partial or rejects
Inventory dispatches approved stock using FEFO
Branch confirms received quantity
Mismatch opens discrepancy review
GM closes discrepancy
```

Current backend treats branch request creation/confirmation as General Manager scope.

### 5.1 Create Branch Request

Go to:

```text
/dashboard/inventory/branch-requests
```

Steps:

1. Select branch location.
2. Enter external request number if available.
3. Select SKU.
4. Enter need-by date/time.
5. Enter quantity in grams.
6. Create request.

Expected status after create:

```text
SUBMITTED
```

### 5.2 Check Availability

On branch requests page, click:

```text
Availability
```

Expected behavior:

- The backend returns whether stock is available for each line.
- Use this before approval.

### 5.3 Approve Branch Request

Scenario A: Approve full

1. Click Full.
2. Request becomes dispatchable.

Expected status:

```text
APPROVED_FULL
```

Scenario B: Approve partial

1. Enter approved quantity per line.
2. Click Partial.

Expected status:

```text
APPROVED_PARTIAL
```

Scenario C: Reject

1. Click Reject.

Expected status:

```text
REJECTED
```

### 5.4 Branch Dispatch Queue

Go to:

```text
/dashboard/inventory/branch-direct-distribution-queue
```

This page should show branch requests approved for dispatch:

```text
APPROVED_FULL
APPROVED_PARTIAL
```

If it is empty:

- No approved branch request exists.
- Or backend seed data does not include approved branch requests.

### 5.5 Record Branch Dispatch

Open record dispatch from the branch queue.

Expected behavior:

- FEFO pick list is shown.
- Earlier expiry batches are selected first.
- Dispatch button posts to branch dispatch endpoint.

Expected status after dispatch:

```text
DISPATCHED
```

Expected backend behavior:

- Deducts batch stock.
- Creates stock movements.
- Creates transfer voucher.
- Enqueues finance integration document.

### 5.6 Branch Receipt Confirmation

Go to:

```text
/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation
```

Steps:

1. Find dispatched branch request.
2. Enter received quantity per line.
3. Confirm receipt.

Scenario A: Exact match

```text
Dispatched: 16000 g
Received: 16000 g
```

Expected status:

```text
CLOSED
```

Scenario B: Mismatch

```text
Dispatched: 16000 g
Received: 14000 g
```

Expected status:

```text
DISCREPANCY_REVIEW
```

Expected backend behavior for branch mismatch:

- Creates stock movement with type:

```text
DELIVERY_VARIANCE
```

- Classification:

```text
BRANCH_DISPATCH
```

- Reference:

```text
BRANCH_RECEIPT
```

### 5.7 Branch Cost Report

On branch request detail/preview areas, cost report shows dispatch/receipt cost data.

Use it to verify:

- Total cost.
- Line cost.
- Dispatched quantity.
- Received quantity.
- Unit cost at movement.

## 6. Inventory Adjustments

Use inventory adjustments when stock must be reduced because of spoilage, expiry, count variance, theft, or other controlled reasons.

Go to:

```text
/dashboard/inventory/inventory-adjustment
```

Steps:

1. Choose reason code.
2. Choose source location.
3. Add notes.
4. Add SKU lines.
5. Enter quantity in grams.
6. Submit adjustment.

Reason codes:

```text
SPOILAGE
COUNT_VARIANCE
EXPIRY
OTHER
THEFT
```

Important:

- Submit does not deduct stock.
- Stock is deducted only after approval.
- Approval uses FEFO internally.

### 6.1 Adjustment Approval

Go to:

```text
/dashboard/general-manager/approvals
```

Find inventory adjustment in approval queue.

Scenario A: Approve

Expected behavior:

- Status becomes Approved.
- Stock is deducted.
- Batch remaining quantity is deducted using FEFO.
- Stock movement is created.
- Transfer voucher is created.

Scenario B: Reject

Expected behavior:

- Status becomes Rejected.
- Stock is not deducted.

## 7. Employee Consumption

This is operational consumption, not HR attendance.

Use it when stock is consumed for staff meals or employee-related internal use.

Go to:

```text
/dashboard/inventory/employee-consumption-record
```

Steps:

1. Choose consumption date.
2. Choose source location.
3. Add notes.
4. Add SKU lines.
5. Enter quantity in grams.
6. Submit.

Important:

- Submit does not deduct stock.
- Stock is deducted only after approval.
- Approval uses FEFO.

Approval/rejection happens from:

```text
/dashboard/general-manager/approvals
```

Scenario A: Approve

Expected behavior:

- Status becomes Approved.
- Stock is deducted.
- Transfer voucher is created.

Scenario B: Reject

Expected behavior:

- Status becomes Rejected.
- Stock is not deducted.

## 8. Recipes

Recipes define how production consumes ingredients.

Go to:

```text
/dashboard/production/recipes
```

Steps:

1. Enter recipe name.
2. Enter category.
3. Choose public/private.
4. Enter cooking loss factor.
5. Enter yield adjustment factor.
6. Add BOM lines.
7. Each BOM line uses an ingredient SKU and quantity per unit.
8. Create recipe.

Expected behavior:

- Recipe appears in list.
- Detail can be opened.
- Recipe has version history.

Scenarios:

### 8.1 Create Recipe

Example:

```text
Name: Chicken Meal
Category: Meals
Public: Yes
Cooking loss factor: 1
Yield adjustment factor: 1
Ingredient: DEMO-CHICKEN
Quantity per unit: 100
```

Expected behavior:

- Recipe is created with first version.
- Current version ID exists.

### 8.2 Set Primary

Open a recipe and click:

```text
Set primary
```

Expected behavior:

- Recipe is marked primary.

### 8.3 Archive Current Version

Open a recipe and click:

```text
Archive current version
```

Expected behavior:

- Confirmation dialog appears.
- Current version becomes archived.

## 9. Production Batches

Production batches turn ingredients into produced output.

Go to:

```text
/dashboard/production/batches
```

Main production flow:

```text
Create batch
Record stages
Consume materials
Review deviations
Acknowledge deviations if needed
Finalize
```

### 9.1 Create Production Batch

Steps:

1. Select recipe version.
2. Select output SKU.
3. Select output location.
4. Enter planned output quantity in grams.
5. Create batch.

Expected status:

```text
IN_PROGRESS
```

### 9.2 Record Stages

Backend expects all three stages before finalization:

```text
RECEIVING
PREPARATION
COOKING
```

For each stage:

1. Choose stage.
2. Enter quantity.
3. Optionally enter input weight.
4. Add notes.
5. Add stage.

Expected behavior:

- Stage appears on batch detail.

### 9.3 Consume Materials

Click:

```text
Consume materials
```

Expected behavior:

- Backend consumes ingredient stock.
- FEFO selection is used.
- Stock movements are created.
- Batch ingredient consumed quantities update.

### 9.4 Deviations

If actual consumption differs from expected, backend may create deviations.

Use the cost/deviations section to review:

- Ingredient SKU.
- Expected quantity.
- Actual quantity.
- Variance percentage.

If deviations exist, click:

```text
Acknowledge deviations
```

Expected behavior:

- Deviation acknowledgement is recorded.

### 9.5 Finalize Batch

Click:

```text
Finalize
```

Expected successful status:

```text
FINALIZED
```

If finalization fails, likely reasons:

- Not all stages were recorded.
- Deviations exist but are not acknowledged.
- Materials were not consumed.
- Backend stock is insufficient.

## 10. General Manager Approval Queue

Go to:

```text
/dashboard/general-manager/approvals
```

This is the GM control center for submitted records that need approval.

Common approval types:

- Inventory Adjustment.
- Employee Consumption.
- Other operational approvals returned by backend approval queue.

What to test:

1. Submit inventory adjustment.
2. See it in approval queue.
3. Approve it.
4. Verify stock changed.
5. Submit another adjustment.
6. Reject it.
7. Verify stock did not change.

Expected behavior:

- Approval queue uses backend-provided approve/reject paths.
- Successful approval or rejection updates the row after reload.

## 11. Documents and Finance Status

Go to:

```text
/dashboard/inventory/documents-finance-status
```

Use this page to monitor operational documents sent to finance.

Important boundary:

Factory OS does not do accounting.

Factory OS can:

- Generate operational documents.
- Show send/export status.
- Export documents.

Factory OS should not:

- Mark invoices as paid.
- Edit accounting records.
- Reconcile finance ledgers.

Finance work belongs to the standalone Finance app.

## 12. Dead-Letter Queue

Go to:

```text
/dashboard/admin/dead-letters
```

Use this only for failed backend integration messages.

Steps:

1. Review destination.
2. Review record type and record ID.
3. Open detail to inspect payload JSON.
4. Retry if the failure is safe to retry.

Expected behavior after retry:

- Message is requeued.
- Dead-letter row may disappear or show retry metadata depending on backend behavior.

Do not retry blindly if:

- The same message keeps failing.
- Payload looks wrong.
- Backend/finance target is down.

## 13. Admin Dashboard and Audit

Go to:

```text
/dashboard/admin/audit
```

Use this page to check:

- Inventory value.
- Current stock.
- Pending approvals.
- Discrepancies.
- Audit events.

What to test:

1. Create a goods receipt.
2. Submit an adjustment.
3. Approve/reject something.
4. Return to audit.
5. Check whether audit rows appear.

## 14. Recommended End-to-End Test Script for Workers

Use this exact order when testing from a fresh seeded database.

### Test A: Supplier Receipt to Stock

1. Login as admin.
2. Create supplier.
3. Create SKU.
4. Record goods receipt for 40 kg.
5. Record second goods receipt for 30 kg.
6. Open saved receipts.
7. Open receipt detail.
8. Verify batch IDs and expiry dates.
9. Go to inventory.
10. Verify stock increased.

Pass criteria:

- No routing loop.
- No forced refresh needed.
- Receipt details load.
- Stock quantity is understandable.

### Test B: Kitchen Dispatch

1. Create kitchen request.
2. Approve it if approval UI is available.
3. Open kitchen dispatch queue.
4. Open record dispatch.
5. Verify FEFO batches.
6. Dispatch.
7. Open kitchen deliveries.
8. Confirm exact received quantity.

Pass criteria:

- Request reaches DISPATCHED.
- Kitchen receipt closes when quantities match.
- FEFO chooses earliest expiry first.

### Test C: Kitchen Discrepancy

1. Dispatch a kitchen request.
2. Confirm received quantity much lower than dispatched.
3. Check request status.

Pass criteria:

- Large mismatch becomes DISCREPANCY_REVIEW.
- Small mismatch may close depending on backend threshold.

### Test D: Branch Direct Distribution

1. Create branch request.
2. Check availability.
3. Approve full.
4. Open branch dispatch queue.
5. Dispatch.
6. Open branch receipt confirmation.
7. Enter exact received quantity.
8. Confirm.

Pass criteria:

- Request moves from SUBMITTED to APPROVED_FULL to DISPATCHED to CLOSED.
- Dispatch uses FEFO.

### Test E: Branch Discrepancy

1. Dispatch branch request.
2. Confirm received quantity lower than dispatched.

Pass criteria:

- Request becomes DISCREPANCY_REVIEW.
- Backend creates DELIVERY_VARIANCE stock movement.

### Test F: Inventory Adjustment Approval

1. Create adjustment with reason SPOILAGE.
2. Go to GM approvals.
3. Approve.
4. Check inventory stock.

Pass criteria:

- Stock is not deducted on submit.
- Stock is deducted on approval.

### Test G: Employee Consumption Approval

1. Create employee consumption record.
2. Go to GM approvals.
3. Approve.
4. Check stock.

Pass criteria:

- Stock is deducted only after approval.

### Test H: Recipe and Production

1. Create recipe.
2. Create production batch from recipe.
3. Record RECEIVING stage.
4. Record PREPARATION stage.
5. Record COOKING stage.
6. Consume materials.
7. Review deviations.
8. Acknowledge deviations if any.
9. Finalize.

Pass criteria:

- Batch finalizes only after required backend rules are satisfied.
- Cost/deviation section returns useful data.

### Test I: Void Receipt

1. Open saved receipt.
2. Click Void Receipt.
3. Confirm.

Pass criteria:

- Receipt status changes to voided.
- Tester understands stock is not reversed yet.

## 15. Common Problems and What They Usually Mean

### Page is empty

Usually means the correct backend data does not exist yet.

Examples:

- Kitchen dispatch queue needs approved kitchen requests.
- Branch dispatch queue needs approved branch requests.
- Receipt confirmation pages need dispatched requests.
- Approval queue needs submitted approval records.

### A dispatch page shows no batches

Possible reasons:

- No stock exists for that SKU/location.
- Stock exists but batches are exhausted.
- Expiry/batch data is not seeded.
- Request is not in approved status.

### Request cannot dispatch

Possible reasons:

- Status is not APPROVED_FULL or APPROVED_PARTIAL.
- Stock is insufficient.
- FEFO selector cannot find available batches.

### Receipt confirmation opens discrepancy

This is expected when received quantity does not match dispatched quantity beyond backend rules.

### Goods receipt void does not reduce stock

This is no longer true. The void endpoint fully reverses stock, deducts the batch to zero, and unwinds the WAC. The void is blocked if any stock from the receipt has already been consumed or transferred — in that case the user must create an inventory adjustment instead.

### Approval does not reduce stock

Check whether the record was only submitted. Stock deduction happens on approval, not submission.

## 16. What Workers Should Report Back

When a worker tests, ask them to report using this format:

```text
Tester name:
Date/time:
Flow tested:
Record IDs used:
What worked:
What failed:
Screenshot or URL:
Expected result:
Actual result:
Did it need browser refresh? yes/no
Did routing behave normally? yes/no
Was the wording understandable? yes/no
```

Most important IDs to capture:

- Supplier ID.
- SKU ID.
- Purchase invoice ID.
- Inventory batch ID.
- Kitchen request ID.
- Branch request ID.
- Dispatch voucher ID.
- Adjustment ID.
- Employee consumption ID.
- Production batch ID.

## 17. Core Status Cheat Sheet

### Request statuses

```text
SUBMITTED
APPROVED_FULL
APPROVED_PARTIAL
REJECTED
DISPATCHED
DISCREPANCY_REVIEW
CLOSED
```

### Adjustment / consumption statuses

```text
Submitted
Approved
Rejected
```

### Production batch statuses

```text
IN_PROGRESS
FINALIZED
```

### Goods receipt statuses

Common examples:

```text
Saved
Voided
```

Exact labels may depend on backend invoice status names.

## 18. Practical Testing Advice

Use small numbers first:

```text
1000 g
2000 g
5000 g
```

Then test larger realistic values:

```text
40000 g
70000 g
120000 g
```

Always test both:

- Happy path.
- Wrong quantity / mismatch path.

For every stock-out flow, check stock before and after:

1. Inventory before.
2. Submit request/record.
3. Approve or dispatch.
4. Inventory after.

This makes it clear whether the backend deducts stock at the correct step.
