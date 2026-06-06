# Maharaja Factory OS — Employee User Guide

**System:** Maharaja Factory Operating System  
**URL:** http://localhost:3000  
**Last Updated:** 2026-06-06

---

## Table of Contents

1. [Signing In](#1-signing-in)
2. [General Manager Guide](#2-general-manager-guide)
3. [Inventory Manager Guide](#3-inventory-manager-guide)
4. [Kitchen Manager Guide](#4-kitchen-manager-guide)

---

## 1. Signing In

Open your browser and go to the system URL. You will see the Maharaja Factory OS login screen.

```
┌─────────────────────────────────────────────────────────────────┐
│                     Maharaja Factory OS                         │
│                  Factory Operating System                       │
│         Precision management for every production layer         │
│                                                                 │
│   ┌──────────────────────────────────────────────────────┐     │
│   │  Welcome back                                        │     │
│   │  Sign in to your account to continue                 │     │
│   │                                                      │     │
│   │  Username or email                                   │     │
│   │  ┌────────────────────────────────────────────────┐ │     │
│   │  │  admin or name@maharaja.com                    │ │     │
│   │  └────────────────────────────────────────────────┘ │     │
│   │                                                      │     │
│   │  Password                                            │     │
│   │  ┌────────────────────────────────────────────────┐ │     │
│   │  │  ••••••••••••••                            👁  │ │     │
│   │  └────────────────────────────────────────────────┘ │     │
│   │                                                      │     │
│   │  ┌──────────────────────────────────────────────┐   │     │
│   │  │                  Sign in                     │   │     │
│   │  └──────────────────────────────────────────────┘   │     │
│   └──────────────────────────────────────────────────────┘     │
└─────────────────────────────────────────────────────────────────┘
[Screenshot: Login Page — login-page.png]
```

**Steps:**
1. Enter your **username** (e.g., `gm`, `inventory`, `kitchen`)
2. Enter your **password**
3. Click **Sign in**

After signing in, you are automatically taken to your home page based on your role:
- **General Manager** → Operations Dashboard
- **Inventory Manager** → Inventory Workspace
- **Kitchen Manager** → Kitchen Manager Dashboard

> **Note:** The sidebar only shows pages you have permission to access. You will not see links to areas outside your role.

---

## 2. General Manager Guide

**Username:** `gm`  
**Home Page:** `/dashboard` — Operations Dashboard

The General Manager has full access to all areas of the system.

---

### 2.1 Operations Dashboard

When you log in, you land on the Operations Dashboard.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Operations Dashboard                         [New goods receipt]    │
│  Backend-ready dashboard data...                                     │
│                                                                      │
│  ┌─────────────────────┐  ┌─────────────────────────────────────┐   │
│  │  Stock Value        │  │  Pending Approvals          ↗ 1     │   │
│  │  EGP  59.3K         │  │  1                                  │   │
│  │  12 active SKUs     │  │  1 kitchen_request                  │   │
│  └─────────────────────┘  └─────────────────────────────────────┘   │
│                                                                      │
│  ┌─────────────────────┐  ┌─────────────────────────────────────┐   │
│  │  Expiring Batches   │  │  Open Exceptions                    │   │
│  │  2                  │  │  3                                  │   │
│  │  1 low-stock SKUs   │  │  0 discrepancies · 3 finance pend.  │   │
│  └─────────────────────┘  └─────────────────────────────────────┘   │
│                                                                      │
│  Priority Work Queue                                                 │
│  ┌──────────────┬──────────────────┬────┬────────┬──────────┬───┐   │
│  │ Reference    │ Description      │ Age│Priority│ Status   │   │   │
│  ├──────────────┼──────────────────┼────┼────────┼──────────┼───┤   │
│  │ 29357ad4-cab │ Kitchen request  │ 1h │ low    │ Pending  │ > │   │
│  └──────────────┴──────────────────┴────┴────────┴──────────┴───┘   │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: GM Dashboard — gm-dashboard.png]
```

**What you see:**
- **Stock Value** — total value of all inventory in EGP
- **Pending Approvals** — kitchen requests and adjustments waiting for your decision
- **Expiring Batches** — production batches nearing expiry
- **Open Exceptions** — discrepancies and finance sync issues
- **Priority Work Queue** — clickable list of items needing action

---

### 2.2 Production Batches

**Navigation:** Sidebar → Production Batches

```
┌──────────────────────────────────────────────────────────────────────┐
│  Production Batches                                                  │
│  Create, consume, stage, cost, and finalize production batches.      │
│                                                                      │
│  ① Create Batch ─── ② Record Stages ─── ③ Consume Ingredients       │
│                  ─── ④ Deviations ─── ⑤ Finalize                    │
│                                                                      │
│  ┌─ Create Production Batch ────────────────────────────────────┐   │
│  │  Recipe version   [Choose recipe ▼]                          │   │
│  │  Output SKU       [Choose SKU ▼]                             │   │
│  │  Output location  [Choose location ▼]                        │   │
│  │  Planned output (g) [                    ]                   │   │
│  │                                     [+ Create batch]         │   │
│  └──────────────────────────────────────────────────────────────┘   │
│                                                                      │
│  Recent batches                                                      │
│  ┌────────────────┬───────────┬──────────────────┬──────────┐       │
│  │ Batch          │ Status    │ Planned output   │ Actions  │       │
│  ├────────────────┼───────────┼──────────────────┼──────────┤       │
│  │ 3f9a65a4-209   │ FINALIZED │ 50,000 g         │ Resume   │       │
│  │ 490a7497-11a   │ FINALIZED │ 78,000 g         │ Resume   │       │
│  └────────────────┴───────────┴──────────────────┴──────────┘       │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Production Batches — production-batches.png]
```

**How to create and finalize a production batch:**

1. Select a **Recipe version** from the dropdown
2. Select the **Output SKU** (the finished product)
3. Select the **Output location** (e.g., Main Kitchen)
4. Enter the **Planned output in grams** (e.g., `50000`)
5. Click **+ Create batch** — this opens the 5-step wizard:

| Step | What to do |
|------|-----------|
| 1 — Create Batch | Already done above |
| 2 — Record Stages | Log each cooking/prep stage with timestamps and notes |
| 3 — Consume Ingredients | Confirm which ingredient batches were used (FEFO order shown) |
| 4 — Deviations | Record any variance from the recipe (optional) |
| 5 — Finalize | Review WAC cost calculation and confirm — **this is irreversible** |

> **Important:** All quantities are always in **grams**. Never convert to kilograms in the system.

---

### 2.3 GM Approval Queue

**Navigation:** Sidebar → GM Approvals

```
┌──────────────────────────────────────────────────────────────────────┐
│  GM Approval Queue                    [Operations] [Approval queue]  │
│  Approve, reject, or escalate governed workflows.                    │
│                                                                      │
│  ⚠  Decision notes required                                          │
│     Critical approvals require a GM reason before the workflow       │
│     can continue.                                                    │
│                                                                      │
│  Approval Queue                                                      │
│  ┌──────────────────────┬──────────────────┬───────────┬──────────┐ │
│  │ Reference            │ Type             │Department │ Decision │ │
│  ├──────────────────────┼──────────────────┼───────────┼──────────┤ │
│  │ 29357ad4-cabe-...    │ Kitchen Request  │Main Kitch.│ 👁 ✓  ✗  │ │
│  └──────────────────────┴──────────────────┴───────────┴──────────┘ │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: GM Approval Queue with pending request — gm-approvals-pending.png]
```

**How to approve or reject a request:**

1. Navigate to **GM Approvals** in the sidebar
2. You will see all pending kitchen requests, adjustments, and discrepancies
3. Click the **eye icon (👁)** to view full request details
4. Click the **green checkmark (✓)** to **approve** — this releases the request to Inventory for dispatch
5. Click the **red X (✗)** to **reject** — you must provide a reason

```
┌──────────────────────────────────────────────────────────────────────┐
│  GM Approval Queue (after approving — queue empty)                   │
│                                                                      │
│  Approval Queue                                                      │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │  No approvals found.                                         │   │
│  └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: GM Approval Queue empty — gm-approvals-empty.png]
```

---

## 3. Inventory Manager Guide

**Username:** `inventory`  
**Home Page:** `/dashboard/inventory` — Inventory Workspace

The Inventory Manager controls all goods receiving, stock dispatching, and adjustments.

---

### 3.1 Inventory Workspace

When you log in, you land directly on the **Inventory Workspace** — your daily command centre.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Inventory Workspace                    ⚠ 6 urgent  ⌛ 0 pending    │
│  Saturday, 6 June 2026                                               │
│                                                                      │
│  📦 Goods Receiving                                                  │
│     Supplier receipts, invoice upload, WAC & finance export          │
│     [Receipt Lines (4) ▼]  [+ New Receipt]  [Saved Receipts]        │
│                                                                      │
│     PackLine Egypt          PL-2026-0788 · 3 lines    3h  Partial > │
│     Cairo Spice House       CSH-2026-0529 · 3 lines   3h  Partial > │
│     Delta Fresh Poultry     DFP-2026-1448 · 2 lines   3h  Partial > │
│     Nile Grains Co.         NF-2026-0612 · 2 lines    3h  Partial > │
│                                                                      │
│  🍽  Kitchen Dispatch Queue                                           │
│     Approved requests, partial fulfillments & physical dispatch      │
│     [Approved Requests (1) ▼]  [Open Queue]                         │
│                                                                      │
│     Kitchen   KR-29357AD4 · 1 lines              < 1h  [Dispatch]   │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Inventory Workspace — inventory-workspace.png]
```

The workspace shows two live queues:
- **Goods Receiving** — supplier deliveries waiting to be recorded
- **Kitchen Dispatch Queue** — GM-approved kitchen requests ready to be physically dispatched

---

### 3.2 New Goods Receipt

**Navigation:** Inventory Workspace → + New Receipt  (or sidebar quick action)

```
┌──────────────────────────────────────────────────────────────────────┐
│  New Goods Receipt                              [Cancel] [Save Receipt]│
│  Record supplier-delivered stock into Main Inventory.                │
│                                                                      │
│  📋 Supplier & Invoice                                               │
│  Supplier [Dairy Valley Foods ▼]   Receiving location [FACTORY-MAIN ▼]│
│  Invoice date [2026-06-06]         Invoice type [Cash with tax ▼]    │
│  Payment terms [Net 30 ▼]          Invoice attachment [Upload]       │
│                                                                      │
│  📦 Receipt Lines                    [Validate lines] [+ Add line]   │
│  Quantities are recorded in grams.                                   │
│                                                                      │
│  SKU               Quantity (g)  Unit price/g  Expiry    Perishable  │
│  CONS-SANITIZER    [        ]    [          ]  [      ]  No          │
│  FIN-BEEF-KOFTA    12,000        0.101         2026-06-20 No         │
│                                                                      │
│  💰 Cost & Stock Preview                                             │
│  Calculated before save from receipt lines and current WAC.          │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: New Goods Receipt form — new-goods-receipt.png]
```

**How to record a goods receipt:**

1. Select the **Supplier** from the dropdown
2. Select the **Receiving location** (usually `FACTORY-MAIN`)
3. Set the **Invoice date** and **Invoice type**
4. Add receipt lines using **+ Add line** — for each line:
   - Choose the **SKU**
   - Enter **Quantity in grams** (never kilograms)
   - Enter **Unit price per gram**
   - Set **Expiry date** for perishable items
5. Click **Validate lines** to check for errors
6. Review the **Cost & Stock Preview** (WAC blending shown)
7. Click **Save Receipt**

---

### 3.3 Kitchen Dispatch Queue

**Navigation:** Inventory Workspace → Open Queue  (or sidebar quick action)

```
┌──────────────────────────────────────────────────────────────────────┐
│  Kitchen Dispatch Queue                    [← Back to Goods Receiving]│
│  Approved or partially fulfilled kitchen requests.                   │
│                                                                      │
│  ┌──────────────┐  ┌──────────────┐  ┌───────────┐  ┌───────────┐   │
│  │ Queued req.  │  │ Partially    │  │ Over 48h  │  │ Remaining │   │
│  │ 1            │  │ fulfilled: 0 │  │ 0         │  │ 24,000 g  │   │
│  └──────────────┘  └──────────────┘  └───────────┘  └───────────┘   │
│                                                                      │
│  Filters: Kitchen [All ▼]  Status [All ▼]  SKU [Search]  Priority   │
│                                                                      │
│  Approved Dispatch Requests                                          │
│  (FEFO pick guidance shown per request)                              │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Kitchen Dispatch Queue — dispatch-queue.png]
```

**How to dispatch a kitchen request:**

1. The queue shows all GM-approved requests
2. Each request shows the **remaining balance in grams** and **FEFO batch pick guidance** — the system tells you which batches to pick first based on expiry date
3. Click **Dispatch** on a request to record the physical handover to kitchen

---

### 3.4 Inventory Adjustment

**Navigation:** Sidebar → Adjustments

Use this page to correct stock for **spoilage, count variance, or expiry**. Theft adjustments are not available for Inventory Manager — they must be escalated to the GM.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Inventory Adjustment                   [Cancel] [Submit for GM Approval]│
│  Record non-theft stock adjustments.                                 │
│                                                                      │
│  Top Summary                                                         │
│  Page title: Inventory Adjustment    Location: Main Inventory        │
│  Status: Draft                       Approval required: General Manager│
│                                                                      │
│  Adjustment Form                                                     │
│  ⚠ THEFT is intentionally not available for Inventory Manager.       │
│                                                                      │
│  SKU              [Food-safe sanitizer ▼]                            │
│  Batch (optional) [FACTORY-MAIN:aaaa... 12,000 g ▼]                 │
│  Quantity (g)     [1,200                          ]                  │
│  Reason code      [SPOILAGE ▼]                                       │
│  Evidence upload  [Upload file]                                      │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Inventory Adjustment — inventory-adjustment.png]
```

**How to submit an adjustment:**

1. Select the **SKU** to adjust
2. Optionally select the specific **Batch** (preferred for accuracy)
3. Enter the **Quantity in grams** to deduct
4. Choose the **Reason code**: `SPOILAGE`, `COUNT_VARIANCE`, `EXPIRY`, etc.
5. Upload **Evidence** (photo of damaged goods, count sheet, etc.)
6. Click **Submit for GM Approval** — the GM must approve before stock is deducted

> **Note:** The `THEFT` reason code is intentionally hidden from Inventory Manager. Report theft to the General Manager directly.

---

### 3.5 Suppliers & SKUs

**Navigation:** Sidebar → Suppliers / SKUs

These pages let you view and manage the supplier catalogue and SKU master list.

- **Suppliers** — view supplier contact details, payment terms, and linked invoices
- **SKUs** — view all SKUs, their unit of measure (grams), current WAC, and active/inactive status. You can create, edit, and deactivate SKUs from this page.

---

## 4. Kitchen Manager Guide

**Username:** `kitchen`  
**Home Page:** `/dashboard/kitchen` — Kitchen Manager Dashboard

The Kitchen Manager manages ingredient requests, tracks kitchen stock, and monitors production batches.

---

### 4.1 Kitchen Manager Dashboard

When you log in, you land directly on the **Kitchen Manager Dashboard**.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Kitchen Manager Dashboard      [Request queue] [+ New request]      │
│  Daily control surface for Main Kitchen and Spices requests.         │
│                                                                      │
│  ⚠ 3 kitchen items need action before service window                 │
│    Prioritise GM approval follow-up, partial delivery confirmation.  │
│                                                                      │
│  ┌──────────────────┐  ┌─────────────────────────────────────────┐   │
│  │ Pending requests │  │ Approved for dispatch                   │   │
│  │ 0                │  │ 0                                       │   │
│  │ 0 awaiting appr. │  │ Awaiting inventory issue                │   │
│  └──────────────────┘  └─────────────────────────────────────────┘   │
│                                                                      │
│  ┌──────────────────┐  ┌─────────────────────────────────────────┐   │
│  │ Delivery confirm │  │ Request SLA risk                        │   │
│  │ 0                │  │ 3                                       │   │
│  │ Waiting receipt  │  │ Needed within 2 hours                   │   │
│  └──────────────────┘  └─────────────────────────────────────────┘   │
│                                                                      │
│  Active Kitchen Requests                                             │
│  ┌─────────────────┬────────────┬─────┬──────────┬──────────┬───┐   │
│  │ Request         │ Area       │ SKUs│ Requested│ Approved │   │   │
│  ├─────────────────┼────────────┼─────┼──────────┼──────────┼───┤   │
│  │ 29357ad4-cabe.. │Main Kitchen│1 itm│ 24,000 g │ 24,000 g │ > │   │
│  │ 5a2054c6-57d2.. │Main Kitchen│2 itm│ 24,900 g │ 24,900 g │ > │   │
│  └─────────────────┴────────────┴─────┴──────────┴──────────┴───┘   │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Kitchen Manager Dashboard — km-dashboard.png]
```

**What you see:**
- **Pending requests** — requests you submitted that are awaiting GM approval
- **Approved for dispatch** — requests approved by GM, waiting for Inventory to physically send the goods
- **Delivery confirmations** — dispatches waiting for you to confirm physical receipt in the kitchen
- **Request SLA risk** — requests that need to arrive within 2 hours to avoid a service window miss

---

### 4.2 New Kitchen Request

**Navigation:** Sidebar → New Kitchen Request  (or the **+ New request** button on your dashboard)

```
┌──────────────────────────────────────────────────────────────────────┐
│  New Kitchen Request              [Request queue] [+ New request]    │
│  Create a governed ingredient request for Main Kitchen or Spices.    │
│  High-risk or unusual requests go to GM approval.                    │
│                                                                      │
│  📋 Request Details                                                  │
│  All quantities are captured in grams for canonical inventory.       │
│                                                                      │
│  Kitchen area [Main Kitchen ▼]    Station  [Bakery line         ]    │
│  Needed by    [2026-06-07T10:00]  SKU      [CONS-SANITIZER ▼   ]    │
│  Quantity (g) [24,000           ] Priority [High ▼              ]    │
│  Operational reason [Production batch, shortage, menu need...]       │
│                                                                      │
│  🔒 Submission Rules                                                 │
│  ✅ Quantity must be greater than zero (stored in grams)             │
│  ⬜ SKU must be active and requestable by kitchen                    │
│  ⬜ Needed-by must be a future date/time                             │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: New Kitchen Request form — km-new-request.png]
```

**How to submit a kitchen request:**

1. Select the **Kitchen area** (`Main Kitchen` or `Spices`)
2. Enter the **Station** name (e.g., `Bakery line`, `Grill station`)
3. Set the **Needed by** date and time — must be a future date/time
4. Select the **SKU** you need from the dropdown
5. Enter the **Quantity in grams** (e.g., `24000` for 24 kg)
6. Set the **Priority**: `Low`, `Medium`, or `High`
7. Optionally enter an **Operational reason**
8. Click **Submit**

> **What happens next:**
> - The system automatically decides whether the request can go directly to Inventory or needs GM approval based on the SKU risk level and quantity.
> - You can track the status on your dashboard.
> - Once the GM approves and Inventory dispatches, confirm physical receipt on your dashboard.

---

### 4.3 Kitchen Stock

**Navigation:** Sidebar → Kitchen Stock

```
┌──────────────────────────────────────────────────────────────────────┐
│  Kitchen Stock                                           [↻ Refresh] │
│  Current ingredients and produced goods held in kitchen storage.     │
│                                                                      │
│  ┌──────────────────────┐  ┌──────────────────────────────────────┐  │
│  │ SKUs in kitchen      │  │ Low stock                            │  │
│  │ 0                    │  │ 0                                    │  │
│  └──────────────────────┘  └──────────────────────────────────────┘  │
│                                                                      │
│  Current Kitchen Stock                                               │
│  All stock currently held in Main Kitchen and Spices Kitchen.        │
│                                                                      │
│  Kitchen [All Kitchens ▼]                                            │
│                                                                      │
│  Code    Name    Kitchen    Quantity    Level                        │
│  ─────────────────────────────────────────────────────              │
│  No stock found in kitchen locations.                               │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Kitchen Stock page — km-kitchen-stock.png]
```

This page shows everything currently stored in the kitchen. You can filter by kitchen location. The **Quantity** column is always in **grams**.

---

### 4.4 Production Batches (Read View)

**Navigation:** Sidebar → Production Batches

As a Kitchen Manager, you can **view** production batches but cannot create or finalize them (that is the GM's responsibility). This gives you visibility into what is being produced and at what stage.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Production Batches                                                  │
│                                                                      │
│  Recent batches                                                      │
│  ┌────────────────┬───────────┬──────────────────┬──────────┐       │
│  │ Batch          │ Status    │ Planned output   │ Actions  │       │
│  ├────────────────┼───────────┼──────────────────┼──────────┤       │
│  │ 3f9a65a4-209   │ FINALIZED │ 50,000 g         │ Resume   │       │
│  │ 490a7497-11a   │ FINALIZED │ 78,000 g         │ Resume   │       │
│  └────────────────┴───────────┴──────────────────┴──────────┘       │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Production Batches (KM view) — km-production-batches.png]
```

---

### 4.5 Recipes

**Navigation:** Sidebar → Recipes

View the recipe master list including all versions, BOM (Bill of Materials) lines, and visibility status.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Recipes                                           [+ Create recipe] │
│  Manage recipe masters, version history, BOM lines, visibility.      │
│                                                                      │
│  Recipe List                                                         │
│  Open a recipe to inspect its full version history.                  │
│                                                                      │
│  ┌────────────────────────┬───────────┬──────────┬─────────┬──────┐  │
│  │ Name                   │ Category  │ Versions │Visibility│     │  │
│  ├────────────────────────┼───────────┼──────────┼─────────┼──────┤  │
│  │ Beef Kofta Tray        │ Hot Meals │ 1        │ Visible  │ View│  │
│  │ Chicken Biryani Family │ Hot Meals │ 1        │ Visible  │ View│  │
│  └────────────────────────┴───────────┴──────────┴─────────┴──────┘  │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Recipes list — km-recipes.png]
```

Click **View** on any recipe to see its full version history and BOM ingredient lines with quantities in grams.

---

### 4.6 Alerts & Notifications

**Navigation:** Sidebar → Alerts / Notifications

**Alerts** (`/dashboard/inventory/alerts-monitoring`) — operational alerts for stock, expiry, WAC anomalies, and finance issues. You can triage and mark alerts as read.

**Notifications** (`/dashboard/notifications`) — system events affecting your workflows, including production finalization events, approval decisions, and dispatch confirmations.

```
┌──────────────────────────────────────────────────────────────────────┐
│  Notifications                                   [Notification settings]│
│                                                                      │
│  ┌────────────┐  ┌──────────────────┐  ┌───────┐  ┌────────────┐   │
│  │ Unread: 1  │  │ Urgent/critical:0│  │Today:0│  │This week:0 │   │
│  └────────────┘  └──────────────────┘  └───────┘  └────────────┘   │
│                                                                      │
│  Notification feed (1)                                               │
│  ┌──────────────────────────────────────────────────────────────┐   │
│  │ 🔵 Notification  Normal  System  · production.finalized      │   │
│  │    4 days ago  02/06/2026 15:00  9fed6cfb-6fe2-...           │   │
│  └──────────────────────────────────────────────────────────────┘   │
└──────────────────────────────────────────────────────────────────────┘
[Screenshot: Notifications — km-notifications.png]
```

---

## Important Notes for All Users

### All Quantities Are in Grams

The Maharaja Factory OS records **all stock quantities in grams throughout**. There are no kilograms, litres, or other units in the system. When entering quantities:

| If you mean... | Enter... |
|---------------|----------|
| 1 kg | `1000` |
| 12 kg | `12000` |
| 24 kg | `24000` |
| 50 kg | `50000` |

### Language & Theme

Use the buttons at the top-right of the login screen or the top-right of any page to:
- **Toggle language** between English and Arabic (العربية)
- **Toggle theme** between light and dark mode

### Session Expiry

Sessions expire after 8 hours. If you are redirected to the login page mid-work, sign in again — you will be sent to the page you were on (the `?next=` parameter is honoured automatically).

### Getting Help

Contact your system administrator or raise an issue in the internal tracking system.
