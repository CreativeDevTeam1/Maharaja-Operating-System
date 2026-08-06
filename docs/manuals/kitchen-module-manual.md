# Factory OS — Kitchen & Kitchen Manager Manual

**Audience:** an AI model or engineer reviewing the Kitchen module with no prior exposure to this
system. Everything needed to understand kitchen behaviour is in this file; no other document is
required reading.

**Sources.** This manual is derived from source code, not from specification documents. Frontend:
`apps/factory/features/kitchen-manager/**`, `apps/factory/features/kitchen-dispatch/**`,
`apps/factory/app/dashboard/kitchen/**`, `apps/factory/config/{routes,navigation}.ts`,
`packages/api/src/factory/{dto,services}.ts`. Backend (separate repository,
`/home/darwish/RiderProjects/Mahraja`, .NET, port 5087):
`Mahraja.API/Controllers/FactoryOS/KitchenController.cs`,
`Mahraja.Application/FactoryOS.Application/Features/{Kitchen,ProductionBatches,Inventory}/**`,
`Mahraja.Domain/FactoryOS.Domain/Entities/**`.

Where the code and the older spec (`FACTORY_KITCHEN_GM_SCREEN_SPEC.md`) disagree, this manual
follows the code and says so.

---

## 1. What the Kitchen module is

A factory holds raw material in one central warehouse. Kitchens are separate physical locations
that cook that raw material into finished products. A kitchen cannot help itself to warehouse
stock: it **asks**, someone with authority **approves**, the warehouse **issues**, and the kitchen
**confirms what actually arrived**. Only at that last step does the stock become the kitchen's.

Once stock is in a kitchen, the kitchen can do three things with it:

1. **Trim it** (prep loss) — weight drops, money does not.
2. **Cook it** (production batch) — ingredients are consumed, a finished product is booked.
3. **Hold it** — it sits as kitchen stock, visible with its own cost.

Everything else in the module is reporting on those movements, or governance around them.

### The one-paragraph mental model

> A Kitchen Manager raises a **Kitchen Request** for grams of a SKU, needed by a date. The General
> Manager approves it in full or in part, or rejects it with a reason. An Inventory Manager then
> **dispatches** it: stock physically leaves the warehouse, picked oldest-expiry-first, and each
> gram carries the price of the exact batch it came from. The goods are now *in transit* — deducted
> from the warehouse, not yet in the kitchen. The Kitchen Manager **confirms receipt** by typing
> what actually arrived, per line. Those accepted grams become kitchen stock batches. If any line's
> received quantity differs from the approved quantity by more than **5%**, the whole request goes
> to **DISCREPANCY_REVIEW** instead of closing, and only the General Manager can close it with a
> written resolution note.

---

## 2. Vocabulary and hard invariants

| Term | Meaning |
| --- | --- |
| **Grams (`g`)** | The only quantity unit in the system. 1 kg = 1000 g. Every field ending `QtyG`/`Grams` is grams. There is no unit conversion anywhere. |
| **SKU** | A stock-keeping item (an ingredient or a finished product). Carries `CurrentStockG` and `CurrentWacPerG` globally, across all locations. |
| **Location** | A physical place with a `type`: `Factory`, `Kitchen`, `Branch`, `Virtual`. Seeded codes: `FACTORY-MAIN` (the warehouse), `KITCHEN-MAIN`, `KITCHEN-SPICES`. These three cannot be deactivated. |
| **Inventory Batch** | A physical lot of one SKU at one location, with `RemainingQtyG`, `UnitPricePerG`, `ExpiryDate`, `ReceivedAt`. Stock is *always* held as batches; the SKU number is the roll-up. |
| **WAC** | Weighted average cost per gram, held at SKU level. Batches hold their own exact rate; the SKU holds the blend. |
| **FEFO** | First-Expired-First-Out. The batch selection rule everywhere stock leaves a location. |
| **Stock Movement** | The immutable ledger row for every gram that moves. Typed (`KITCHEN_DISPATCH`, `PRODUCTION_INPUT`, `PREP_LOSS`, `KITCHEN_TRANSFER`, …) and priced. |
| **Transfer Voucher** | The document created by a dispatch. Has lines: (SKU, source batch, quantity, unit cost, movement id). |
| **Delivery Ledger** | One row per (request line × confirm-receipt call). Stores approved vs cumulative-received and computes the variance and the auto-close verdict. |
| **Receipt Allocation** | One row per (confirm-receipt call × voucher line drawn from). Prevents a second partial confirmation from re-consuming the same voucher line. |

**Invariants the code enforces (a violation is a bug):**

1. Stock can never go negative — `Sku.DeductStock` and `InventoryBatch.Deduct` both throw.
2. Stock never leaves a location without a `StockMovement` row.
3. A gram leaves at the price of the batch it physically came from, never at the SKU's WAC.
4. Approved quantity ≤ requested quantity, per line (`KitchenRequestLine.ApproveQuantity`).
5. Received quantity ≤ dispatched quantity, per line (`ConfirmReceiptCommandHandler` throws
   `"Received quantity for line '…' exceeds its dispatched quantity."`).
6. Segregation of duties, enforced in the domain entity:
   - approver ≠ requester,
   - dispatcher ≠ requester,
   - receipt confirmer ≠ dispatcher.
7. A Kitchen Manager can only ever act on **their own** kitchen (see §4).

---

## 3. Actors and permissions

### 3.1 Roles

| Role | Kitchen responsibilities |
| --- | --- |
| `kitchen_manager` / `KitchenManager` | Raises requests, confirms receipts, records prep loss, runs production, explains production deviations. Scoped to exactly one kitchen. |
| `general_manager` / `GeneralManager` | Approves/rejects requests, closes discrepancies, reviews production deviations, creates kitchen transfers. Unscoped — sees all kitchens. |
| `inventory_manager` / `InventoryManager` | Loads FEFO pick lists and dispatches approved requests. Cannot approve. |

### 3.2 Backend authorization (the authority)

From `KitchenController.cs`:

| Endpoint | Roles |
| --- | --- |
| `GET  /api/factory/kitchen/requests` | GeneralManager, KitchenManager, InventoryManager |
| `POST /api/factory/kitchen/requests` | GeneralManager, KitchenManager |
| `POST /api/factory/kitchen/requests/{id}/approve-full` | **GeneralManager only** |
| `POST /api/factory/kitchen/requests/{id}/approve-partial` | **GeneralManager only** |
| `POST /api/factory/kitchen/requests/{id}/reject` | **GeneralManager only** |
| `POST /api/factory/kitchen/requests/{id}/dispatch` | GeneralManager, InventoryManager |
| `POST /api/factory/kitchen/requests/{id}/confirm-receipt` | GeneralManager, KitchenManager |
| `POST /api/factory/kitchen/requests/{id}/close-discrepancy` | **GeneralManager only** |
| `POST /api/factory/kitchen/requests/{id}/discrepancy-report` | GeneralManager, KitchenManager |
| `GET  /api/factory/kitchen/requests/{id}/availability` | GeneralManager, KitchenManager |
| `GET  /api/factory/kitchen/requests/{id}/pick-list` | GeneralManager, InventoryManager |
| `GET  /api/factory/kitchen/requests/discrepancy-history` | **GeneralManager only** |
| `POST /api/factory/kitchen/transfers` | **GeneralManager only** |
| `POST /api/factory/kitchen/stock/{batchId}/prep-loss` | GeneralManager, KitchenManager |

### 3.3 Frontend route gates

`apps/factory/config/navigation.ts` and each page's `<ProtectedRoute check={{ roles: [...] }}>`:

| Route | Page | Frontend roles |
| --- | --- | --- |
| `/dashboard/kitchen` | Kitchen Manager Dashboard | general_manager, kitchen_manager |
| `/dashboard/kitchen/requests` | Kitchen Request Queue | general_manager, kitchen_manager |
| `/dashboard/kitchen/deliveries` | Delivery Confirmation + discrepancy reports | general_manager, kitchen_manager |
| `/dashboard/kitchen/consumption` | Consumption Monitoring | general_manager, kitchen_manager |
| `/dashboard/kitchen/alerts` | Kitchen Alerts | general_manager, kitchen_manager |
| `/dashboard/kitchen/stock` | Kitchen Stock | general_manager, kitchen_manager |
| `/dashboard/kitchen/prep` | Record Prep Loss | general_manager, kitchen_manager |
| `/dashboard/kitchen/discrepancy-report` | Kitchen Discrepancy Report | general_manager (nav) — *page itself has no `ProtectedRoute`* |
| `/dashboard/inventory/kitchen-dispatch-queue` | Kitchen Dispatch Queue | general_manager, inventory_manager |
| `/dashboard/inventory/kitchen-dispatch-queue/record-dispatch` | Record Dispatch | general_manager, inventory_manager |
| `/dashboard/inventory/kitchen-dispatch-queue/dispatch-result` | Dispatch Result | general_manager, inventory_manager |

> ⚠️ **Known mismatch.** The Kitchen Request Queue page renders **Approve** and **Reject** buttons
> for any user allowed on the page, including `kitchen_manager`. The backend allows those calls to
> `GeneralManager` only, so a Kitchen Manager pressing Approve gets a 403 surfaced as a red
> "Decision failed" banner. The button's own tooltip reads *"Governed self-approval — recorded in
> the audit trail"*, which describes a GM using the page, not a KM. See §14.

---

## 4. The scoping model — "a Kitchen Manager only sees their own kitchen"

A user record carries `KitchenLocationId` (nullable; non-null only for Kitchen Managers). It flows
into `CurrentUser` on the backend and `user.kitchenLocationId` on the frontend session.

**Backend confinement (silent filtering, not an error):**

| Query/command | Behaviour for `KitchenManager` |
| --- | --- |
| `GetCurrentStockQueryHandler` | Ignores the requested `locationId`. Returns only rows at the user's kitchen **plus** the `FACTORY-MAIN` row (the New Request dialog needs warehouse availability through this same endpoint). |
| `ListStockBatchesQueryHandler` | Forces `locationId` to the user's kitchen. |
| `ListProductionBatchesQueryHandler` | Forces `outputLocationId` to the user's kitchen. |
| `ListProductionExceptionsQueryHandler` | Same. |
| `ListRecipesQueryHandler` / `GetRecipeQueryHandler` | Restricted to recipes owned by that kitchen or globally owned (`OwningKitchenLocationId == null`). |
| `KitchenRequestScopeGuard.ResolveSubmitDestination` | **Overrides** the client-supplied destination with the user's own kitchen. Throws `UnauthorizedAccessException` if the KM has no assigned kitchen. |
| `KitchenRequestScopeGuard.EnsureRequestAccess` (confirm-receipt) | Throws if the request's destination is not the user's kitchen. |
| `KitchenScopeGuard.EnsureBatchAccess` (prep loss, production start/consume/finalize) | Throws if the batch/output location is not the user's kitchen. |

**Frontend mirror:** `KitchenStockPage` and `KitchenPrepPage` read
`user.role === "kitchen_manager" ? user.kitchenLocationId : null` and, when set, filter the kitchen
list to that one location and hide the "All locations" option.

> ⚠️ **Gap.** `KitchenRequestRepository.ListAsync` has **no** kitchen scoping. `GET /kitchen/requests`
> therefore returns every kitchen's requests to any Kitchen Manager. Stock is confined; the request
> queue is not.

---

## 5. The Kitchen Request lifecycle

### 5.1 Statuses (`KitchenRequest.Statuses`)

| Status | Set by | Meaning |
| --- | --- | --- |
| `DRAFT` | constructor | Transient only. The submit endpoint constructs, adds lines, and calls `Submit()` in one transaction, so `DRAFT` is never persisted through the API. |
| `SUBMITTED` | `Submit()` | Awaiting GM decision. |
| `APPROVED_FULL` | `ApproveFull(approverId)` | Every line approved at its requested quantity. |
| `APPROVED_PARTIAL` | `ApprovePartial(approverId, qtyByLineId, reason)` | Some lines cut; a reason is mandatory. |
| `REJECTED` | `Reject(reviewerId, reason)` | Terminal. Reason mandatory. |
| `DISPATCHED` | `MarkDispatched(voucherId, dispatcherId)` | Stock has left the warehouse, in transit. |
| `RECEIVED` | *(declared but never set by any handler)* | Dead status — see §14. |
| `CLOSED` | `ConfirmReceipt(...)` when complete, or `CloseAfterReview(...)` | Terminal, healthy. |
| `DISCREPANCY_REVIEW` | `ConfirmReceipt(...)` when any line breaches 5% | Awaiting GM closure. |

### 5.2 State machine

```
                   ┌──────────┐
                   │  DRAFT   │  (never persisted via API)
                   └────┬─────┘
                        │ Submit()            [KM or GM]
                   ┌────▼─────┐
        ┌──────────│SUBMITTED │───────────┐
        │          └────┬─────┘           │
 Reject │               │ ApproveFull     │ ApprovePartial (+reason)
 (+reason)              │                 │
   ┌────▼────┐   ┌──────▼───────┐  ┌──────▼─────────┐
   │REJECTED │   │APPROVED_FULL │  │APPROVED_PARTIAL│   [GM only]
   └─────────┘   └──────┬───────┘  └──────┬─────────┘
                        └────────┬────────┘
                                 │ dispatch()   [IM or GM, ≠ requester]
                          ┌──────▼─────┐
                          │ DISPATCHED │  stock in transit
                          └──────┬─────┘
                                 │ confirm-receipt()  [KM or GM, ≠ dispatcher]
                    ┌────────────┴────────────┐
        all lines within 5%          any line outside 5%
                    │                         │
              ┌─────▼────┐        ┌───────────▼────────┐
              │  CLOSED  │        │ DISCREPANCY_REVIEW │
              └──────────┘        └───────────┬────────┘
                                              │ close-discrepancy(+note) [GM only]
                                        ┌─────▼────┐
                                        │  CLOSED  │
                                        └──────────┘
```

Note `ConfirmReceipt` accepts being called again while in `DISPATCHED`, `RECEIVED`, **or**
`DISCREPANCY_REVIEW` — multiple partial confirmations against the same request are supported, and
the delivery ledger accumulates (§8.3).

---

## 6. Step 1 — Raising a request

**UI:** `CreateKitchenRequestDialog` (`features/kitchen-manager/ui/create-kitchen-request-dialog.tsx`),
opened from the "New request" button in the header of the Kitchen Request Queue page.
**Logic:** `useNewKitchenRequest` (`application/use-new-kitchen-request.ts`).
**API:** `POST /api/factory/kitchen/requests`.

### Form fields

| Field | Control | Rules |
| --- | --- | --- |
| Destination kitchen | Select, from `locationsApi.list({ type: "Kitchen", isActive: true })` | Optional. `"__default__"` sends `null`, which the backend resolves to `KITCHEN-MAIN`. **A Kitchen Manager's choice is overridden server-side by their own kitchen.** |
| Needed by | `datetime-local`, `dir="ltr"` | Required. Sent as ISO. |
| SKU | Select, from `skusApi.list({ includeInactive: false })` | Required. Defaults to the first SKU. |
| Quantity (g) | number, `min=1 step=1`, `dir="ltr"` | Required, `> 0`. Default `24000`. |

`canSubmit = Boolean(itemId && needByDate && Number(requestedQtyG) > 0)`.

### Live availability panel

On every SKU change the dialog calls `inventoryApi.currentStock({ skuId })` and picks the row with
`locationCode === "FACTORY-MAIN"`. It shows on-hand grams and earliest expiry, and when
`requestedQtyG > mainStock.quantityG` it prints **"Requested quantity exceeds Main Inventory
stock."** — as a warning only. It does **not** block submission; the real block happens at approval
time (§7.1).

### Draft recovery

The in-progress form is mirrored to `localStorage` under `factory.kitchen.new-request.draft` on
every keystroke, restored on next open with an info banner, cleared on successful submit, and
discardable via "Discard recovered draft". Storage failures degrade silently.

### Backend on submit (`SubmitKitchenRequestCommandHandler`)

1. Requires an authenticated user id.
2. Requires ≥ 1 line.
3. `KitchenRequestScopeGuard.ResolveSubmitDestination` — for a Kitchen Manager, replaces the
   destination with `user.KitchenLocationId`, or throws if they have none.
4. If a destination is present, loads it (`GetLocationAsync` returns only **active** locations, so a
   deactivated kitchen fails as not-found) and requires `type == "Kitchen"`.
5. Constructs `KitchenRequest`, adds each line, calls `Submit()`, saves.

Line-level rules (`KitchenRequest.AddLine` / `KitchenRequestLine`):
- lines can only be added while `DRAFT`;
- **one line per SKU** — a duplicate SKU throws;
- `requestedQty > 0`;
- submitting with zero lines throws.

> The dialog only ever builds a **single-line** request. Multi-line requests are possible through
> the API but have no UI.

**Response:** `KitchenRequestResponse` with the new `id`; the dialog shows a green banner containing
the id, and the caller (`KitchenRequestsPage`) reloads the workspace.

---

## 7. Step 2 — GM decision

**UI:** `KitchenRequestsPage` (`ui/kitchen-manager-pages.tsx`). Each row exposes View / Approve /
Reject. Approve and Reject are disabled unless `status === "Pending GM Approval"`.

### 7.1 Approve full — `POST …/approve-full`

`ApproveFullKitchenRequestCommandHandler`:
1. `status` must be `SUBMITTED`, else `InvalidOperationException` → 409.
2. `approverId != request.RequestedByUserId`, else 409 (self-approval blocked).
3. **Re-check availability:** for every line, `IAvailabilityChecker.GetOnHandAsync(itemId)` must be
   ≥ the requested quantity, else *"Stock for line '…' changed after availability was checked.
   Refresh and retry approval."*
4. `request.ApproveFull(approverId)` sets every line's `ApprovedQtyG = RequestedQtyG`, status
   `APPROVED_FULL`, and stamps `ApprovedByUserId` / `ApprovedAt`.

> Note: `GetOnHandAsync(itemId)` is **SKU-global**, not per-location. Approval can therefore pass on
> stock that is not physically at `FACTORY-MAIN`; the shortfall then surfaces at dispatch when the
> FEFO selector throws.

### 7.2 Approve partial — `POST …/approve-partial`

Body: `{ approvedQtyByLineId: { [lineId]: number }, reason: string }`.
Same guards, plus: `reason` is mandatory; lines absent from the dictionary are approved at **0**;
availability is only re-checked for lines with a positive approved quantity; each line enforces
`approvedQty ≤ requestedQty` and `≥ 0`. Status becomes `APPROVED_PARTIAL` and `DecisionReason` is
stored.

> **No UI.** Partial approval exists in the API and domain but no Factory OS screen calls it. The
> Kitchen Request Queue only offers approve-full and reject.

### 7.3 Reject — `POST …/reject`

`request.Reject(reviewerId, reason)`: must be `SUBMITTED`; `reason` mandatory and stored in **both**
`DecisionReason` and `RejectionReason`. Terminal.

The UI shows an inline `SectionCard` with a required `Textarea` and the note *"A rejection reason is
required and is recorded in the audit trail."* The Confirm button stays disabled until the reason is
non-blank.

> Unlike approval, `Reject` does **not** check `reviewerId != RequestedByUserId`.

---

## 8. Step 3 — Dispatch (Inventory Manager)

### 8.1 The dispatch queue

**UI:** `DispatchQueuePage` (`features/kitchen-dispatch/ui/dispatch-queue-page.tsx`), route
`/dashboard/inventory/kitchen-dispatch-queue`.

Two views over one table, toggled by the mega-filter:
- **Approved** — from `listQueue()`: `APPROVED_FULL` + `APPROVED_PARTIAL`, oldest-approved first.
- **Dispatched awaiting confirmation** — from `listDispatchedAwaitingConfirmation()`: status
  `DISPATCHED` with `receivedAt == null`. Read-only.

Backend status → dispatch-queue vocabulary (`api-kitchen-dispatch-repository.ts`):

| API status | Queue status |
| --- | --- |
| `APPROVED_FULL` | `APPROVED` |
| `APPROVED_PARTIAL` | `PARTIALLY_FULFILLED` |
| `DISPATCHED`, `RECEIVED`, `CLOSED` | `FULFILLED` |
| `DISCREPANCY_REVIEW` | `DISCREPANCY_TERMINAL` |
| `REJECTED` | `REJECTED` |
| anything unrecognised | `CANCELLED` — **fails closed**, since `CANCELLED` is in `BLOCKED_DISPATCH_STATUSES` and can never be dispatched |

Row semantics:
- `waitingHours` = hours since `approvedAt ?? submittedAt`; `> 48` ⇒ priority `High`, red row tint,
  and the "open exception" button becomes enabled (it is currently inert — no handler).
- `PARTIALLY_FULFILLED` ⇒ amber row tint.
- `remaining = approvedQuantityGrams − dispatchedQuantityGrams`, shown with a progress bar.
  `dispatchedQuantityGrams` is `approvedQuantityGrams` if a `dispatchVoucherId` exists, else `0` —
  i.e. dispatch is all-or-nothing per request, there is no partial dispatch.
- **Record dispatch** is enabled only when `!BLOCKED_DISPATCH_STATUSES.includes(status) && remaining > 0`.
- Three read-only detail dialogs: request, delivery ledger, transfer voucher.

Filters (`domain/filters.ts` + `dispatch-mega-filter.tsx`): kitchen, status, priority, SKU text,
partial-only, over-48h-only.

### 8.2 Pick list preview — `GET …/{id}/pick-list`

`GetKitchenPickListQueryHandler`:
- request must exist and be `APPROVED_FULL` or `APPROVED_PARTIAL`, else 409;
- source is always `FACTORY-MAIN`;
- for each line with `approvedQtyG > 0`, load available batches at the warehouse and run
  `FefoSelector.SelectBatches(batches, approvedQty, today)`.

**FEFO ordering** (`FefoSelector`): batches with a non-null expiry first, then by `ExpiryDate`, then
by `ReceivedAt`, then by `Id` (a deterministic tie-break). Only batches where `IsAvailableOn(today)`
participate. Quantities are rounded to 4 dp. If the requirement cannot be met the selector throws:
*"Requested {x}g exceeds available stock of {y}g (short by {z}g)."*

**This is a preview only** — it changes nothing. `RecordDispatchPage` renders it as a per-line table
with a nested per-batch breakdown showing batch id, expiry, available, picked, unit cost, received-at,
plus totals for requested / approved / picked.

### 8.3 Dispatch — `POST …/{id}/dispatch`

`DispatchKitchenRequestCommandHandler`, all inside one transaction:

1. Resolve `FACTORY-MAIN`; generate a kitchen-dispatch voucher number.
2. Create a `TransferVoucher` of type `KitchenDispatch` linked to the request.
3. For each line with `approvedQtyG > 0`:
   - re-run FEFO **at dispatch time** (the preview is not trusted);
   - `sku.DeductStock(approvedQtyG)` — the SKU roll-up drops immediately;
   - for each selected batch: `batch.Deduct(qty)`, create an **outbound** `StockMovement`
     (`type = KITCHEN_DISPATCH`, `classification = KITCHEN_DISPATCH`, unit cost = **that batch's**
     `UnitPricePerG`, idempotency key `kd:{requestId}:{lineId}:{batchId}`), and add a voucher line.
4. `request.MarkDispatched(voucherId, dispatcherId)` — requires an approved status and
   `dispatcherId != RequestedByUserId`.

**Critical accounting point, stated in the code:** stock leaves the warehouse at dispatch and is *in
transit*. **No kitchen batch is created here.** Kitchen batches are created at confirm-receipt, one
per source batch, so a dispatch drawn from a single supply carries that supply's exact price and one
drawn across supplies stays separable for the kitchen's own FEFO.

**Concurrency:** the frontend `useKitchenDispatch` hook treats a `409 Conflict` specially — it
reloads the pick list and shows *"…Pick list refreshed. Review the updated batches and retry
dispatch."* Any other error is shown verbatim. On success it stores a snapshot in `sessionStorage`
(`maharaja_last_kitchen_dispatch`) and routes to the dispatch-result page.

---

## 9. Step 4 — Confirm receipt (Kitchen Manager)

**UI:** `KitchenDeliveriesPage`. Each dispatched request renders a parent row plus an expanded
per-line sub-table with a numeric input per line, pre-filled with the dispatched (approved) quantity.
**API:** `POST …/{id}/confirm-receipt`, body `{ receivedQtyByLineId: { [lineId]: number } }`.

Frontend behaviour (`useKitchenManagerWorkspace.confirmDelivery`): builds the payload from the input
state, falling back to `line.approvedQtyG` for any non-finite value, then reloads the workspace.

### 9.1 Backend — `ConfirmReceiptCommandHandler`

1. Resolve the destination: `request.DestinationLocationId ?? KITCHEN-MAIN`.
2. `KitchenRequestScopeGuard.EnsureRequestAccess` — a Kitchen Manager must own that destination.
3. Load the dispatch voucher and all prior delivery-ledger rows; compute cumulative received per line.
4. Load prior receipt allocations, grouped by voucher line, so a second confirmation resumes where
   the first stopped.
5. Per request line:
   - `approved = line.ApprovedQtyG ?? 0`, `received = payload[lineId] ?? 0`,
     `cumulativeReceived = received + prior`;
   - append a `DeliveryLedger(requestId, lineId, approved, cumulativeReceived)`;
   - if `received > 0` and a voucher exists, walk the voucher lines for that SKU in order,
     allocating `min(voucherLine.remaining, remainingToReceive)` and for each allocation:
     - create a **kitchen `InventoryBatch`** at the destination with quantity = accepted,
       `unitPrice = voucherLine.UnitCostAtMovement`, and the **source batch's expiry date**
       (preserving FEFO integrity into the kitchen),
     - create an inbound `StockMovement` (idempotency key `kd-recv:{allocationId}`),
     - `sku.ApplyReceipt(acceptedQty, sku.CurrentWacPerG)` — quantity returns to the SKU roll-up at
       the unchanged WAC (a dispatch-and-receive round trip must not move the average cost),
     - record the `KitchenReceiptAllocation`.
   - if anything remains unallocated: throw *"Received quantity for line '…' exceeds its dispatched
     quantity."*
6. `isComplete = all ledger rows AutoClosed`; `hasDiscrepancy = any ledger row not AutoClosed`;
   `request.ConfirmReceipt(isComplete, hasDiscrepancy, confirmerId)`.

`KitchenRequest.ConfirmReceipt` additionally requires the current status to be `DISPATCHED`,
`RECEIVED` or `DISCREPANCY_REVIEW`, and `confirmedByUserId != DispatchedByUserId`. It sets
`ReceivedAt` and then: `hasDiscrepancy → DISCREPANCY_REVIEW`, else `isComplete → CLOSED`, else
`DISCREPANCY_REVIEW`.

### 9.2 The 5% tolerance — the single source of truth

`DeliveryLedger`'s constructor:

```
VariancePct = approvedQtyG == 0
            ? 0
            : |round((receivedQtyG - approvedQtyG) / approvedQtyG * 100, 4)|
AutoClosed  = VariancePct <= 5
```

Worked examples:

| Approved | Received | Variance % | AutoClosed | Request outcome |
| --- | --- | --- | --- | --- |
| 10 000 g | 10 000 g | 0.0 % | ✅ | `CLOSED` |
| 10 000 g | 9 600 g | 4.0 % | ✅ | `CLOSED` (400 g never enters the kitchen and is not written off anywhere) |
| 10 000 g | 9 400 g | 6.0 % | ❌ | `DISCREPANCY_REVIEW` |
| 10 000 g | 10 700 g | 7.0 % | ❌ | rejected earlier — received > dispatched throws |
| 0 g | 0 g | 0.0 % | ✅ | contributes nothing |

The tolerance is **symmetric** (absolute value) and applied **per line**; one bad line puts the whole
request into review.

> ⚠️ Grams accepted below the dispatched quantity simply never become kitchen stock. They were
> already deducted from the warehouse at dispatch and no adjustment or write-off movement is created
> for the difference. The gap lives only in the delivery ledger and the discrepancy report.

---

## 10. Step 5 — Discrepancy handling

### 10.1 Reporting (Kitchen Manager)

Bottom section of `KitchenDeliveriesPage`, driven by `workspace.discrepancies` (requests currently in
`DISCREPANCY_REVIEW`). Form fields: **What happened** (required), **Cost impact (EGP)** (optional
number), **Photos** (required, `accept="image/*"`, multiple). Submit is disabled until notes are
non-blank and at least one file is attached.

`ApiKitchenManagerRepository.submitDiscrepancyReport` uploads each file via `attachmentsApi.upload`,
then `POST …/{id}/discrepancy-report` with `{ notes, costImpact, attachmentIds }`.

Backend (inline in the controller): 404 if unknown; **409 unless the status is
`DISCREPANCY_REVIEW`**; 400 if `attachmentIds` is empty; then writes an audit log entry
`KitchenRequest.DiscrepancyReportSubmitted` with the notes, cost impact, attachment ids and status.

> ⚠️ The report is **audit-log only**. Nothing is written to the `KitchenRequest` entity, the cost
> impact is not posted to any financial record, and the attachments are not linked to the request.
> The endpoint returns `{ requestId, status, reported: true }` and the status is unchanged.

### 10.2 Closing (General Manager)

`POST …/{id}/close-discrepancy`, body `{ resolutionNote }`. `CloseAfterReview` requires the status to
be `DISCREPANCY_REVIEW` and a non-blank note; sets `CLOSED`, `ClosedByUserId`, `ClosedAt`,
`ResolutionNote`, and writes audit event `kitchen_request.discrepancy_closed` with before/after state.

> No Kitchen screen calls this endpoint; closure is a General Manager action from the GM surface.

### 10.3 The historical report

Route `/dashboard/kitchen/discrepancy-report` → `KitchenDiscrepancyReportPage`, backed by
`GET /kitchen/requests/discrepancy-history` (GM-only).

`GetKitchenDiscrepancyReportQueryHandler` walks up to 500 requests of **any** status, takes the
**last** ledger entry per line, keeps only entries where `AutoClosed == false`, and returns
approved / received / variance grams / variance % / status / dispatched-at / received-at /
resolution note / closed-by / closed-at, sorted by `receivedAt` descending.

The point, stated in the code: a closed request drops out of the live GM discrepancy widget, so this
is the only surviving record that a breach ever happened. The page filters on All / Open
(`DISCREPANCY_REVIEW`) / Resolved (`CLOSED`), resolves SKU codes and closer names client-side, and
shows the count of still-open lines in the card description.

---

## 11. Kitchen Stock

**Route:** `/dashboard/kitchen/stock` — `KitchenStockPage`.
**Data:** `locationsApi.list({ type: "Kitchen", isActive: true })`, then
`inventoryApi.currentStock({ locationId })` per location. For a Kitchen Manager the location list is
pre-filtered to their own kitchen (and the backend confines results regardless).

### Status derivation (`getKitchenStockLevel`, priority order)

```
quantityG <= 0                          → out_of_stock   (red)
earliest expiry within 7 days (UTC day) → expiring_soon  (amber)
quantityG < 1000 g                      → low_stock      (amber)
otherwise                               → in_stock       (green)
```

`isExpiringSoon` compares UTC calendar days, inclusive of today and of day +7; a past expiry returns
false (such a row reads as in-stock unless the quantity is zero).

A warning banner appears when **any** row (before filtering) is under 1000 g.

### Tabs and columns

Two tabs split by `classification`: **Raw materials** (`classification !== "Finished"`) and
**Finished products** (`classification === "Finished"`). Columns: SKU code, name, kitchen, quantity,
status, plus a details dialog showing quantity, **WAC per gram (4 dp)** and stock value.

On the Finished tab the dialog adds a **cost breakdown**: the individual stock batches
(`useStockBatches`) with received date, remaining quantity, unit price per gram and remaining value.
Batches whose `sourceDocumentType === "ProductionBatch"` expand into `ProductionBatchCostDetails`,
tying finished stock back to the production run that made it.

**Export:** `reportExportApi.xlsx` produces `kitchen-stock.xlsx` with SKU / Item / Kitchen /
Quantity(g) / Status for the currently filtered rows. Disabled while exporting or when the filtered
set is empty; failure raises a toast.

Filters: kitchen (hidden as a single fixed value for a KM) and status (all / in / low / out /
expiring). A visually-hidden `aria-live` region announces the result count.

---

## 12. Prep loss — "weight leaves, money stays"

**Route:** `/dashboard/kitchen/prep` — `KitchenPrepPage`.
**API:** `POST /api/factory/kitchen/stock/{batchId}/prep-loss`, body `{ weightOutG }`.

### The rule

Trimming an ingredient (peeling, deboning, draining) destroys weight but no money. The batch keeps
its **entire value**; the rate per gram rises so the remaining grams carry it. Every recipe that
later draws on that batch then pays the true post-prep cost.

```
retainedValue = weightInG × ratePerGBefore          (unchanged)
ratePerGAfter = retainedValue ÷ weightOutG          (higher)
lostQtyG      = weightInG − weightOutG
```

Worked example: a batch holds 10 000 g at 0.0300 EGP/g = 300.00 EGP. It is trimmed to 8 000 g.
The batch still holds 300.00 EGP, so the rate becomes 300.00 ÷ 8 000 = **0.0375 EGP/g**.

### UI flow

Select kitchen → select ingredient (only SKUs with `quantityG > 0` at that kitchen) → a table of that
ingredient's stock batches with received date, weight in, rate now, value held, a **weight out**
input, and a live **rate after** projection (`remainingQtyG × unitPricePerG ÷ weightOutG`).

Client-side rejection mirrors the domain exactly, so a disabled Record button always states its
reason:

| Condition | Message |
| --- | --- |
| empty | button disabled, no message |
| `weightOutG <= 0` or not finite | *"Weigh out more than zero. A batch that comes back with nothing left is a write-off, not a prep loss."* |
| `weightOutG >= batch.remainingQtyG` | *"Weigh out less than the {X} that went in — prep takes weight away, it cannot add any."* |

On success a green banner reports weight in → weight out, retained value, and rate before → after;
the stock and batch lists refetch.

### Backend — `RecordPrepLossCommandHandler`

1. Load batch; `KitchenScopeGuard.EnsureBatchAccess`.
2. The batch's location must be of type `Kitchen`, else *"Prep loss can only be recorded against
   stock held at a kitchen."*
3. **`weightInG` is the batch's whole `RemainingQtyG`** — prep consumes the batch entirely. Prepping
   part of a batch would require splitting it first (a documented `ponytail:` deferral in the code).
4. `weightOutG >= weightInG` throws.
5. In one transaction: `sku.ApplyWeightLoss(lostQtyG)` (SKU-level mirror: total value held, average
   cost rises, and it refuses to consume *all* stock — something must remain to carry the cost),
   `batch.ReweighHoldingCost(weightOutG)` (must strictly reduce), and one outbound `StockMovement` of
   type `PREP_LOSS` at **unit cost 0** — the grams leave the books, the money does not.

Response `PrepLossResponse`: `batchId, skuId, weightInG, weightOutG, lostQtyG, ratePerGBefore,
ratePerGAfter, retainedValue`.

---

## 13. Production in the kitchen

Production batches, yield/deviations and recipes sit in the **Kitchen Operations** nav group and are
Kitchen Manager work, scoped to their kitchen. The full production module is out of this manual's
scope, but the kitchen-relevant behaviour is:

**Start** (`StartProductionBatchCommandHandler`): the recipe version must not be archived, must have
BOM lines, and must declare exactly one **carrier ingredient**. The output SKU comes from the recipe,
not the caller. `KitchenScopeGuard` restricts `OutputLocationId` to the KM's kitchen. Every BOM
ingredient must have *some* stock at that kitchen, else *"Cannot start production: no stock available
at this kitchen for ingredient '…'. Request the ingredient before starting this batch."* — this is
the link back to the kitchen-request flow. Planned quantities are `quantityPerUnit × plannedOutputQtyG`.

**Stages**: `RECEIVING → PREPARATION → COOKING → FREEZING`, each recordable once, in any order, but
**weight must never increase between stages** (`EnsureStageWeightsDescend`). The final stage
(`FREEZING`) quantity is the actual output booked into stock.

**Consume** (`ConsumeIngredientsCommandHandler`): once only per batch. Every BOM ingredient needs a
weighed quantity `> 0`; extra SKUs are rejected. Ingredients are drawn **from the kitchen's own
stock** via FEFO; the weighed figure drives consumption and a shortfall throws rather than silently
falling back to the recipe. Each ingredient's cost basis is the quantity-weighted average of the
batches FEFO actually picked. If `|consumed − expected| / expected × 100 > sku.DeviationTolerancePercent`
a `ProductionDeviationRecord` is written and the batch is flagged — variance runs **both ways**, so
over-portioning is visible too.

**Deviation workflow:** `AWAITING_EXPLANATION` (KM writes a reason, required, ≤ 1000 chars) →
`AWAITING_GM_REVIEW` → GM decides `RESOLVE` / `REQUEST_INFORMATION` (back to explanation) /
`ESCALATE` (requires a named investigation owner) → `ESCALATED` → `INVESTIGATION_CLOSED`.

**Finalize** (`FinalizeProductionBatchCommandHandler`): requires all four stages, requires any
deviation to be acknowledged **and** `RESOLVED` (an explanation is not a verdict), and requires at
least one consumed ingredient. Effective cost is recomputed against the **actual** output. Shrink
(consumed total − actual output) is charged wholly to the **carrier ingredient**, whose final weight
drops while its money stays — anything the carrier cannot absorb is recorded as `UnabsorbedShrinkG`
rather than driving the line negative. A finished `InventoryBatch` is created at the kitchen, the
output SKU's WAC is **blended** (not overwritten), a receipt movement is written, and a
`PRODUCTION_COST` payload is enqueued to the Financial integration inside the same transaction.
Finalized batches are immutable.

---

## 14. Read-only kitchen screens

### 14.1 Kitchen Manager Dashboard — `/dashboard/kitchen`

Filters the whole workspace to `area === "Main Kitchen"` (which, per §15, is every row) and shows
four KPIs — pending requests, approved-for-dispatch, delivery confirmations, SLA risk — plus an
active-requests table, a delivery-readiness table (first 4 rows), and a warning banner when any
alert exists.

### 14.2 Kitchen Consumption — `/dashboard/kitchen/consumption`

Planned vs actual ingredient usage. `loadConsumption()` lists up to 25 production batches, keeps the
first 10 with `hasDeviation`, and fetches each one's deviation rows.

> This table is **the exception list by construction**: the deviations endpoint only returns
> ingredients outside tolerance, so an on-plan ingredient never appears. The "On plan" status exists
> in the type but is unreachable. `variance = actual − expected`; positive ⇒ *Over plan* (red),
> negative ⇒ *Under plan* (amber).

### 14.3 Kitchen Alerts — `/dashboard/kitchen/alerts`

**Alerts are not stored anywhere.** `buildAlerts()` derives them from data already loaded, because
the backend has no alerts table and inventing one would mean inventing data. Every alert points at a
record the manager can open.

| Source | Priority rule |
| --- | --- |
| Requests in `Pending GM Approval` | waited > 24 h ⇒ Critical; > 4 h ⇒ High; else Medium |
| Every dispatched delivery awaiting confirmation | age > 24 h ⇒ High; else Medium |
| Consumption rows not "On plan" | `abs(variance) > 1000 g` ⇒ High; else Medium |

Sorted Critical → High → Medium, capped at **12**. The top alert is promoted into a red banner.

---

## 15. Frontend architecture

```
apps/factory/features/kitchen-manager/
  domain/types.ts                      pure types, no I/O
  application/kitchen-manager-service.ts   KitchenManagerRepository interface + service
  application/use-kitchen-manager-workspace.ts
  application/use-new-kitchen-request.ts
  application/use-kitchen-discrepancy-report.ts
  infrastructure/api-kitchen-manager-repository.ts    real HTTP
  infrastructure/mock-kitchen-manager-repository.ts   KPI catalogue + fixtures
  ui/kitchen-manager-pages.tsx  (dashboard, requests, deliveries, consumption, alerts)
  ui/kitchen-stock-page.tsx  ui/kitchen-prep-page.tsx  ui/kitchen-discrepancy-report-page.tsx
  ui/create-kitchen-request-dialog.tsx

apps/factory/features/kitchen-dispatch/
  domain/{types,filters,formatting}.ts
  application/{kitchen-dispatch-service,use-kitchen-dispatch,use-dispatch-queue,use-dispatch-result}.ts
  infrastructure/api-kitchen-dispatch-repository.ts
  ui/{dispatch-queue-page,record-dispatch-page,dispatch-result-page,dispatch-mega-filter,labels}.tsx
```

`app/dashboard/kitchen/*/page.tsx` files are three-line re-exports. Layering is strict:
**ui → application → domain**, with `infrastructure` implementing the interface `application` declares.

### The workspace hook

`useKitchenManagerWorkspace` is the single data source for five pages. One
`ApiKitchenManagerRepository.getWorkspace()` call fans out to four requests in parallel:

```
kitchenRequestsApi.list({ limit: 100 })                       → requestQueue
kitchenRequestsApi.list({ status: "DISPATCHED", limit: 100 }) → deliveries
kitchenRequestsApi.list({ status: "DISCREPANCY_REVIEW" })     → discrepancies  (.catch → [])
loadConsumption()                                             → consumption
                                                              → alerts (derived)
                                                              → kpis   (labels from the mock catalogue, values live)
```

It exposes `{status, data, error, confirming, actionError, receivedQtyByLineId, updateReceivedQty,
confirmDelivery, approveRequest, rejectRequest, submitDiscrepancyReport, reload}`.

> ⚠️ **It polls every 2 seconds** (`ponytail:` comment: *"poll every 2s until a real push channel
> exists; swap to SignalR when backend supports it"*). Five pages × four requests every two seconds
> is heavy and is the most likely thing a reviewer should question.

Received-quantity inputs are seeded once per line from `approvedQtyG` and never overwritten by a
later poll, so typing survives the refresh loop.

### Status → label → tone mapping

`kitchen-manager-pages.tsx` holds four parallel `Record<>` maps per enum: an i18n key map
(`requestStatusKey`, `deliveryStatusKey`, `priorityKey`, `consumptionStatusKey`) and a tone map
(`requestTone`, `deliveryTone`, `priorityTone`). Tones drive both the badge class (`toneBadge`) and
the row background (`toneRowBg`).

Backend status → UI status (`api-kitchen-manager-repository.ts`):

| API | UI |
| --- | --- |
| `DRAFT` | Draft |
| `SUBMITTED` | Pending GM Approval |
| `APPROVED`, `APPROVED_FULL` | Approved |
| `APPROVED_PARTIAL`, `DISPATCHED` | Partially Fulfilled |
| `RECEIVED`, `CLOSED` | Fulfilled |
| `DISCREPANCY_REVIEW` | Discrepancy Review |
| `REJECTED` | Rejected |
| unmapped | Draft (default) |

### Internationalisation and RTL

Every label goes through `useFactoryTranslation().t()`, with keys in
`apps/factory/localization/{en,ar}.json` (namespaces `kitchenManager.*`, `kitchenStock.*`,
`kitchenDispatch.*`) or an inline `t("English", "العربية")` pair. Numeric inputs and gram/money
values are forced `dir="ltr"` inside an RTL page; tables use logical properties (`ps-4`, `text-end`);
`<bdi>` wraps mixed-direction values. Icon-only buttons carry `aria-label`; result counts are
announced through visually-hidden `aria-live` regions.

---

## 16. API reference (kitchen surface)

| Method | Path | Body | Returns |
| --- | --- | --- | --- |
| GET | `/api/factory/kitchen/requests?status&requesterId&from&to&limit&offset` | — | `KitchenRequestResponse[]` (limit 1–500) |
| POST | `/api/factory/kitchen/requests` | `{destinationLocationId?, lines:[{itemId, requestedQtyG, needByDate}]}` | `KitchenRequestResponse` (201) |
| GET | `/api/factory/kitchen/requests/{id}/availability` | — | `[{skuId, onHandG, requestedG, sufficient}]` |
| GET | `/api/factory/kitchen/requests/{id}/pick-list` | — | `FefoPickListResponse` |
| POST | `/api/factory/kitchen/requests/{id}/approve-full` | `{}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/approve-partial` | `{approvedQtyByLineId, reason}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/reject` | `{reason}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/dispatch` | `{}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/confirm-receipt` | `{receivedQtyByLineId}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/close-discrepancy` | `{resolutionNote}` | `KitchenRequestResponse` |
| POST | `/api/factory/kitchen/requests/{id}/discrepancy-report` | `{notes, costImpact?, attachmentIds}` | `{requestId, status, reported}` |
| GET | `/api/factory/kitchen/requests/discrepancy-history?from&to` | — | `KitchenDiscrepancyReportLineResponse[]` |
| POST | `/api/factory/kitchen/transfers` | `{fromLocationId, toLocationId, lines:[{skuId, batchId, quantityG}]}` | `KitchenTransferResponse` (201) |
| POST | `/api/factory/kitchen/stock/{batchId}/prep-loss` | `{weightOutG}` | `PrepLossResponse` |

Kitchen screens also consume: `GET /inventory/current-stock`, `GET /inventory/batches`,
`GET /locations?type=Kitchen&isActive=true`, `GET /skus`, `GET /production-batches`,
`GET /production-batches/{id}/deviations`, `POST /attachments`, `POST /reports/export/xlsx`.

### `KitchenTransfer` (GM override tool, no kitchen UI)

Moves specific batches between locations. The SKU aggregate is untouched (internal move): the source
batch is deducted, a destination batch is created **preserving expiry and unit price**, and outbound
+ inbound movements of type `KITCHEN_TRANSFER` are written. The controller comment states the intent:
inter-kitchen moves are not a KM responsibility — kitchens request directly from the factory store
with GM approval — and this endpoint remains only as a GM override.

---

## 17. Data model reference

```
KitchenRequest
  Id, Status, RequestedByUserId, DestinationLocationId?, SubmittedAt,
  ApprovedByUserId?, ApprovedAt?, DispatchedAt?, ReceivedAt?,
  DispatchVoucherId?, DispatchedByUserId?,
  DecisionReason?, RejectionReason?, ResolutionNote?, ClosedByUserId?, ClosedAt?
  Lines: KitchenRequestLine[]

KitchenRequestLine
  Id, KitchenRequestId, ItemId, RequestedQtyG, ApprovedQtyG?, NeedByDate
  ApproveQuantity(qty): 0 <= qty <= RequestedQtyG

DeliveryLedger                       one per (line × confirm call)
  Id, KitchenRequestId, LineId, ApprovedQtyG, ReceivedQtyG (cumulative),
  VariancePct, AutoClosed (VariancePct <= 5), RecordedAt

KitchenReceiptAllocation             one per (confirm call × voucher line drawn)
  Id, KitchenRequestId, LineId, VoucherLineId, QuantityG, RecordedAt

TransferVoucher (type KitchenDispatch)
  Lines: (SkuId, BatchId, LocationId, QuantityG, UnitCostAtMovement, MovementId)

InventoryBatch
  SkuId, SupplierId?, SourceDocumentId, SourceDocumentType, LocationId,
  RemainingQtyG, UnitPricePerG, ReceivedAt, ExpiryDate?, Status
  Deduct(qty), ReweighHoldingCost(newQty) — must strictly reduce

StockMovement (immutable)
  types used by kitchen: KITCHEN_DISPATCH, KITCHEN_TRANSFER, PRODUCTION_INPUT, PREP_LOSS
  every row: sku, batch, location, qty, unitCost, sourceDocument, idempotencyKey, actor, timestamp

KitchenTransfer / KitchenTransferLine
ProductionBatch / …Stage / …Ingredient / ProductionDeviationRecord / ProductionDeviationNote
```

---

## 18. Cost mechanics summary — where money moves and where it does not

| Event | Quantity | SKU WAC | Batch rate |
| --- | --- | --- | --- |
| Dispatch from warehouse | SKU −approved; source batches −picked | unchanged | unchanged |
| Confirm receipt | SKU +accepted; new kitchen batch created | unchanged (`ApplyReceipt(qty, CurrentWacPerG)`) | kitchen batch = source batch's cost, source batch's expiry |
| Short receipt (within or beyond 5%) | shortfall is **not** re-added and **not** written off | unchanged | — |
| Prep loss | SKU −lost; batch −lost | **rises** (`ApplyWeightLoss`) | **rises** (`ReweighHoldingCost`) |
| Kitchen transfer | SKU unchanged; batch moves location | unchanged | preserved exactly |
| Production consume | SKU −consumed per FEFO pick | unchanged | unchanged |
| Production finalize | SKU +output; new finished batch | **blended** via `WacCalculator.Recalculate` | = batch effective cost per gram |

The Kitchen module never marks anything paid and never touches supplier finance. Its only outward
financial signal is the `PRODUCTION_COST` payload enqueued at production finalize.

---

## 19. Open issues a reviewer should flag

Observed in the code as of this writing; listed so a reviewing model does not mistake them for
intended design.

1. **Approve/Reject visible to Kitchen Managers.** `KitchenRequestsPage` is gated to
   `[general_manager, kitchen_manager]` and renders both decision buttons for all of them; the
   backend allows `GeneralManager` only ⇒ guaranteed 403 for a KM. (§3.3)
2. **Request list is not kitchen-scoped.** `KitchenRequestRepository.ListAsync` applies no
   `DestinationLocationId` filter, so a Kitchen Manager sees every kitchen's requests, contradicting
   the confinement applied to stock, batches, production and recipes. (§4)
3. **`area` is hardcoded.** `toRequest`/`toDelivery`/`toDiscrepancyCase` all set
   `area: "Main Kitchen"` regardless of `destinationLocationId`. The **Spices** option in the area
   filter can therefore never match a row, and the dashboard's "Main Kitchen only" filter is a no-op.
4. **Placeholder fields.** `station: "—"`, `priority: "Medium"` and
   `skuSummary: "N items"` are constants, so the priority column and priority-derived styling carry
   no information.
5. **Delivery rows are synthetic.** `toDelivery` always sets `receivedGrams: 0`,
   `status: "In transit"` and `varianceGrams: −dispatched`. Consequently the delivery statuses
   `Ready for confirmation` / `Partial` / `Confirmed` / `Exception` are unreachable, and the
   dashboard KPI *"Main kitchen delivery confirmations"*, which counts `status === "Confirmed"`,
   always reads 0.
6. **Discrepancy report is audit-only.** Notes, cost impact and photos never reach the request
   entity or any financial record. (§10.1)
7. **Short receipts vanish silently.** Grams dispatched but not received are deducted from the
   warehouse and never booked anywhere — no write-off, no adjustment movement. Only the delivery
   ledger records that it happened. (§9.2)
8. **`RECEIVED` is a dead status.** Declared in `KitchenRequest.Statuses` and mapped in both frontend
   repositories, but no handler ever assigns it.
9. **Availability checks are SKU-global.** Both approval handlers call
   `IAvailabilityChecker.GetOnHandAsync(itemId)` with no location, while dispatch draws exclusively
   from `FACTORY-MAIN`. Approval can pass on stock the warehouse does not hold.
10. **2-second polling** of the entire workspace on five pages. (§15)
11. **`ConfirmReceipt`'s two flags are redundant.** `isComplete` and `!hasDiscrepancy` are computed
    from the same predicate over the same ledger rows, so the `isComplete ? CLOSED : DISCREPANCY_REVIEW`
    fallback branch is unreachable.
12. **`Reject` allows self-rejection** — unlike approve and dispatch, it does not compare the
    reviewer to the requester.
13. **No cancel path.** Once submitted, a request can only be approved or rejected; the requester
    cannot withdraw it.
14. **Partial approval has no UI**, and the request dialog can only build single-line requests, so
    the multi-line and partial-approval paths are API-only.
15. **The overdue "open exception" button** on the dispatch queue is enabled past 48 h but has no
    click handler.
16. **`KitchenDiscrepancyReportPage` has no `ProtectedRoute`** wrapper; it relies on the nav gate and
    the GM-only backend endpoint.
17. **Prep loss consumes a whole batch.** Partial prep requires splitting the batch first — an
    acknowledged deferral in the handler.
