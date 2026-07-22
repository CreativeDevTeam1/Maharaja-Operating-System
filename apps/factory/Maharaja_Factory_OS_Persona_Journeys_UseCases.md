
**Maharaja**

**Factory Operating System**

User Journeys, Use Cases & Functional Scenarios

Inventory Manager  ·  Kitchen Manager  ·  General Manager

**Version:** v1.0
**Based On:** Maharaja OS PRD v7.0 — Single Source of Truth
**Status:** Execution-Ready
**Scope:** Factory MVP — Three Operational Personas
**Audience:** Product · UX · Engineering · QA · Stakeholders
**Classification:** Internal — Confidential
This document expands the Maharaja OS PRD v7.0 into a complete behavioral specification for the three factory-facing personas — **Inventory Manager, Kitchen Manager,** and **General Manager.** It documents every realistic user journey, use case, scenario, decision path, and cross-module interaction within the MVP scope, using the exact documentation style, typography, and structure established in the PRD.


# Document Control

## Document Metadata

| **FIELD** | **VALUE** |
|---|---|
| **Document Title** | Maharaja Factory OS — User Journeys, Use Cases & Functional Scenarios |
| **Source of Truth** | Maharaja Factory OS PRD v7.0 (Execution-Ready) |
| **Document Owner** | Product Management |
| **Prepared For** | Product, UX, Engineering, QA, and Stakeholder review |
| **Personas Covered** | Inventory Manager, Kitchen Manager, General Manager |
| **Total Use Cases Documented** | 34 (across three personas) |
| **Total Scenarios Documented** | 75 (across three personas) |
| **Classification** | Internal — Confidential |

## Revision History

| **VERSION** | **DATE** | **AUTHOR** | **SUMMARY OF CHANGES** |
|---|---|---|---|
| **v1.0** | June 2026 | Product Management | Initial release. Full user journeys, detailed use cases, scenario libraries, decision trees, cross-module interaction matrices, business rules, validation rules, edge cases, and acceptance criteria for Inventory Manager, Kitchen Manager, and General Manager, derived from PRD v7.0. |

## How to Use This Document

- **Product Managers** use the Persona Overview and User Journey Map sections to validate scope coverage and prioritization.
- **UX Designers** use the User Journey Maps, Decision Trees, and Scenario Library to design screens, flows, and system feedback moments.
- **Engineers** use the Detailed Use Cases, Business Rules, and Validation Rules sections as the implementation-level behavioral contract.
- **QA Engineers** use the Acceptance Criteria and Exception/Edge Case sections directly as the basis for test case authoring.
- **Stakeholders** use the Persona Overview KPIs and Cross-Module Interactions to understand operational impact and accountability.

# Table of Contents

- [Document Control](#document-control)
  - [Document Metadata](#document-metadata)
  - [Revision History](#revision-history)
  - [How to Use This Document](#how-to-use-this-document)
- [01  Introduction and Purpose](#01--introduction-and-purpose)
  - [Scope of This Document](#scope-of-this-document)
  - [Personas Covered in This Document](#personas-covered-in-this-document)
- [02  Inventory Manager — User Journeys, Use Cases & Scenarios](#02--inventory-manager--user-journeys-use-cases--scenarios)
  - [02.1  Persona Overview](#021--persona-overview)
    - [Responsibilities](#responsibilities)
    - [Permissions](#permissions)
    - [Primary Objectives](#primary-objectives)
    - [Key Performance Indicators (KPIs)](#key-performance-indicators-kpis)
    - [System Boundaries](#system-boundaries)
  - [02.2  User Journey Map](#022--user-journey-map)
    - [Module Dependencies](#module-dependencies)
    - [Approval Flow Touchpoints](#approval-flow-touchpoints)
  - [02.3  Detailed Use Cases](#023--detailed-use-cases)
    - [IM-UC-01  Record Supplier Goods Receipt](#im-uc-01--record-supplier-goods-receipt)
    - [IM-UC-02  Record Inventory Adjustment](#im-uc-02--record-inventory-adjustment)
    - [IM-UC-03  Submit Daily Employee Consumption Record](#im-uc-03--submit-daily-employee-consumption-record)
    - [IM-UC-04  Dispatch Goods to Kitchen (Fulfill Raw Material Request)](#im-uc-04--dispatch-goods-to-kitchen-fulfill-raw-material-request)
    - [IM-UC-05  Dispatch Direct-Distribution Goods to Branch](#im-uc-05--dispatch-direct-distribution-goods-to-branch)
    - [IM-UC-06  Respond to Low-Stock Alert](#im-uc-06--respond-to-low-stock-alert)
    - [IM-UC-07  Respond to Expiry Alert and Dispose of Expired Batch](#im-uc-07--respond-to-expiry-alert-and-dispose-of-expired-batch)
    - [IM-UC-08  Respond to WAC Price-Spike Alert](#im-uc-08--respond-to-wac-price-spike-alert)
    - [IM-UC-09  Submit and Self-Approve Under Governed Self-Approval](#im-uc-09--submit-and-self-approve-under-governed-self-approval)
    - [IM-UC-10  Monitor Real-Time Stock Dashboard](#im-uc-10--monitor-real-time-stock-dashboard)
    - [IM-UC-11  Handle Delivery Variance on Kitchen Dispatch](#im-uc-11--handle-delivery-variance-on-kitchen-dispatch)
  - [02.4  Scenario Library](#024--scenario-library)
  - [02.5  Decision Trees](#025--decision-trees)
    - [Decision Tree — Selecting the Correct Adjustment Reason Code](#decision-tree--selecting-the-correct-adjustment-reason-code)
    - [Decision Tree — Dispatch Approval Path for Outbound Requests](#decision-tree--dispatch-approval-path-for-outbound-requests)
  - [02.6  Cross-Module Interactions](#026--cross-module-interactions)
  - [02.7  Business Rules](#027--business-rules)
  - [02.8  Validation Rules](#028--validation-rules)
  - [02.9  Exception and Edge Cases](#029--exception-and-edge-cases)
  - [02.10  Acceptance Criteria](#0210--acceptance-criteria)
- [03  Kitchen Manager — User Journeys, Use Cases & Scenarios](#03--kitchen-manager--user-journeys-use-cases--scenarios)
  - [03.1  Persona Overview](#031--persona-overview)
    - [Responsibilities](#responsibilities)
    - [Permissions](#permissions)
    - [Primary Objectives](#primary-objectives)
    - [Key Performance Indicators (KPIs)](#key-performance-indicators-kpis)
    - [System Boundaries](#system-boundaries)
  - [03.2  User Journey Map](#032--user-journey-map)
    - [Module Dependencies](#module-dependencies)
    - [Approval Flow Touchpoints](#approval-flow-touchpoints)
  - [03.3  Detailed Use Cases](#033--detailed-use-cases)
    - [KM-UC-01  Submit Raw Material Request](#km-uc-01--submit-raw-material-request)
    - [KM-UC-02  Approve or Reject a Raw Material Request](#km-uc-02--approve-or-reject-a-raw-material-request)
    - [KM-UC-03  Verify Received Delivery and Handle Partial Fulfillment](#km-uc-03--verify-received-delivery-and-handle-partial-fulfillment)
    - [KM-UC-04  Create and Version a Recipe](#km-uc-04--create-and-version-a-recipe)
    - [KM-UC-05  Execute a Multi-Stage Production Batch](#km-uc-05--execute-a-multi-stage-production-batch)
    - [KM-UC-06  Acknowledge BOM Deviation](#km-uc-06--acknowledge-bom-deviation)
    - [KM-UC-07  Submit Kitchen Discrepancy Report](#km-uc-07--submit-kitchen-discrepancy-report)
    - [KM-UC-08  Internal Transfer — Spices Kitchen to Main Kitchen](#km-uc-08--internal-transfer--spices-kitchen-to-main-kitchen)
    - [KM-UC-09  View Kitchen Inventory (Raw and Finished Stock)](#km-uc-09--view-kitchen-inventory-raw-and-finished-stock)
    - [KM-UC-10  Access Recipe Data Within Confidentiality Boundaries](#km-uc-10--access-recipe-data-within-confidentiality-boundaries)
  - [03.4  Scenario Library](#034--scenario-library)
  - [03.5  Decision Trees](#035--decision-trees)
    - [Decision Tree — Handling a Delivered Quantity Shortfall](#decision-tree--handling-a-delivered-quantity-shortfall)
    - [Decision Tree — BOM Deviation Response](#decision-tree--bom-deviation-response)
  - [03.6  Cross-Module Interactions](#036--cross-module-interactions)
  - [03.7  Business Rules](#037--business-rules)
  - [03.8  Validation Rules](#038--validation-rules)
  - [03.9  Exception and Edge Cases](#039--exception-and-edge-cases)
  - [03.10  Acceptance Criteria](#0310--acceptance-criteria)
- [04  General Manager — User Journeys, Use Cases & Scenarios](#04--general-manager--user-journeys-use-cases--scenarios)
  - [04.1  Persona Overview](#041--persona-overview)
    - [Responsibilities](#responsibilities)
    - [Permissions](#permissions)
    - [Primary Objectives](#primary-objectives)
    - [Key Performance Indicators (KPIs)](#key-performance-indicators-kpis)
    - [System Boundaries](#system-boundaries)
  - [04.2  User Journey Map](#042--user-journey-map)
    - [Module Dependencies](#module-dependencies)
    - [Approval Flow Touchpoints](#approval-flow-touchpoints)
  - [04.3  Detailed Use Cases](#043--detailed-use-cases)
    - [GM-UC-01  Approve, Partially Approve, or Reject a Branch POS Request](#gm-uc-01--approve-partially-approve-or-reject-a-branch-pos-request)
    - [GM-UC-02  Approve a Kitchen Raw Material Request (as Alternate Approver)](#gm-uc-02--approve-a-kitchen-raw-material-request-as-alternate-approver)
    - [GM-UC-03  Approve Inventory Adjustment (Including Exclusive THEFT Reason Code)](#gm-uc-03--approve-inventory-adjustment-including-exclusive-theft-reason-code)
    - [GM-UC-04  Approve Employee Consumption Record](#gm-uc-04--approve-employee-consumption-record)
    - [GM-UC-05  Decide on a Kitchen Discrepancy Report](#gm-uc-05--decide-on-a-kitchen-discrepancy-report)
    - [GM-UC-06  Monitor Live Dashboard and Manage the Unified Approval Queue](#gm-uc-06--monitor-live-dashboard-and-manage-the-unified-approval-queue)
    - [GM-UC-07  Respond to Fingerprint Device Failure and Manage Attendance Exceptions](#gm-uc-07--respond-to-fingerprint-device-failure-and-manage-attendance-exceptions)
    - [GM-UC-08  Review the Audit Trail](#gm-uc-08--review-the-audit-trail)
    - [GM-UC-09  Exercise Governed Self-Approval](#gm-uc-09--exercise-governed-self-approval)
    - [GM-UC-10  Cover Inventory Manager Duties When Unavailable](#gm-uc-10--cover-inventory-manager-duties-when-unavailable)
    - [GM-UC-11  Manage SLA Escalations Across All Request Types](#gm-uc-11--manage-sla-escalations-across-all-request-types)
    - [GM-UC-12  Approve Internal Kitchen-to-Kitchen Transfer](#gm-uc-12--approve-internal-kitchen-to-kitchen-transfer)
  - [04.4  Scenario Library](#044--scenario-library)
  - [04.5  Decision Trees](#045--decision-trees)
    - [Decision Tree — Branch POS Request Approval Decision](#decision-tree--branch-pos-request-approval-decision)
    - [Decision Tree — Inventory Adjustment Reason Code Authority](#decision-tree--inventory-adjustment-reason-code-authority)
  - [04.6  Cross-Module Interactions](#046--cross-module-interactions)
  - [04.7  Business Rules](#047--business-rules)
  - [04.8  Validation Rules](#048--validation-rules)
  - [04.9  Exception and Edge Cases](#049--exception-and-edge-cases)
  - [04.10  Acceptance Criteria](#0410--acceptance-criteria)
- [05  Appendix — Cross-Persona Interaction Summary](#05--appendix--cross-persona-interaction-summary)
  - [5.1  Hand-Off Matrix](#51--hand-off-matrix)
  - [5.2  Shared System Constants](#52--shared-system-constants)
  - [5.3  Absolute System Boundaries (All Personas)](#53--absolute-system-boundaries-all-personas)
  - [Document Control — Closing Summary](#document-control--closing-summary)


# 01  Introduction and Purpose

This document is the behavioral companion to the **Maharaja Factory OS PRD v7.0**, which remains the single source of truth for system architecture, data model, and functional requirements. Where the PRD defines *what* the system does, this document defines *how each persona experiences and executes* that system, end to end.

## Scope of This Document

- Full user journey maps from login to task completion for each of the three personas.
- Detailed use cases for every feature each persona can access within the MVP, including main flow, alternative flows, exception flows, business rules, and validation rules.
- A comprehensive scenario library covering happy paths, error handling, approval/rejection paths, shortages, overstock, adjustments, production delays, recipe modifications, wastage, reconciliation, transfers, audit situations, shift changes, emergency overrides, offline/interrupted workflows, concurrency, permission restrictions, invalid data, and recovery.
- Decision trees for every point where a persona must choose between multiple actions or approval paths.
- Cross-module interaction matrices showing how each persona's actions ripple across Inventory, Kitchen Production, Recipes, Finance, Audit, and Notifications.
- Consolidated business rules, validation rules, exception/edge cases, and Given/When/Then acceptance criteria to support QA test-case authoring directly.
> **Source of truth note**
> •  Every workflow, state, role restriction, and business rule documented in this specification is derived directly from Maharaja OS PRD v7.0. Where the PRD is explicit, this document expands it into behavioral detail. Where the PRD is silent on an operational edge case (e.g., purchase requisitions, overstock alerts, recipe deletion), this document states that explicitly as an MVP scope boundary rather than inventing new system behavior.
## Personas Covered in This Document

| **PERSONA** | **PRIMARY LOCATION / SCOPE** | **CHAPTER** |
|---|---|---|
| **Inventory Manager** | Main Inventory (WAREHOUSE Location) | Chapter 02 |
| **Kitchen Manager** | Main Kitchen or Spices Kitchen (KITCHEN Location, per instance) | Chapter 03 |
| **General Manager** | Administration — factory-wide oversight and approval authority | Chapter 04 |


# 02  Inventory Manager — User Journeys, Use Cases & Scenarios

The Inventory Manager owns the Main Inventory (WAREHOUSE Location) end to end: every gram of stock that enters the factory from a supplier, every gram issued to a kitchen or branch, every adjustment, and every employee consumption record passes through this role. This chapter documents every realistic workflow the Inventory Manager performs inside the MVP, derived directly from PRD v7 §04 (Main Inventory), §07 (Request State Machine), and §09 (Functional Requirements — INV series).

## 02.1  Persona Overview

### Responsibilities

- Record every supplier goods receipt: SKU, quantity in grams, unit price per gram, expiry date, invoice type, and mandatory invoice document upload.
- Maintain accurate real-time stock levels per SKU at the Main Inventory Location, including WAC recalculation on every receipt.
- Process outbound issuance requests from Kitchens (Main Kitchen, Spices Kitchen) and dispatch direct-distribution goods to Branches.
- Select and dispatch stock using FEFO (First-Expiry-First-Out) logic on every outbound movement.
- Record inventory adjustments for SPOILAGE, COUNT_VARIANCE, EXPIRY, and OTHER reason codes (THEFT is General Manager–exclusive).
- Submit daily employee consumption records under the EMPLOYEE_CONSUMPTION classification.
- Assign goods classification (PRODUCTION, DIRECT_DISTRIBUTION, EMPLOYEE_CONSUMPTION, INTERNAL_TRANSFER) at transaction time for every movement.
- Respond to low-stock alerts (5,000 g / 5 KG threshold), expiry alerts (7-day window), and WAC price-spike alerts (15% threshold vs. 30-day average).
- Cover approval duties only when explicitly delegated; the General Manager covers Inventory Manager duties when this role is unavailable.
### Permissions

| **CAPABILITY** | **ACCESS LEVEL** |
|---|---|
| **Goods receipt (create InventoryBatch)** | Full — Inventory Manager exclusive at the point of entry |
| **Stock adjustment — SPOILAGE / COUNT_VARIANCE / EXPIRY / OTHER** | Full — submit and self-approve when operationally required |
| **Stock adjustment — THEFT reason code** | **No access.** Exclusive to General Manager. |
| **Employee consumption record** | Full — submit only; General Manager approves |
| **Kitchen / branch request dispatch** | Full — dispatch quantity entry after approval |
| **Kitchen raw material request approval** | Conditional — may approve when acting as delegated approver alongside GM/Kitchen Manager |
| **Recipe data (BOM, yield, cooking loss)** | **No access.** Restricted to Kitchen Manager and GM only |
| **Financial documents (PurchaseInvoice, TransferVoucher)** | View — read access to documents this role generates |
| **Audit trail** | View — scoped to own actions and Main Inventory movements |

### Primary Objectives

- Zero stockouts on high-velocity SKUs through proactive response to low-stock alerts.
- Minimize wastage and expiry write-offs through disciplined FEFO dispatch and timely expiry-alert response.
- Maintain WAC accuracy to four decimal places on every SKU at all times.
- Achieve full idempotency compliance — zero duplicate receipts or duplicate adjustments.
- Meet the approval and dispatch SLA windows defined for kitchen and branch requests.
### Key Performance Indicators (KPIs)

| **KPI** | **TARGET / MEASUREMENT** |
|---|---|
| **Goods receipt processing time** | < 15 minutes from physical delivery to system entry |
| **Stock accuracy (system vs. physical count)** | ≥ 98% at every COUNT_VARIANCE reconciliation |
| **Expiry write-off rate** | < 2% of total inventory value per month |
| **Low-stock alert response time** | < 4 hours from alert to reorder action |
| **Dispatch fulfillment SLA compliance** | ≥ 95% of kitchen/branch requests dispatched within approved SLA window |
| **WAC price-spike investigation rate** | 100% of spike alerts reviewed within 24 hours |

### System Boundaries

- The Inventory Manager operates exclusively within the Main Inventory (WAREHOUSE) Location. Kitchen-side stock (Main Kitchen, Spices Kitchen) is outside this role's direct write access — visible only through dispatch and delivery records.
- The Inventory Manager cannot approve Branch POS requests — that approval belongs to the General Manager only.
- The Inventory Manager cannot access recipe data (BOM, cooking loss factors, yield percentages) under any condition — this is encrypted and restricted to Kitchen Manager and GM.
- The Inventory Manager cannot use the THEFT reason code on any adjustment — attempting to do so is rejected by the system at the API layer.
- The Inventory Manager does not interact with the Financial Department ERP directly — all financial documents are pushed automatically; this role only creates the source transactions.
- There is no formal purchase-requisition workflow in the MVP. The Inventory Manager records receipts against supplier deliveries as they physically arrive — there is no internal purchase order or PO-matching step.

## 02.2  User Journey Map

The Inventory Manager's day centers on two inbound-outbound loops: supplier deliveries flowing in, and kitchen/branch requests flowing out. The journey below traces a full operational day from login to end-of-day reconciliation, showing every decision point, system feedback moment, and cross-module dependency.

| **STEP** | **ACTION** | **SYSTEM FEEDBACK / NOTIFICATION** |
|---|---|---|
| **01** | Log in to the factory system. Dashboard loads with real-time KPIs (via SignalR push): current stock value, pending approval queue, active low-stock/expiry/WAC-spike alerts. | Dashboard renders within 2 seconds. Any overnight alerts appear immediately in the notification center. |
| **02** | Review the notification center for overnight events: expiry alerts, low-stock alerts, delivery-variance flags from the previous day. | Notifications grouped by priority (Urgent / Normal). Each notification links directly to the affected SKU or request. |
| **03** | A supplier delivery physically arrives. Inventory Manager opens Goods Receipt and enters SKU, quantity (g), unit price (EGP/g), expiry date, invoice type, and uploads the invoice document. Idempotency key auto-generated by client. | System validates all mandatory fields. On save: InventoryBatch created, WAC recalculated, PurchaseInvoice created with AP hooks, pushed to Financial Department. Confirmation toast + updated stock figure shown immediately. |
| **04** | Inventory Manager checks the Approval Queue for pending Kitchen raw material requests routed for Inventory Manager dispatch (post-approval). | Queue shows request type, submitter, SLA countdown color-coded (green/amber/red), deficiency status per line. |
| **05** | For an approved Kitchen request: Inventory Manager physically picks stock using system-suggested FEFO batch order, then records dispatched quantity. | System deducts stock via FEFO, captures WAC at movement, generates StockMovement + TransferVoucher, pushes to Financial Department. Kitchen Manager notified of dispatch. |
| **06** | Inventory Manager monitors delivery confirmation from the Kitchen Manager (received_qty vs. dispatched_qty). | If quantities match: request closes as FULFILLED. If short: PARTIALLY_FULFILLED with cumulative tracking. Variance auto-flagged if applicable. |
| **07** | A low-stock alert fires mid-day for a SKU at 5,000 g. Inventory Manager reviews and takes reorder action (contacts supplier outside system, prepares for next goods receipt). | Alert remains active in the notification center until resolved by a new goods receipt raising stock above threshold. |
| **08** | End of shift: Inventory Manager records daily Employee Consumption — SKU and quantity per employee under EMPLOYEE_CONSUMPTION classification. | Record submitted; routed to General Manager for approval. Stock not deducted until GM approves. |
| **09** | If a physical stock count reveals a discrepancy: Inventory Manager records a COUNT_VARIANCE adjustment with evidence upload. | System calculates cost impact at current WAC. Routed to General Manager for approval before stock is deducted. |
| **10** | Inventory Manager reviews the day's AuditLog entries for their own actions before logging out. | AuditLog shows every action with before/after JSON, timestamp, and self-approval flags where applicable. |

### Module Dependencies

- **Kitchen Operations module:** every dispatch to a kitchen depends on an approved KitchenRequest; dispatch quantity feeds back into KIT-009 delivery reconciliation.
- **Branch Requests module:** direct-distribution dispatches depend on GM approval of the branch request before the Inventory Manager can act.
- **Administration module:** all adjustments and employee consumption records require General Manager approval before stock impact is finalized.
- **Financial Department (external):** every receipt and dispatch automatically generates PurchaseInvoice or TransferVoucher records pushed outward.
### Approval Flow Touchpoints

- Goods receipt: **no approval required** — direct entry by Inventory Manager creates the batch immediately.
- Inventory adjustment: **General Manager approval required** before stock is deducted (or governed self-approval, fully audit-logged).
- Employee consumption: **General Manager approval required** before stock is deducted.
- Kitchen/branch request dispatch: occurs only **after** GM or Kitchen Manager approval of the originating request.

## 02.3  Detailed Use Cases

### IM-UC-01  Record Supplier Goods Receipt

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Create an accurate, auditable inventory batch record the moment a supplier delivery arrives, with correct WAC recalculation and automatic financial document generation. |
| **Actors** | Inventory Manager (primary); System (WAC engine, Financial push); Financial Department (recipient, external) |
| **Preconditions** | Supplier exists in the bilingual supplier master list. SKU exists with a defined base unit (grams). Inventory Manager is authenticated. |
| **Trigger** | A physical supplier delivery arrives at the Main Inventory dock. |
| **Main Success Flow** | 1. Inventory Manager opens Goods Receipt form.<br>2. Selects supplier from master list.<br>3. Selects SKU.<br>4. Enters quantity in grams.<br>5. Enters unit price (EGP per gram).<br>6. Enters expiry date (mandatory if SKU is perishable).<br>7. Selects invoice type (cash with/without tax, postponed with/without tax).<br>8. If postponed: enters payment terms.<br>9. Uploads invoice document — mandatory.<br>10. System auto-generates idempotency key.<br>11. Inventory Manager submits.<br>12. System creates InventoryBatch, recalculates WAC, updates stock, creates PurchaseInvoice with AP hooks, pushes to Financial Department. |
| **Alternative Flows** | A. SKU is non-perishable — expiry_date optional.<br>B. Invoice type is cash — payment terms hidden; payment_status set to PAID immediately.<br>C. Delivery is partial vs. informal agreement — Inventory Manager records only quantity physically received; no PO-matching exists in this MVP. |
| **Exception Flows** | E1. Mandatory invoice document not uploaded — system blocks submission.<br>E2. Duplicate submission (same idempotency key within 24h) — system returns original result.<br>E3. Expiry date entered in the past — system blocks.<br>E4. Unit price entered as zero or negative — system blocks submission. |
| **Postconditions** | InventoryBatch created and available for FEFO selection. SKU WAC updated to four decimal places. PurchaseInvoice created and pushed. Dashboard reflects new quantity in real time. |
| **Business Rules** | WAC recalculates using: (existing stock value + new receipt value) / (existing stock qty + new receipt qty). All quantities stored exclusively in grams. |
| **Validation Rules** | Quantity must be positive. Unit price must be positive. Expiry date, if provided, must be future-dated. Invoice document mandatory. Idempotency key mandatory. |
| **Required Permissions** | Inventory Manager: full create access. General Manager: view access. No approval step required. |
| **Related Modules** | Main Inventory (InventoryBatch, StockMovement), Financial Department (PurchaseInvoice push), Administration (dashboard KPI), Audit Log. |


### IM-UC-02  Record Inventory Adjustment

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Accurately reflect stock loss, damage, spoilage, expiry, or count discrepancy in the system with full evidence and cost-impact calculation, routed for GM approval. |
| **Actors** | Inventory Manager (submitter); General Manager (approver); System (cost calculation engine) |
| **Preconditions** | SKU exists with current stock > 0. If batch-specific, the InventoryBatch must exist and be active. |
| **Trigger** | A physical count reveals a discrepancy, or stock is found spoiled, damaged, or expired without having been auto-flagged. |
| **Main Success Flow** | 1. Inventory Manager opens Inventory Adjustment form.<br>2. Selects SKU and, if applicable, the specific batch.<br>3. Enters adjustment quantity in grams.<br>4. Selects reason code: SPOILAGE, COUNT_VARIANCE, EXPIRY, or OTHER.<br>5. Uploads evidence.<br>6. System auto-generates idempotency key.<br>7. System calculates cost impact at current WAC (or batch-specific cost).<br>8. Inventory Manager submits for approval.<br>9. General Manager reviews and approves.<br>10. System deducts stock, recalculates WAC if needed, creates StockMovement (ADJUSTMENT), generates TransferVoucher, pushes to Financial Department. |
| **Alternative Flows** | A. Inventory Manager acts under governed self-approval (operationally required) — may submit and approve; system flags is_self_approval=true.<br>B. Batch-specific adjustment — cost impact uses that batch's wac_at_receipt. |
| **Exception Flows** | E1. Inventory Manager attempts to select THEFT — system blocks at form and API layer.<br>E2. Adjustment quantity exceeds current available stock — system blocks.<br>E3. Evidence missing — system blocks submission.<br>E4. GM rejects — request returns with mandatory reason; no stock impact. |
| **Postconditions** | Stock deducted only after approval. StockMovement and TransferVoucher created. AuditLog entry with before/after state and self-approval flag if applicable. |
| **Business Rules** | THEFT reason code is exclusively available to the General Manager. Evidence upload mandatory for every adjustment. Cost impact always calculated before approval. |
| **Validation Rules** | Adjustment quantity must be positive and not exceed current available stock. Reason code mandatory (one of four IM-accessible codes). Evidence mandatory. |
| **Required Permissions** | Inventory Manager: submit (and self-approve under governed conditions). General Manager: approve/reject; exclusive THEFT access. |
| **Related Modules** | Main Inventory, Administration (approval queue), Financial Department, Audit Log (is_self_approval flag). |


### IM-UC-03  Submit Daily Employee Consumption Record

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Accurately record factory staff meal and supply consumption under the correct classification, ensuring COGS accuracy and preventing unrecorded stock loss. |
| **Actors** | Inventory Manager (submitter); General Manager (approver) |
| **Preconditions** | SKU exists and has EMPLOYEE_CONSUMPTION as a permitted classification. Sufficient stock is available. |
| **Trigger** | End of shift, or a scheduled daily consumption recording task. |
| **Main Success Flow** | 1. Inventory Manager opens Employee Consumption form.<br>2. Selects SKU.<br>3. Enters quantity in grams.<br>4. Classification auto-set to EMPLOYEE_CONSUMPTION.<br>5. System auto-generates idempotency key.<br>6. Inventory Manager submits.<br>7. General Manager approves.<br>8. System deducts stock at WAC using FEFO, creates StockMovement, generates TransferVoucher, pushes to Financial Department. |
| **Alternative Flows** | A. Multiple SKUs consumed — one record per SKU line within the same submission session. |
| **Exception Flows** | E1. Requested quantity exceeds available stock — system blocks.<br>E2. GM does not act within 24 hours — urgent escalation fires.<br>E3. Duplicate same-day submission — system flags as a warning, not blocked. |
| **Postconditions** | Stock deducted post-approval only. StockMovement and TransferVoucher created. |
| **Business Rules** | Employee consumption is an authorized daily record, not self-service — only Inventory Manager submits, only General Manager approves. |
| **Validation Rules** | Quantity must be positive and within available stock. SKU must have EMPLOYEE_CONSUMPTION among permitted classifications. |
| **Required Permissions** | Inventory Manager: submit only. General Manager: approve only. Neither may self-approve this transaction type. |
| **Related Modules** | Main Inventory, Administration (24h SLA), Financial Department, Audit Log. |


### IM-UC-04  Dispatch Goods to Kitchen (Fulfill Raw Material Request)

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Physically transfer approved raw material quantities from Main Inventory to a Kitchen, using FEFO selection, and record the dispatch accurately. |
| **Actors** | Inventory Manager (dispatcher); Kitchen Manager (recipient/verifier); System (FEFO engine) |
| **Preconditions** | KitchenRequest exists in APPROVED or PARTIAL state. Requested SKUs have available stock. |
| **Trigger** | A Kitchen raw material request transitions to APPROVED or PARTIAL state. |
| **Main Success Flow** | 1. Inventory Manager opens the approved request from the dispatch queue.<br>2. System shows FEFO-suggested batch picking order per SKU line.<br>3. Inventory Manager picks stock and enters dispatched_qty in grams.<br>4. System deducts stock via FEFO, captures WAC at movement.<br>5. StockMovement and TransferVoucher generated per line; pushed to Financial Department.<br>6. Request transitions to DISPATCHED.<br>7. Kitchen Manager notified to verify receipt. |
| **Alternative Flows** | A. Approved quantity partially available at dispatch time — system re-verifies and alerts before proceeding with reduced quantity. |
| **Exception Flows** | E1. All available batches expired at picking time — line marked DEFICIENT.<br>E2. Kitchen Manager does not confirm receipt within 48 hours — delivery failure alert fires to GM and Kitchen Manager.<br>E3. Dispatched quantity exceeds approved quantity — system blocks. |
| **Postconditions** | Request state = DISPATCHED. Stock deducted. TransferVoucher pushed. Delivery reconciliation initiated. |
| **Business Rules** | FEFO is system-enforced at the point of stock selection. |
| **Validation Rules** | Dispatched quantity must be positive and cannot exceed approved quantity for that line. Idempotency key required. |
| **Required Permissions** | Inventory Manager: full dispatch access for warehouse-sourced lines. Kitchen Manager: receipt verification only. |
| **Related Modules** | Main Inventory (FEFO engine), Kitchen Operations (state transition), Financial Department, Audit Log. |


### IM-UC-05  Dispatch Direct-Distribution Goods to Branch

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Fulfill the warehouse-sourced portion of an approved Branch POS request, ensuring correct classification and FEFO-based dispatch. |
| **Actors** | Inventory Manager (dispatcher); Branch POS (recipient); General Manager (prior approver) |
| **Preconditions** | BranchRequest exists with at least one line classified DIRECT_DISTRIBUTION, routed to Main Inventory, in APPROVED or PARTIAL state. |
| **Trigger** | GM approves a Branch POS request containing direct-distribution items. |
| **Main Success Flow** | 1. Inventory Manager opens the approved branch request dispatch queue.<br>2. For each DIRECT_DISTRIBUTION line, system suggests FEFO batch order.<br>3. Inventory Manager enters dispatched_qty in grams.<br>4. System deducts stock, generates StockMovement + TransferVoucher at WAC.<br>5. Goods physically shipped.<br>6. Branch confirms receipt (received_qty).<br>7. System reconciles: match → closes; mismatch → DISCREPANCY with DELIVERY_VARIANCE StockMovement. |
| **Alternative Flows** | A. Request mixes DIRECT_DISTRIBUTION with kitchen-sourced lines — Inventory Manager handles only the direct-distribution lines. |
| **Exception Flows** | E1. Received quantity differs from dispatched — DELIVERY_VARIANCE StockMovement created automatically; GM notified.<br>E2. Branch does not confirm receipt — no automatic escalation in MVP; request remains DISPATCHED. |
| **Postconditions** | Stock deducted at Main Inventory. TransferVoucher pushed. Branch request line reconciled or flagged DISCREPANCY. |
| **Business Rules** | Only SKUs with DIRECT_DISTRIBUTION as a permitted classification may be dispatched via this flow. |
| **Validation Rules** | Dispatched quantity must not exceed approved quantity. |
| **Required Permissions** | Inventory Manager: dispatch access for direct-distribution lines only. General Manager: sole approver. |
| **Related Modules** | Main Inventory, Branch Requests, Financial Department, Audit Log. |


### IM-UC-06  Respond to Low-Stock Alert

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Prevent stockouts by acting on the automated 5,000 g threshold alert before a SKU is fully depleted. |
| **Actors** | Inventory Manager (primary responder); General Manager (co-recipient); System (alert engine) |
| **Preconditions** | SKU stock has dropped to or below 5,000 g following an outbound movement. |
| **Trigger** | Any outbound StockMovement that brings a SKU's stock to ≤ 5,000 g. |
| **Main Success Flow** | 1. System detects post-movement stock ≤ 5,000 g.<br>2. Priority notification sent to Inventory Manager and General Manager.<br>3. Inventory Manager reviews the alert.<br>4. Inventory Manager initiates supplier reorder outside the system.<br>5. New delivery arrives — goods receipt recorded (IM-UC-01), raising stock above threshold.<br>6. Alert auto-clears. |
| **Alternative Flows** | A. SKU is genuinely low-velocity — no dismiss/snooze mechanism exists; alert remains visible until replenished. |
| **Exception Flows** | E1. Stock continues dropping without replenishment — no additional escalation tier beyond the initial notification. |
| **Postconditions** | Alert remains active until resolved by a qualifying goods receipt. |
| **Business Rules** | Threshold is fixed at 5,000 g system-wide; not configurable per-SKU in the MVP. |
| **Validation Rules** | Not applicable — system-generated alert. |
| **Required Permissions** | Inventory Manager and General Manager: both receive the alert. |
| **Related Modules** | Main Inventory (threshold engine), Administration, Notifications. |


### IM-UC-07  Respond to Expiry Alert and Dispose of Expired Batch

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Prevent expired stock from being available for FEFO selection and formally dispose of it through the adjustment workflow. |
| **Actors** | Inventory Manager (responder); General Manager (approver of resulting adjustment) |
| **Preconditions** | An InventoryBatch has an expiry_date within the configured alert window (default 7 days) or has already passed expiry. |
| **Trigger** | Daily scheduled job scans all active batches for approaching or passed expiry dates. |
| **Main Success Flow** | 1. Daily job identifies batches within the 7-day window.<br>2. Alert sent to Inventory Manager and General Manager.<br>3. Batches fully past expiry_date are auto-flagged EXPIRED and excluded from FEFO immediately.<br>4. Inventory Manager prioritizes near-expiry stock for dispatch where usable.<br>5. For stock that expired unused, Inventory Manager records an EXPIRY adjustment with evidence.<br>6. General Manager approves; stock formally removed from inventory value. |
| **Alternative Flows** | A. Near-expiry stock fully consumed via normal FEFO-prioritized dispatch — no adjustment needed. |
| **Exception Flows** | E1. Expired batch inadvertently selected for dispatch — prevented at the FEFO engine level (hard-excluded).<br>E2. Alert window changed by System Administrator — recalculates on next daily job run. |
| **Postconditions** | Expired batches excluded automatically at expiry. Formal disposal requires an approved EXPIRY adjustment. |
| **Business Rules** | Auto-flagging to EXPIRED happens automatically and immediately. Formal write-off requires the adjustment workflow. |
| **Validation Rules** | Adjustment quantity for EXPIRY cannot exceed remaining quantity of the specific expired batch. |
| **Required Permissions** | Inventory Manager: submit EXPIRY adjustment. General Manager: approve. |
| **Related Modules** | Main Inventory (expiry engine, FEFO exclusion), Administration, Financial Department, Audit Log. |


### IM-UC-08  Respond to WAC Price-Spike Alert

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Investigate and validate unusually large cost increases at the point of goods receipt to catch data-entry errors or genuine supplier price changes early. |
| **Actors** | Inventory Manager (responder); General Manager (co-recipient) |
| **Preconditions** | A goods receipt has just been recorded (IM-UC-01) and WAC has been recalculated. |
| **Trigger** | New receipt increases SKU WAC by more than 15% (configurable) above its 30-day average. |
| **Main Success Flow** | 1. System detects the spike immediately after recalculation.<br>2. Alert sent to Inventory Manager and General Manager showing old WAC, new WAC, and percentage change.<br>3. Inventory Manager reviews the triggering receipt for data-entry accuracy.<br>4. If incorrectly entered, no in-place correction exists for a saved batch — Inventory Manager coordinates with GM on next steps.<br>5. If genuine, no further action required. |
| **Alternative Flows** | A. Threshold percentage adjusted by System Administrator for a specific operating context. |
| **Exception Flows** | E1. Data-entry error confirmed — resolution requires an OTHER-classified adjustment approved by General Manager. |
| **Postconditions** | Alert logged and visible for GM review. No automatic correction — monitoring alert only. |
| **Business Rules** | 15% threshold and 30-day averaging window are both configurable system parameters. |
| **Validation Rules** | Not applicable — system-generated alert. |
| **Required Permissions** | Inventory Manager and General Manager: both receive the alert. |
| **Related Modules** | Main Inventory (WAC engine), Administration. |


### IM-UC-09  Submit and Self-Approve Under Governed Self-Approval

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Allow the Inventory Manager to keep operations moving when the General Manager is genuinely unavailable, while preserving full accountability through mandatory audit flagging. |
| **Actors** | Inventory Manager (submitter and approver in this scenario) |
| **Preconditions** | Inventory Manager holds both submit and approve permission for the transaction type. GM is genuinely unavailable. |
| **Trigger** | A time-sensitive transaction cannot wait for General Manager action. |
| **Main Success Flow** | 1. Inventory Manager submits the transaction normally.<br>2. Because operational conditions require it, the Inventory Manager also performs the approval action.<br>3. System detects submitter_id == approver_id and sets is_self_approval = true.<br>4. Full before/after state JSON is captured regardless of self-approval status.<br>5. Transaction completes exactly as under normal two-party approval. |
| **Alternative Flows** | A. General Manager reviews the self-approved transaction retroactively via the audit trail. |
| **Exception Flows** | E1. Self-approval attempted on a transaction type the Inventory Manager does not hold approve permission for (e.g., employee consumption, which is GM-exclusive) — system blocks. |
| **Postconditions** | AuditLog entry permanently flagged is_self_approval = true, fully searchable by the General Manager. |
| **Business Rules** | Self-approval is never silent — always explicitly flagged with full before/after state. |
| **Validation Rules** | System validates the acting user holds both submit and approve permission before allowing self-approval to complete. |
| **Required Permissions** | Inventory Manager: governed self-approval only for transaction types where this role explicitly holds approve permission. |
| **Related Modules** | Administration (approval queue), Audit Log. |


### IM-UC-10  Monitor Real-Time Stock Dashboard

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Maintain continuous situational awareness of inventory value, active batches, and pending actions without manual refresh. |
| **Actors** | Inventory Manager (viewer) |
| **Preconditions** | Inventory Manager is authenticated with an active session. |
| **Trigger** | Inventory Manager navigates to or remains on the dashboard view. |
| **Main Success Flow** | 1. Dashboard loads current inventory value, pending approvals relevant to this role, active batch count, active alerts.<br>2. System pushes real-time updates via SignalR as movements, receipts, or alerts occur.<br>3. Inventory Manager clicks any KPI card to drill down. |
| **Alternative Flows** | A. Network interruption — SignalR connection drops; dashboard falls back to last-known state until reconnected. |
| **Exception Flows** | E1. SignalR fails to reconnect automatically — manual page refresh required. |
| **Postconditions** | Dashboard remains current with live data for the session duration. |
| **Business Rules** | Real-time push covers dashboard KPIs, stock counts, and notification center updates. Audit log is pull-only, never pushed. |
| **Validation Rules** | Not applicable — read-only view. |
| **Required Permissions** | Inventory Manager: full dashboard view scoped to Main Inventory plus relevant cross-module summaries. |
| **Related Modules** | Administration (dashboard), Main Inventory, Notifications. |


### IM-UC-11  Handle Delivery Variance on Kitchen Dispatch

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Accurately capture and report the difference between dispatched and received quantities so the discrepancy is financially and operationally traceable. |
| **Actors** | Inventory Manager (dispatcher); Kitchen Manager (receiver, reports variance); System |
| **Preconditions** | A dispatch has occurred (IM-UC-04) and the Kitchen Manager has recorded a received_qty that differs from dispatched_qty. |
| **Trigger** | Kitchen Manager confirms receipt with received_qty ≠ dispatched_qty. |
| **Main Success Flow** | 1. Kitchen Manager records received_qty upon physical verification.<br>2. System compares against dispatched_qty.<br>3. If different, system automatically creates a variance record and a DELIVERY_VARIANCE StockMovement.<br>4. Variance pushed to Financial Department.<br>5. Inventory Manager notified for investigation. |
| **Alternative Flows** | A. Variance is due to spillage/breakage in transit — documented informally; no separate transit-loss workflow exists. |
| **Exception Flows** | E1. Variance exceeds a materially significant amount — no automatic escalation threshold beyond dashboard/audit visibility.<br>E2. Kitchen Manager disputes the dispatched_qty — resolved operationally; the StockMovement record is immutable and serves as the reference point. |
| **Postconditions** | DELIVERY_VARIANCE StockMovement recorded and immutable. |
| **Business Rules** | Every delivery records both dispatched_qty and received_qty as distinct fields. |
| **Validation Rules** | received_qty must be a non-negative number; not capped relative to dispatched_qty. |
| **Required Permissions** | Kitchen Manager: records received_qty. Inventory Manager: views variance, cannot alter the original dispatch record. |
| **Related Modules** | Kitchen Operations, Main Inventory, Financial Department, Audit Log. |


## 02.4  Scenario Library

The following table enumerates every realistic operational scenario for this persona, including happy paths, error handling, approval/rejection paths, and irregular operating conditions.

| **ID** | **CATEGORY** | **SCENARIO → SYSTEM BEHAVIOR** |
|---|---|---|
| **IM-SC-01** | Happy Path | **Standard goods receipt.** Supplier delivers on schedule; Inventory Manager records receipt within 15 minutes; WAC recalculates cleanly; no alerts triggered. |
| **IM-SC-02** | Happy Path | **Full-quantity kitchen dispatch.** Kitchen request approved; Inventory Manager dispatches exact approved quantity; Kitchen Manager confirms match; request closes FULFILLED. |
| **IM-SC-03** | Error Handling | **Missing invoice document on receipt.** Inventory Manager attempts to submit without the mandatory upload; system blocks with inline validation; no batch created. |
| **IM-SC-04** | Error Handling | **Duplicate receipt submission (network retry).** Client resubmits due to a network timeout; server recognizes the idempotency key and returns the original result without a duplicate batch. |
| **IM-SC-05** | Approval/Rejection | **GM rejects a SPOILAGE adjustment.** Inventory Manager submits adjustment; GM rejects with mandatory reason (insufficient evidence); adjustment returns; no stock impact. |
| **IM-SC-06** | Approval/Rejection | **Governed self-approval used during GM absence.** GM off-site; Inventory Manager submits and self-approves a routine adjustment; is_self_approval flag set; GM reviews retroactively via audit trail. |
| **IM-SC-07** | Inventory Shortage | **Kitchen request marked DEFICIENT.** Kitchen Manager requests 10,000 g with only 6,000 g unexpired stock; line marked DEFICIENT; approver must approve partial, reject, or wait. |
| **IM-SC-08** | Inventory Shortage | **Stock depletes between check and approval.** AVAILABLE at submission; a competing dispatch reduces stock before approval; system re-verifies and alerts the approver. |
| **IM-SC-09** | Overstock | **Bulk discount receipt lowers WAC.** Supplier offers volume discount lowering unit price — WAC decreases, not increases, so no spike alert fires. |
| **IM-SC-10** | Overstock | **Large receipt pushes stock well above typical levels.** No overstock ceiling alert exists in the MVP; Inventory Manager monitors visually via the dashboard. |
| **IM-SC-11** | Stock Adjustment | **COUNT_VARIANCE from cycle count.** Physical count finds 200 g less than system records; COUNT_VARIANCE adjustment submitted with count-sheet evidence; GM approves. |
| **IM-SC-12** | Stock Adjustment | **OTHER reason code for uncategorized loss.** Stock damaged by refrigeration failure, not cleanly SPOILAGE; Inventory Manager uses OTHER with detailed description and evidence. |
| **IM-SC-13** | Production Delay (upstream) | **Dispatch delayed beyond SLA blocks kitchen production.** Inventory Manager short-staffed; dispatch delayed beyond 2-hour SLA; escalation fires every 30 minutes to GM and Kitchen Manager. |
| **IM-SC-14** | Wastage Recording | **Near-expiry batch not used in time.** 7-day expiry alert issued; stock not prioritized; batch passes expiry, auto-flagged EXPIRED; EXPIRY adjustment recorded. |
| **IM-SC-15** | Inventory Reconciliation | **End-of-month full stock count.** Full physical count across all SKUs; multiple COUNT_VARIANCE adjustments submitted; each routed through GM approval individually. |
| **IM-SC-16** | Transfer Request (Kitchen-Originated) | **Kitchen Manager submits raw material request mid-production.** Kitchen Manager discovers more ingredient is needed mid-batch; submits a new request treated as standard. |
| **IM-SC-17** | Purchase Request (Out-of-Scope Clarification) | **Inventory Manager needs to reorder a depleted SKU.** No purchase-requisition module exists in the MVP; Inventory Manager contacts supplier outside the system and records the eventual delivery as a standard receipt. |
| **IM-SC-18** | Audit Situation | **External auditor requests movement history for a SKU over 90 days.** Inventory Manager uses Audit Trail search filtered by SKU and date range; exports view with before/after JSON. |
| **IM-SC-19** | Shift Change | **Inventory Manager goes off shift mid-delivery.** Goods receipt entry is not a draft-saving workflow; Inventory Manager completes entry before logging off, or hands off to GM. |
| **IM-SC-20** | Emergency Override | **Urgent kitchen need bypasses normal SLA expectations.** Branch reports a stockout emergency; GM fast-tracks approval outside normal SLA; Inventory Manager dispatches immediately upon notification. |
| **IM-SC-21** | Offline / Interrupted Workflow | **Network drops mid-submission of a goods receipt.** Client retains idempotency key locally; on reconnection, resubmission returns the completed result — no duplicate batch created. |
| **IM-SC-22** | Concurrent User Actions | **Two dispatches against the same batch near-simultaneously.** System processes movements atomically; the second write re-checks available quantity and moves to the next FEFO batch if depleted. |
| **IM-SC-23** | Permission Restriction | **Inventory Manager attempts to view recipe BOM data.** System returns access-denied; recipe data is encrypted and restricted to Kitchen Manager and GM only. |
| **IM-SC-24** | Invalid Data Entry | **Negative quantity entered on goods receipt.** Client-side and server-side validation both reject the submission before any batch is created. |
| **IM-SC-25** | Recovery Scenario | **Accidental adjustment submission needs reversal.** If still pending, GM simply rejects with a reason — no stock impact occurred. If already approved, correction requires a new OTHER-classified adjustment approved by GM. |


## 02.5  Decision Trees

### Decision Tree — Selecting the Correct Adjustment Reason Code

```
START: Stock discrepancy identified
|
+-- Is the cause deliberate misappropriation (suspected theft)?
|     +-- YES -> Inventory Manager CANNOT select this.
|     |          Escalate to General Manager, who alone can
|     |          use the THEFT reason code.
|     +-- NO  -> continue
|
+-- Did the item spoil naturally (age, temperature, biological)?
|     +-- YES -> Use reason code: SPOILAGE
|     +-- NO  -> continue
|
+-- Did the batch pass its recorded expiry_date?
|     +-- YES -> Use reason code: EXPIRY
|     +-- NO  -> continue
|
+-- Did a physical count differ from system-recorded stock
|   with no other identifiable cause?
|     +-- YES -> Use reason code: COUNT_VARIANCE
|     +-- NO  -> continue
|
+-- Does the cause not fit any of the above
      (equipment failure, breakage, unclear cause)?
        +-- YES -> Use reason code: OTHER
                   (mandatory detailed description required)
```

### Decision Tree — Dispatch Approval Path for Outbound Requests

```
START: Kitchen or Branch request submitted
|
+-- System checks availability (informational, not reserved)
|     +-- Sufficient unexpired stock? -> AVAILABLE
|     +-- Insufficient?                -> DEFICIENT (shown in red)
|
+-- Approver (GM or Kitchen Manager) reviews
|     +-- Approve FULL quantity    -> APPROVED -> Dispatch queue
|     +-- Approve PARTIAL quantity -> PARTIAL (reason required)
|     |                                -> Dispatch queue (reduced qty)
|     +-- REJECT                   -> Reason required -> CANCELLED
|
+-- Inventory Manager / Kitchen Manager dispatches
      +-- Stock re-verified at dispatch time
            +-- Still sufficient      -> Dispatch proceeds (FEFO)
            +-- No longer sufficient  -> Approver alerted;
                                         dispatch held
```

## 02.6  Cross-Module Interactions

Every action performed by this persona propagates across the following modules. This table documents the downstream effect of each primary action.

| **ACTION** | **INVENTORY / STOCK** | **KITCHEN / PRODUCTION** | **FINANCE (WAC / AP)** | **AUDIT LOG** | **NOTIFICATIONS** |
|---|---|---|---|---|---|
| **Record goods receipt** | InventoryBatch created; WAC recalculated; stock increased | No direct effect | PurchaseInvoice created; AP hooks set; pushed to Finance Dept | Row-level created_at/by | None (silent unless low-stock resolved) |
| **Dispatch to kitchen** | Stock deducted via FEFO; WAC captured at movement | KitchenRequest advances to DISPATCHED | TransferVoucher generated; pushed to Finance Dept | StockMovement audit entry | Kitchen Manager notified |
| **Dispatch to branch (direct)** | Stock deducted via FEFO | No kitchen effect | TransferVoucher generated | StockMovement audit entry | Branch POS notified |
| **Submit adjustment (pending)** | No stock change until approved | No effect | No financial document until approved | Submission logged | GM notified of pending approval |
| **Adjustment approved** | Stock deducted; WAC recalculated if needed | No effect | TransferVoucher generated; pushed to Finance Dept | Before/after JSON with approver | Submitter notified of approval |
| **Employee consumption approved** | Stock deducted via FEFO | No effect | TransferVoucher generated | Full audit entry | None beyond approval confirmation |
| **Low-stock threshold reached** | No stock change (alert only) | No effect | No effect | Not separately audited | Priority alert to Inv. Mgr + GM |
| **Batch auto-expires** | Batch excluded from FEFO availability | No effect | No effect until formal adjustment | System-actor audit entry | Expiry alert to Inv. Mgr + GM |
| **WAC spike detected** | No stock change (alert only) | No effect | No effect | Not separately audited | Alert to Inv. Mgr + GM |
| **Delivery variance recorded** | DELIVERY_VARIANCE StockMovement created | KitchenRequest reconciliation updated | Variance pushed to Finance Dept | StockMovement audit entry | Relevant parties notified |


## 02.7  Business Rules

- **BR-IM-01:** All quantities are entered and stored exclusively in grams. There is no unit-of-measure conversion layer in this system.
- **BR-IM-02:** The THEFT reason code is never accessible to the Inventory Manager under any operational condition, including governed self-approval scenarios.
- **BR-IM-03:** Evidence upload is mandatory for every inventory adjustment regardless of reason code.
- **BR-IM-04:** WAC is recalculated on every goods receipt and stored to four decimal places. It is never manually overridden.
- **BR-IM-05:** FEFO batch selection is system-enforced at every outbound movement; expired batches are hard-excluded, not merely deprioritized.
- **BR-IM-06:** The low-stock threshold is a fixed system-wide constant of 5,000 g and is not currently configurable per SKU.
- **BR-IM-07:** No inventory movement occurs without an idempotency key; duplicate submissions with the same key never create duplicate records.
- **BR-IM-08:** Stock is never soft-reserved. Availability is checked informationally at submission and re-verified strictly at approval and dispatch.
- **BR-IM-09:** Every self-approved transaction by the Inventory Manager is permanently and explicitly flagged in the AuditLog.
- **BR-IM-10:** Employee consumption records always require General Manager approval; the Inventory Manager can never self-approve this transaction type.
- **BR-IM-11:** Financial documents are generated automatically at the point of the underlying transaction — never manually created or edited by the Inventory Manager.
- **BR-IM-12:** Recipe data is never visible to the Inventory Manager under any circumstance; this is an absolute access boundary.
## 02.8  Validation Rules

| **FIELD / CHECK** | **VALIDATION RULE** | **SYSTEM RESPONSE ON FAILURE** |
|---|---|---|
| **Quantity (any transaction)** | Must be a positive numeric value in grams; cannot be zero or negative | Submission blocked with inline field-level error |
| **Unit price (goods receipt)** | Must be a positive decimal value (EGP per gram) | Submission blocked |
| **Expiry date (goods receipt)** | Must be a future date if provided; mandatory for perishable SKUs | Submission blocked; perishable SKUs cannot save without this field |
| **Invoice document (goods receipt)** | Mandatory file upload regardless of invoice type | Submission blocked until a file is attached |
| **Evidence document (adjustment)** | Mandatory file upload for every adjustment reason code | Submission blocked until a file is attached |
| **Reason code (adjustment)** | Must be one of SPOILAGE, COUNT_VARIANCE, EXPIRY, OTHER for Inventory Manager submissions | THEFT option not selectable for this role; API rejects if attempted directly |
| **Adjustment quantity vs. available stock** | Cannot exceed current available stock for the SKU or batch | Submission blocked with over-adjustment error |
| **Dispatched quantity vs. approved quantity** | Cannot exceed the approved_qty on the originating request line | Submission blocked |
| **Idempotency key** | Mandatory client-generated UUIDv7 on every mutating request | Server rejects requests without a valid key; duplicates return original result |
| **Classification (all outbound movements)** | Must match one of the SKU's permitted classifications | System rejects invalid classification/SKU combinations |


## 02.9  Exception and Edge Cases

These cases cover boundary conditions, concurrency, offline operation, invalid data entry, permission restrictions, and recovery paths.

| **ID** | **EDGE CASE** | **EXPECTED SYSTEM BEHAVIOR** | **RESOLUTION PATH** |
|---|---|---|---|
| **IM-EC-01** | Two dispatches attempt to draw from the same batch simultaneously. | System processes StockMovements atomically; the second write re-evaluates available quantity. | Second dispatcher is redirected to the next FEFO-eligible batch automatically. |
| **IM-EC-02** | Network drops mid-submission after idempotency key generation. | Client resubmits with the same key on reconnection. | Server returns the already-created result or completes the original request — never both. |
| **IM-EC-03** | Adjustment submitted for a batch already fully consumed (zero remaining). | System detects zero available quantity for the selected batch. | Submission blocked; Inventory Manager selects SKU-level adjustment or a different batch. |
| **IM-EC-04** | GM unavailable for more than 8 business hours on a pending approval. | No automatic self-approval is triggered on timeout. | Inventory Manager manually invokes governed self-approval if justified, fully audit-flagged. |
| **IM-EC-05** | Supplier delivers a SKU not yet defined in system master data. | Goods Receipt form cannot proceed without a valid SKU. | Inventory Manager escalates to System Administrator to create the SKU master record first. |
| **IM-EC-06** | A batch's expiry_date entered incorrectly, discovered after related dispatches. | Batches are immutable once created — no in-place correction. | Inventory Manager documents the discrepancy; an OTHER-classified adjustment approved by GM corrects resulting value. |
| **IM-EC-07** | Session expires mid-workflow during multi-line receipt entry. | Unsaved form data is lost; no autosave/draft mechanism exists. | Inventory Manager re-authenticates and re-enters the receipt from the beginning. |
| **IM-EC-08** | Every batch for a SKU expires between approval and dispatch. | System re-verifies availability at dispatch time; line becomes fully DEFICIENT. | Cannot dispatch; approver alerted; request remains open until new stock arrives or is cancelled. |
| **IM-EC-09** | Two adjustment submissions reference the same evidence photo by mistake. | No file deduplication exists across submissions. | Both proceed independently through approval; GM reviewer catches duplicate usage during review. |
| **IM-EC-10** | Goods receipt quantity appears to contain a data-entry error (extra digit). | No maximum-quantity ceiling validation beyond positive-number checks. | Receipt accepted as entered; correction requires a subsequent OTHER-classified adjustment approved by GM. |
| **IM-EC-11** | Financial Department push fails at the moment a TransferVoucher is generated. | The underlying inventory transaction still completes; it is not rolled back due to downstream push failure. | Push failure appears in the Administration notification center; retried automatically. |
| **IM-EC-12** | Dispatch quantity entered in fractional grams (e.g., 500.5 g). | System accepts decimal gram values as valid positive numbers. | Dispatch proceeds normally — grams support decimal precision. |
| **IM-EC-13** | Branch and kitchen request lines compete for the last stock of a near-expiry batch simultaneously. | Whichever transaction commits first at the database level wins the FEFO allocation. | The second requester's line is re-evaluated as DEFICIENT or routed to the next batch; atomic handling prevents data corruption. |
| **IM-EC-14** | Inventory Manager attempts to select THEFT by directly manipulating the API request. | Server-side validation independently enforces the role restriction. | API rejects the request with a permission error regardless of client manipulation. |
| **IM-EC-15** | Fingerprint/attendance device failure coincides with a busy goods-receipt period. | Attendance and inventory are independent modules. | Inventory Manager continues goods receipt normally; attendance recorded manually until device restored. |


## 02.10  Acceptance Criteria

Given/When/Then acceptance criteria for the major use cases in this chapter, to support QA test-case authoring directly from this specification.

**IM-UC-01 — Record Supplier Goods Receipt**

- Given a valid supplier, SKU, quantity, unit price, and uploaded invoice document, When the Inventory Manager submits the goods receipt, Then an InventoryBatch is created, SKU WAC is recalculated to four decimal places, and a PurchaseInvoice is created and pushed to the Financial Department within the same transaction.
- Given the invoice document is not attached, When the Inventory Manager attempts to submit, Then the system blocks submission and no InventoryBatch is created.
- Given the same idempotency key is submitted twice within 24 hours, When the second submission is received, Then the system returns the original result and does not create a second batch.
**IM-UC-02 — Record Inventory Adjustment**

- Given the Inventory Manager selects reason code SPOILAGE with evidence attached, When the adjustment is submitted, Then it enters a pending-approval state and no stock is deducted until General Manager approval.
- Given the Inventory Manager attempts to select THEFT as the reason code, When the form is rendered or the API request is sent, Then the option is unavailable in the UI and rejected at the API layer if attempted directly.
- Given General Manager approves the adjustment, When approval is confirmed, Then stock is deducted, a StockMovement of type ADJUSTMENT is created, and a TransferVoucher is pushed to the Financial Department.
**IM-UC-04 — Dispatch Goods to Kitchen**

- Given a KitchenRequest is in APPROVED state, When the Inventory Manager dispatches the approved quantity, Then stock is deducted using FEFO batch order and the request transitions to DISPATCHED.
- Given the Inventory Manager attempts to dispatch more than the approved quantity, When the dispatch is submitted, Then the system blocks the action.
- Given the Kitchen Manager confirms a received quantity less than dispatched, When reconciliation runs, Then the request state becomes PARTIALLY_FULFILLED and cumulative tracking is initiated.
**IM-UC-06 — Respond to Low-Stock Alert**

- Given a SKU's stock drops to or below 5,000 g following an outbound movement, When the movement completes, Then a priority notification is sent to both the Inventory Manager and General Manager showing current stock level.
- Given the alert remains active, When a subsequent goods receipt raises stock above 5,000 g, Then the alert automatically clears.
**IM-UC-09 — Governed Self-Approval**

- Given the Inventory Manager both submits and approves the same eligible transaction, When the approval action is recorded, Then the AuditLog entry is flagged is_self_approval = true with full before/after state captured.
- Given the Inventory Manager attempts self-approval on a transaction type restricted to General Manager approval only, When the approval action is attempted, Then the system blocks it regardless of self-approval governance rules.


# 03  Kitchen Manager — User Journeys, Use Cases & Scenarios

The Kitchen Manager operates one of the two kitchen Locations — Main Kitchen or Spices Kitchen — each with an independent stock ledger. This role bridges raw material procurement (from Main Inventory), recipe-governed production, and finished-goods dispatch to branches. This chapter is derived directly from PRD v7 §05 (Kitchen Operations), §06 (Branch Requests), §07 (Request State Machine), and §09 (Functional Requirements — KIT series).

## 03.1  Persona Overview

### Responsibilities

- Submit raw material requests to Main Inventory in grams, reviewing real-time stock and earliest expiry before submitting.
- Approve or reject raw material requests when acting as delegated approver alongside the General Manager.
- Verify received deliveries against approved quantities and record delivery outcomes (full or partial fulfillment).
- Create and version recipes, defining BOM lines with cooking_loss_factor and yield_adjustment_factor per ingredient.
- Execute multi-stage production batches, recording input/output/loss at each of the three tracked stages: Receiving, Preparation, Cooking.
- Acknowledge BOM deviations flagged by the system when actual ingredient usage differs from the recipe's expected quantities beyond the configured threshold.
- Submit kitchen discrepancy reports for cost-impacting issues discovered during production.
- Manage the internal transfer of finished spice products from the Spices Kitchen to the Main Kitchen.
- Maintain strict recipe confidentiality — recipe data is visible only to the Kitchen Manager of the relevant kitchen and the General Manager.
### Permissions

| **CAPABILITY** | **ACCESS LEVEL** |
|---|---|
| **Raw material request (submit)** | Full — Kitchen Manager exclusive per kitchen |
| **Raw material request (approve)** | Conditional — GM or Kitchen Manager; governed self-approval permitted |
| **Recipe creation and versioning** | Full — scoped to own kitchen only |
| **Recipe data view (own kitchen)** | Full — name_ar/name_en, BOM, yield, cooking loss factors |
| **Recipe data view (other kitchen)** | **No access.** Strictly scoped to own kitchen. |
| **Production batch recording** | Full — own kitchen only |
| **Delivery acceptance / verification** | Full — receiving kitchen only |
| **Kitchen discrepancy report (submit)** | Full — submit only; General Manager approves |
| **Internal transfer approval (Spices → Main)** | **No access to approve.** GM approves; Kitchen Manager may submit/initiate the transfer request. |
| **Financial documents** | View — read access to TransferVouchers affecting own kitchen |

### Primary Objectives

- Maximize production yield per batch while minimizing cooking loss beyond expected factors.
- Maintain BOM adherence within the configured deviation threshold (default ±10%).
- Ensure zero production delays caused by raw material request mismanagement.
- Keep recipe versioning current and cost-accurate as ingredient prices and techniques evolve.
- Protect recipe confidentiality at all times — zero unauthorized recipe data exposure.
### Key Performance Indicators (KPIs)

| **KPI** | **TARGET / MEASUREMENT** |
|---|---|
| **Average yield percentage per production batch** | Within ±10% of RecipeVersion's standard_yield_pct |
| **BOM deviation rate** | < 10% of production batches flagged for deviation |
| **Raw material request approval turnaround** | Within the 2-hour SLA for kitchen raw material requests |
| **Delivery reconciliation accuracy** | ≥ 95% of deliveries closed as FULFILLED on first delivery |
| **Recipe version currency** | 100% of active recipes reflect current ingredient costs at each production run |
| **Discrepancy report resolution time** | < 24 hours from submission to GM decision |

### System Boundaries

- The Kitchen Manager's write access is strictly scoped to their own kitchen Location (Main Kitchen or Spices Kitchen) — a Main Kitchen Manager cannot record production or view stock for the Spices Kitchen, and vice versa.
- Recipe data belonging to another kitchen is never visible, even to another Kitchen Manager — only the relevant kitchen's own manager and the General Manager have access.
- The Kitchen Manager cannot approve their own dispatch from Main Inventory — dispatch is executed by the Inventory Manager after the request itself has been approved.
- The Kitchen Manager cannot access Main Inventory's supplier goods receipt workflow or the THEFT/SPOILAGE/COUNT_VARIANCE/EXPIRY adjustment workflow — those belong exclusively to the Inventory Manager and General Manager.
- The Kitchen Manager cannot approve their own internal transfer from Spices Kitchen to Main Kitchen — this always requires General Manager approval.
- There is no ingredient substitution mechanism in the MVP — recipes reference fixed SKUs per BOM line with no alternate-ingredient logic.

## 03.2  User Journey Map

The Kitchen Manager's journey follows the production cycle: requesting raw materials, receiving and verifying them, executing a multi-stage production batch against a recipe version, and finally reporting any discrepancy or resolving BOM deviations before the batch is finalized into kitchen stock.

| **STEP** | **ACTION** | **SYSTEM FEEDBACK / NOTIFICATION** |
|---|---|---|
| **01** | Log in. Dashboard loads kitchen-scoped KPIs: raw stock and finished stock at this Location, pending request status, active BOM deviation flags. | Dashboard renders with real-time push. Kitchen-scoped data only — no visibility into the other kitchen or Main Inventory's own stock levels beyond what has been dispatched here. |
| **02** | Kitchen Manager reviews today's production plan and identifies raw material needs. Opens Raw Material Request form; selects SKU and quantity in grams. | Real-time stock and earliest expiry shown for the SKU as held at Main Inventory, informing the request quantity decision. |
| **03** | Submits the request with auto-generated idempotency key. | System runs availability check: AVAILABLE or DEFICIENT. Kitchen Manager sees this status immediately. |
| **04** | Request routed to approver (GM or Kitchen Manager, per governed self-approval rules). If Kitchen Manager is also the approver in this operational context, self-approval flow applies. | Approval or partial-approval or rejection notification received. If PARTIAL, reason is shown. |
| **05** | Upon approval, Inventory Manager dispatches. Kitchen Manager receives a dispatch notification. | Kitchen Manager awaits physical delivery. |
| **06** | Physical delivery arrives at the kitchen. Kitchen Manager records received_qty per line. | System compares to dispatched_qty. Match → FULFILLED. Shortfall → PARTIALLY_FULFILLED with cumulative tracking. |
| **07** | Kitchen Manager selects the relevant RecipeVersion and starts a new production batch. | System loads the current BOM with cooking_loss_factor and yield_adjustment_factor per ingredient line. |
| **08** | Kitchen Manager records actual ingredient usage per line as production proceeds. | System flags any BOM deviation per ingredient exceeding the configured threshold (default ±10%) in real time. |
| **09** | Kitchen Manager records stage outputs at each of the three stages: Receiving, Preparation, Cooking (minimum: final output required). | System calculates effective cost/g = Total WAC of ingredients / Final output (g) once the batch is finalized. |
| **10** | If a BOM deviation was flagged, Kitchen Manager reviews and acknowledges it before the batch can be finalized. | Batch cannot close without deviation acknowledgment if a deviation was detected. |
| **11** | Finished output is added to kitchen stock at the calculated effective cost. StockMovement created, linked to the RecipeVersion used. | Finished goods now available for branch request fulfillment. Kitchen dashboard reflects updated finished-stock levels. |
| **12** | If a discrepancy occurred during production (e.g., unexpected wastage), Kitchen Manager submits a discrepancy report with photos and cost impact. | Routed to General Manager for review and approval, modification, or rejection. |

### Module Dependencies

- **Main Inventory module:** every raw material request depends on Main Inventory stock availability and Inventory Manager dispatch execution.
- **Recipe management module:** production batches cannot start without an active RecipeVersion defining the BOM.
- **Branch Requests module:** finished kitchen output becomes available inventory for fulfilling branch requests routed to this kitchen.
- **Administration module:** discrepancy reports and any self-approval events require General Manager visibility and, where applicable, approval.
- **Financial Department (external):** every dispatch received and every finished-goods movement generates a TransferVoucher pushed automatically.
### Approval Flow Touchpoints

- Raw material request: **GM or Kitchen Manager approval required** (governed self-approval permitted, fully audit-logged).
- Production batch finalization: **no separate approval required**, but BOM deviation acknowledgment is mandatory before closure if a deviation was flagged.
- Kitchen discrepancy report: **General Manager approval required** — GM may approve, modify, or reject.
- Internal transfer (Spices Kitchen → Main Kitchen): **General Manager approval always required**, never self-approved by the Kitchen Manager.

## 03.3  Detailed Use Cases

### KM-UC-01  Submit Raw Material Request

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Request the correct quantity of raw materials from Main Inventory with full visibility into real-time stock and expiry, to keep production on schedule. |
| **Actors** | Kitchen Manager (submitter); System (availability check engine) |
| **Preconditions** | Kitchen Manager is authenticated. SKU exists and is a valid raw material for this kitchen. |
| **Trigger** | Kitchen Manager identifies a raw material need for an upcoming or in-progress production batch. |
| **Main Success Flow** | 1. Kitchen Manager opens Raw Material Request form.<br>2. Selects SKU; system displays current stock and earliest expiry at Main Inventory.<br>3. Enters requested quantity in grams.<br>4. System auto-generates idempotency key.<br>5. Kitchen Manager submits.<br>6. System runs availability check: AVAILABLE (sufficient unexpired stock) or DEFICIENT (insufficient).<br>7. Request routed to approver queue (GM or Kitchen Manager). |
| **Alternative Flows** | A. Multiple SKUs needed — Kitchen Manager submits multiple lines within the same request.<br>B. Request is DEFICIENT at submission — Kitchen Manager may still submit; approver decides whether to approve partial, wait, or reject. |
| **Exception Flows** | E1. Requested quantity is zero or negative — system blocks submission.<br>E2. Duplicate request submitted — system shows a warning but does not block; duplicate flag visible to approver.<br>E3. SKU does not have PRODUCTION as a permitted classification for this kitchen — system rejects the line. |
| **Postconditions** | Request created in SUBMITTED state, transitions to AVAILABLE or DEFICIENT based on the check, and awaits approver action. |
| **Business Rules** | No stock is reserved at submission — availability is informational only and is re-verified at the moment of approval. |
| **Validation Rules** | Quantity must be a positive number in grams. SKU must be a valid raw material for this kitchen's classification rules. Idempotency key mandatory. |
| **Required Permissions** | Kitchen Manager: submit access, scoped to own kitchen. General Manager and Kitchen Manager (self or peer, per governance): approve access. |
| **Related Modules** | Main Inventory (availability check), Kitchen Operations (KitchenRequest), Administration (approval queue), Audit Log. |


### KM-UC-02  Approve or Reject a Raw Material Request

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Ensure raw material requests are validated against operational judgment before stock is committed, including the ability to approve partially when full quantity is not appropriate or available. |
| **Actors** | Kitchen Manager (approver, under governed self-approval or as peer approver); General Manager (alternate approver) |
| **Preconditions** | A KitchenRequest exists in AVAILABLE or DEFICIENT state. |
| **Trigger** | A raw material request enters the approval queue. |
| **Main Success Flow** | 1. Approver opens the request from the queue.<br>2. Reviews requested quantity, current availability status, and SLA countdown.<br>3. Approver chooses: approve full quantity, approve partial quantity (mandatory reason), or reject (mandatory reason).<br>4. System records the decision.<br>5. If approved (full or partial): StockMovement and TransferVoucher generated at WAC; request transitions to APPROVED or PARTIAL, entering the Inventory Manager's dispatch queue.<br>6. If rejected: request transitions to CANCELLED. |
| **Alternative Flows** | A. Approver is the same Kitchen Manager who submitted the request (governed self-approval) — system flags is_self_approval=true and records full before/after JSON. |
| **Exception Flows** | E1. Stock has changed between submission and approval (e.g., another request depleted it) — system re-verifies at approval time and alerts the approver if the line is now deficient.<br>E2. Approver does not act within the 2-hour SLA — urgent escalation notification fires every 30 minutes until resolved. |
| **Postconditions** | Request state updated to APPROVED, PARTIAL, or CANCELLED. If approved, enters dispatch queue for Inventory Manager action. |
| **Business Rules** | Partial approval always requires a documented reason. Rejection always requires a documented reason. Self-approval is always explicitly audit-flagged, never silent. |
| **Validation Rules** | Approved quantity cannot exceed the originally requested quantity. Reason is mandatory for partial approval and rejection. |
| **Required Permissions** | Kitchen Manager: approve access under governed self-approval or as peer kitchen approver. General Manager: approve access for all requests. |
| **Related Modules** | Kitchen Operations (state machine), Main Inventory (StockMovement, TransferVoucher), Administration (SLA escalation), Audit Log. |


### KM-UC-03  Verify Received Delivery and Handle Partial Fulfillment

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Confirm what was physically delivered matches what was dispatched, and correctly handle any shortfall through cumulative partial-fulfillment tracking. |
| **Actors** | Kitchen Manager (verifier); Inventory Manager (dispatcher); System (reconciliation engine) |
| **Preconditions** | A request is in DISPATCHED state — the Inventory Manager has physically shipped goods and recorded dispatched_qty. |
| **Trigger** | Physical delivery arrives at the kitchen. |
| **Main Success Flow** | 1. Kitchen Manager inspects delivered goods against the dispatch record.<br>2. Kitchen Manager records received_qty per line.<br>3. System compares received_qty to dispatched_qty.<br>4. If equal: request transitions to FULFILLED and closes.<br>5. If received_qty < dispatched_qty: request transitions to PARTIALLY_FULFILLED; cumulative delivered total is tracked against the originally approved quantity; remaining balance stays open.<br>6. Additional deliveries against the same request update the cumulative total until fully satisfied, at which point the request auto-closes as FULFILLED. |
| **Alternative Flows** | A. Kitchen Manager rejects a partial delivery outright (mandatory reason) — request reverts to APPROVED state for redispatch rather than accepting the partial quantity.<br>B. Delivered quantity exceeds dispatched quantity (e.g., bundled extra item) — system records the actual received_qty as entered; not capped to dispatched_qty. |
| **Exception Flows** | E1. No delivery arrives within 48 hours of dispatch — delivery failure alert fires to General Manager and Kitchen Manager; Kitchen Manager may cancel the request.<br>E2. PARTIALLY_FULFILLED status persists beyond 48 hours — variance escalation fires to General Manager. |
| **Postconditions** | Request state reflects true fulfillment status. Any received_qty vs. dispatched_qty mismatch generates a DELIVERY_VARIANCE StockMovement pushed to the Financial Department. |
| **Business Rules** | Cumulative delivered total is tracked, never reset, until the request fully closes. FULFILLED and CANCELLED are terminal states; PARTIALLY_FULFILLED can only progress forward (to DISPATCHED for the next delivery) or to CANCELLED. |
| **Validation Rules** | received_qty must be a non-negative number. A rejection of partial delivery requires a mandatory reason. |
| **Required Permissions** | Kitchen Manager: full verification and reconciliation access for deliveries to their own kitchen. |
| **Related Modules** | Kitchen Operations (delivery reconciliation, DeliveryLedger), Main Inventory (dispatch source), Financial Department (variance push), Audit Log. |


### KM-UC-04  Create and Version a Recipe

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Define or update a recipe's Bill of Materials with accurate cooking loss and yield adjustment factors, preserving historical cost accuracy for prior production batches. |
| **Actors** | Kitchen Manager (author, scoped to own kitchen) |
| **Preconditions** | Kitchen Manager is authenticated and scoped to a specific kitchen (Main Kitchen or Spices Kitchen). |
| **Trigger** | A new dish or spice blend needs to be formalized, or an existing recipe requires modification (ingredient change, cost update, technique change). |
| **Main Success Flow** | 1. Kitchen Manager opens Recipe Management for their kitchen.<br>2. Creates a new Recipe (name_ar, name_en, kitchen) or selects an existing one to version.<br>3. Defines a new RecipeVersion: standard_batch_output_g, standard_yield_pct, effective_from date.<br>4. Adds BOM lines: SKU, quantity_required_g, cooking_loss_factor (0.0–1.0), yield_adjustment_factor, is_primary flag.<br>5. Saves the RecipeVersion.<br>6. System auto-increments the version_number; the previous version's effective_to is set, and it remains linked to any production batches that used it. |
| **Alternative Flows** | A. Recipe is entirely new — first RecipeVersion is version_number 1.<br>B. Minor correction to an existing active version (e.g., typo in the Arabic name) — still creates a new version rather than editing in place, preserving full history. |
| **Exception Flows** | E1. Kitchen Manager attempts to create a recipe for a kitchen they are not scoped to — system blocks access.<br>E2. BOM line references a SKU that does not have PRODUCTION as a permitted classification — system rejects the line.<br>E3. cooking_loss_factor entered outside the valid 0.0–1.0 range — system blocks submission. |
| **Postconditions** | New RecipeVersion created and becomes the current version for future production batches. Prior production batches retain their link to the version active at the time they ran, preserving historical cost accuracy. |
| **Business Rules** | Recipes are versioned, never edited in place. Old production batches always retain their original version link. Capacity: 100 recipes × unlimited versions × 20 ingredients per version. |
| **Validation Rules** | cooking_loss_factor and yield_adjustment_factor must be valid decimal values within their defined ranges. Recipe name fields (name_ar, name_en) are mandatory. |
| **Required Permissions** | Kitchen Manager: full create/version access scoped to own kitchen. General Manager: view access across both kitchens. |
| **Related Modules** | Kitchen Operations (Recipe, RecipeVersion, RecipeVersionBOM), Audit Log (encrypted recipe view/edit logging). |


### KM-UC-05  Execute a Multi-Stage Production Batch

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Record accurate per-stage input, output, and loss data during production, enabling precise yield tracking and effective cost calculation. |
| **Actors** | Kitchen Manager (operator); System (cost calculation engine) |
| **Preconditions** | A RecipeVersion exists and is current. Sufficient raw material stock is available at the kitchen (previously dispatched from Main Inventory). |
| **Trigger** | Kitchen Manager begins a scheduled or ad hoc production run. |
| **Main Success Flow** | 1. Kitchen Manager selects the RecipeVersion and starts a new ProductionBatch.<br>2. System loads the current BOM with loss factors.<br>3. Kitchen Manager records actual ingredient usage per line in grams as production proceeds; system flags BOM deviations per ingredient in real time.<br>4. Kitchen Manager records stage outputs for Receiving (input_qty_g vs. request qty), Preparation (trimmed_qty_g, trim_loss_g/pct), and Cooking (cooked_qty_g, cooking_loss_g/pct). Minimum requirement: final output must be recorded.<br>5. System calculates effective cost/g = Total WAC of ingredients used / Final output (g).<br>6. Finished output added to kitchen stock at the calculated effective cost; StockMovement created and linked to the RecipeVersion. |
| **Alternative Flows** | A. Kitchen Manager records only the minimum required final output without full per-stage breakdown — permitted, but reduces visibility into where losses occurred.<br>B. A BOM substitution is needed (e.g., running low on a primary ingredient) — not supported in the MVP; no ingredient substitution mechanism exists, so the Kitchen Manager must either request more of the exact SKU or reduce batch scale. |
| **Exception Flows** | E1. Actual ingredient usage deviates from the BOM's expected quantity (accounting for cooking_loss_factor and yield_adjustment_factor) beyond the configured threshold (default ±10%) — batch is flagged for mandatory deviation acknowledgment before finalization.<br>E2. Insufficient raw material stock at the kitchen to complete the batch as planned — Kitchen Manager must submit an additional raw material request (KM-UC-01) before continuing. |
| **Postconditions** | ProductionBatch finalized with effective_cost_per_g calculated. Finished goods added to kitchen stock. StockMovement created, linked to RecipeVersion for cost traceability. |
| **Business Rules** | Effective cost is always calculated as Total WAC of ingredients / Final output grams — never estimated or manually entered. Three stages are tracked: Receiving, Preparation, Cooking (no Portioning stage in this MVP). |
| **Validation Rules** | Quantities at every stage must be positive numbers in grams. Final output is mandatory even if intermediate stage data is omitted. |
| **Required Permissions** | Kitchen Manager: full production recording access, scoped to own kitchen. |
| **Related Modules** | Kitchen Operations (ProductionBatch, ProductionStage, ProductionBatchIngredient), Recipe Management (RecipeVersion, RecipeVersionBOM), Main Inventory (WAC read for cost calc), Audit Log. |


### KM-UC-06  Acknowledge BOM Deviation

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Ensure that unexpected variance between actual ingredient usage and the recipe's expected quantities is reviewed and consciously accepted before a batch is finalized, preserving data integrity for cost analysis. |
| **Actors** | Kitchen Manager (reviewer/acknowledger); System (deviation detection engine) |
| **Preconditions** | A production batch is in progress and actual ingredient usage has been recorded for at least one BOM line. |
| **Trigger** | System detects per-ingredient deviation exceeding the configured threshold (default ±10%), accounting for cooking_loss_factor and yield_adjustment_factor. |
| **Main Success Flow** | 1. System calculates expected quantity per ingredient (BOM quantity adjusted for loss/yield factors).<br>2. System compares actual recorded usage against expected quantity.<br>3. If deviation exceeds threshold, the batch is flagged.<br>4. Kitchen Manager reviews the flagged ingredient(s) and the deviation percentage.<br>5. Kitchen Manager acknowledges the deviation (with optional notes) before the batch can be finalized.<br>6. Batch finalization proceeds only after all flagged deviations are acknowledged. |
| **Alternative Flows** | A. Deviation is due to a known and intentional recipe adjustment for this specific batch (e.g., customer-specific request) — Kitchen Manager acknowledges with a note explaining the intentional variance. |
| **Exception Flows** | E1. Kitchen Manager attempts to finalize the batch without acknowledging a flagged deviation — system blocks finalization until acknowledgment is recorded. |
| **Postconditions** | Deviation acknowledgment recorded and linked to the ProductionBatchIngredient record. Batch may now be finalized. |
| **Business Rules** | The deviation threshold is a configurable system parameter, default ±10%. Acknowledgment is mandatory, not optional, once a deviation is flagged — there is no way to bypass this check. |
| **Validation Rules** | Deviation percentage is system-calculated, not manually entered, so no direct field validation applies; acknowledgment action itself is the required input. |
| **Required Permissions** | Kitchen Manager: acknowledge access for their own kitchen's production batches only. |
| **Related Modules** | Kitchen Operations (ProductionBatchIngredient, bom_deviation_flagged), Audit Log. |


### KM-UC-07  Submit Kitchen Discrepancy Report

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Formally document and escalate a cost-impacting production issue (e.g., unexpected wastage, equipment malfunction affecting output) for General Manager review. |
| **Actors** | Kitchen Manager (submitter); General Manager (reviewer/approver) |
| **Preconditions** | A discrepancy has been identified during or after a production batch. |
| **Trigger** | Kitchen Manager identifies a cost-impacting discrepancy not fully explained by normal BOM deviation. |
| **Main Success Flow** | 1. Kitchen Manager opens the Discrepancy Report form.<br>2. References the relevant production batch.<br>3. Selects discrepancy type, describes the issue, and estimates cost impact.<br>4. Uploads supporting photos.<br>5. System auto-generates idempotency key.<br>6. Kitchen Manager submits.<br>7. General Manager reviews.<br>8. General Manager approves, modifies, or rejects.<br>9. If approved: system creates a StockMovement of type DISCREPANCY and generates a TransferVoucher. |
| **Alternative Flows** | A. General Manager modifies the reported cost impact before approving (e.g., adjusts the estimated value based on additional information) — modified value is recorded alongside the original submission for full traceability. |
| **Exception Flows** | E1. Photos not attached — system requires at least photo evidence before submission is accepted.<br>E2. General Manager rejects the report — no stock or financial impact occurs; Kitchen Manager notified with the rejection context. |
| **Postconditions** | If approved: StockMovement (DISCREPANCY) and TransferVoucher created, pushed to Financial Department. If rejected: no system impact, but the report remains in the audit history. |
| **Business Rules** | Photo evidence is mandatory for every discrepancy report. The General Manager has three possible actions: approve, modify, or reject — there is no fourth option. |
| **Validation Rules** | Cost impact estimate must be a non-negative number. Batch reference is mandatory. |
| **Required Permissions** | Kitchen Manager: submit only. General Manager: approve, modify, or reject. |
| **Related Modules** | Kitchen Operations, Main Inventory (StockMovement), Financial Department (TransferVoucher), Audit Log. |


### KM-UC-08  Internal Transfer — Spices Kitchen to Main Kitchen

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Move finished spice products from the Spices Kitchen to the Main Kitchen for use in further production, using the standard StockMovement engine. |
| **Actors** | Kitchen Manager — Spices Kitchen (initiator); General Manager (approver); Kitchen Manager — Main Kitchen (recipient) |
| **Preconditions** | Spices Kitchen has finished spice product stock available. Main Kitchen has a legitimate production need for the spice product. |
| **Trigger** | Main Kitchen requires a spice product for an upcoming production batch. |
| **Main Success Flow** | 1. Spices Kitchen Manager initiates the internal transfer, specifying SKU and quantity in grams.<br>2. Transfer routed to General Manager for approval.<br>3. General Manager approves.<br>4. System executes via the standard StockMovement engine: source = Spices Kitchen, destination = Main Kitchen.<br>5. TransferVoucher generated at effective cost/g, pushed to the Financial Department.<br>6. Main Kitchen stock updated to reflect the received spice product. |
| **Alternative Flows** | A. Transfer request originates from the Main Kitchen Manager instead (requesting rather than the Spices Kitchen pushing) — both directions are operationally possible; the approval requirement remains the same. |
| **Exception Flows** | E1. Spices Kitchen does not have sufficient finished stock — transfer cannot proceed at the requested quantity; system shows deficiency.<br>E2. General Manager rejects the transfer — no stock movement occurs. |
| **Postconditions** | Stock deducted from Spices Kitchen, added to Main Kitchen at effective cost/g. TransferVoucher pushed to Financial Department. |
| **Business Rules** | Internal transfers between kitchens always require General Manager approval — this is never self-approved by either Kitchen Manager, unlike raw material requests where governed self-approval is permitted. |
| **Validation Rules** | Transfer quantity cannot exceed available finished stock at the source kitchen. |
| **Required Permissions** | Kitchen Manager (either kitchen): initiate. General Manager: exclusive approval authority for this transaction type. |
| **Related Modules** | Kitchen Operations (StockMovement, INTERNAL_TRANSFER classification), Financial Department, Audit Log. |


### KM-UC-09  View Kitchen Inventory (Raw and Finished Stock)

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Maintain accurate situational awareness of both raw material and finished-goods stock levels at the kitchen, including current WAC and effective cost per gram. |
| **Actors** | Kitchen Manager (viewer, scoped to own kitchen) |
| **Preconditions** | Kitchen Manager is authenticated. |
| **Trigger** | Kitchen Manager navigates to the Kitchen Inventory view. |
| **Main Success Flow** | 1. System displays raw material stock (dispatched from Main Inventory, not yet consumed) and finished goods stock (produced via production batches) at this kitchen Location.<br>2. Each line shows current WAC (raw materials) or effective cost/g (finished goods).<br>3. Kitchen Manager can drill into any SKU to see recent movement history. |
| **Alternative Flows** | A. Kitchen Manager filters by classification (raw vs. finished) or by SKU. |
| **Exception Flows** | E1. Kitchen Manager attempts to view the other kitchen's inventory — system blocks; scope is strictly per-kitchen. |
| **Postconditions** | Kitchen Manager has current, real-time visibility into their kitchen's stock position. |
| **Business Rules** | Kitchen stock views are strictly scoped to the Kitchen Manager's own kitchen — there is no cross-kitchen inventory visibility for this role (only the General Manager sees both). |
| **Validation Rules** | Not applicable — read-only view. |
| **Required Permissions** | Kitchen Manager: full view access to own kitchen's inventory only. |
| **Related Modules** | Kitchen Operations, Main Inventory (dispatch source reference), Administration (dashboard). |


### KM-UC-10  Access Recipe Data Within Confidentiality Boundaries

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | View and work with recipe data (BOM, yield, cooking loss factors) for the Kitchen Manager's own kitchen, while the system enforces strict confidentiality against unauthorized access. |
| **Actors** | Kitchen Manager (own kitchen); General Manager (cross-kitchen access); System (encryption/access control) |
| **Preconditions** | Recipe data exists for the kitchen in question, encrypted at rest. |
| **Trigger** | Kitchen Manager opens a recipe detail view for production planning or recipe editing. |
| **Main Success Flow** | 1. Kitchen Manager navigates to Recipe Management.<br>2. System verifies the Kitchen Manager's kitchen scope matches the recipe's owning kitchen.<br>3. If matched, recipe data (name_ar, name_en, BOM, yield, cooking loss factors) is decrypted and displayed.<br>4. Every view and edit action is logged in the AuditLog with before/after JSON. |
| **Alternative Flows** | A. General Manager accesses the same recipe — permitted regardless of kitchen, since GM has cross-kitchen recipe visibility by design. |
| **Exception Flows** | E1. A Kitchen Manager from the other kitchen attempts to access this recipe — system denies access; recipe data is never decrypted or displayed to an unauthorized kitchen scope.<br>E2. An Inventory Manager or any other role attempts to access recipe data — system denies access entirely; recipe data is restricted exclusively to Kitchen Manager (own kitchen) and General Manager. |
| **Postconditions** | Recipe data displayed only to authorized viewers. Every access attempt (successful or denied) is logged. |
| **Business Rules** | Recipe tables are encrypted at rest with HSM-backed keys and dual-custody recovery. Confidentiality is absolute — there is no elevated-access request mechanism for other roles in the MVP. |
| **Validation Rules** | Not applicable — this is an access control enforcement use case, not a data entry use case. |
| **Required Permissions** | Kitchen Manager: view/edit access to own kitchen's recipes only. General Manager: view access across both kitchens. All other roles: no access. |
| **Related Modules** | Kitchen Operations (Recipe, RecipeVersion — encrypted), Audit Log. |


## 03.4  Scenario Library

The following table enumerates every realistic operational scenario for this persona, including happy paths, error handling, approval/rejection paths, and irregular operating conditions.

| **ID** | **CATEGORY** | **SCENARIO → SYSTEM BEHAVIOR** |
|---|---|---|
| **KM-SC-01** | Happy Path | **Standard raw material request, full approval, full delivery.** Kitchen Manager requests exact needed quantity; GM approves in full; Inventory Manager dispatches; delivery matches; request closes FULFILLED. |
| **KM-SC-02** | Happy Path | **Production batch completes within expected yield.** Actual ingredient usage matches BOM expectations within threshold; no deviation flagged; batch finalizes cleanly with calculated effective cost. |
| **KM-SC-03** | Error Handling | **Kitchen Manager attempts to finalize a batch with unacknowledged deviation.** System blocks finalization until the flagged BOM deviation is explicitly acknowledged. |
| **KM-SC-04** | Error Handling | **Recipe BOM line references an invalid SKU classification.** System rejects the BOM line at recipe creation time; Kitchen Manager must correct the SKU or its classification before saving. |
| **KM-SC-05** | Approval/Rejection | **GM rejects a raw material request outright.** Kitchen Manager requests a quantity GM deems excessive for current need; GM rejects with mandatory reason; request transitions to CANCELLED. |
| **KM-SC-06** | Approval/Rejection | **Governed self-approval on a routine, low-risk request.** Kitchen Manager submits and self-approves a standard replenishment request under normal operational delegation; is_self_approval flagged in audit trail. |
| **KM-SC-07** | Inventory Shortage | **Raw material request marked DEFICIENT at submission.** Main Inventory has insufficient unexpired stock for the full requested quantity; Kitchen Manager sees DEFICIENT status and may adjust quantity or proceed for partial approval. |
| **KM-SC-08** | Inventory Shortage | **Mid-production discovery of insufficient stock at the kitchen.** Kitchen Manager begins a batch expecting sufficient dispatched raw material, but a miscount reveals a shortfall; Kitchen Manager must submit an additional urgent request. |
| **KM-SC-09** | Overstock | **Kitchen receives more finished product output than immediately needed.** No overstock alert exists for finished kitchen goods in the MVP; excess is simply held as available stock for future branch requests. |
| **KM-SC-10** | Stock Adjustment (Cross-Reference) | **Kitchen Manager discovers raw material spoilage at the kitchen.** Kitchen-level spoilage is not covered by the Inventory Manager's adjustment workflow (which applies to Main Inventory only); Kitchen Manager documents via a Discrepancy Report instead (KM-UC-07), since no separate kitchen-level adjustment entity exists in the MVP. |
| **KM-SC-11** | Production Delay | **Raw material approval SLA breach delays production start.** Approver does not act within the 2-hour SLA; escalation notifications fire every 30 minutes; production start is pushed back until dispatch occurs. |
| **KM-SC-12** | Production Delay | **Delivery does not arrive within 48 hours.** Delivery failure alert fires to GM and Kitchen Manager; Kitchen Manager may cancel and resubmit, further delaying the production schedule. |
| **KM-SC-13** | Recipe Modification | **Recipe cost update due to a new ingredient WAC.** Kitchen Manager creates a new RecipeVersion reflecting updated standard costs; prior batches retain their link to the older version for historical accuracy. |
| **KM-SC-14** | Recipe Modification | **Cooking technique change alters expected cooking loss.** Kitchen Manager updates cooking_loss_factor for an ingredient in a new RecipeVersion after observing consistent yield changes in practice. |
| **KM-SC-15** | Wastage Recording | **Significant unexpected wastage during Preparation stage.** Kitchen Manager records a higher-than-expected trim_loss_pct at the Preparation stage; if it triggers a BOM deviation flag, acknowledgment is required before finalization. |
| **KM-SC-16** | Inventory Reconciliation (Kitchen-Level) | **Kitchen Manager cross-checks dispatched vs. consumed raw material at month-end.** Kitchen Manager reviews cumulative dispatch records against production batch ingredient usage to sanity-check kitchen stock levels; no formal kitchen-level reconciliation workflow exists beyond this manual review in the MVP. |
| **KM-SC-17** | Transfer Request | **Spices Kitchen transfers finished spice blend to Main Kitchen.** Spices Kitchen Manager initiates transfer; GM approves; TransferVoucher generated at effective cost/g; Main Kitchen stock updated. |
| **KM-SC-18** | Purchase Request (Out-of-Scope Clarification) | **Kitchen Manager wants to source an ingredient not currently in the Main Inventory catalog.** No purchasing/requisition module exists; Kitchen Manager escalates to General Manager/Inventory Manager outside the system to initiate onboarding of the new SKU and its first supplier delivery. |
| **KM-SC-19** | Audit Situation | **GM reviews recipe edit history for a specific dish following a cost dispute.** GM opens the AuditLog filtered by entity type Recipe and the specific recipe ID; reviews before/after JSON for every version change. |
| **KM-SC-20** | Shift Change | **Kitchen Manager hands off an in-progress production batch to a covering staff member.** No multi-user batch hand-off workflow exists in the MVP; the same Kitchen Manager account must complete or the production batch record remains open under the original submitter until finalized. |
| **KM-SC-21** | Emergency Override | **Urgent branch shortage requires immediate kitchen dispatch ahead of normal batch scheduling.** GM fast-tracks approval of the affected branch request; Kitchen Manager reprioritizes production to fulfill the urgent need ahead of the standard queue. |
| **KM-SC-22** | Offline / Interrupted Workflow | **Connectivity drops mid-production-batch data entry.** Idempotency key ensures the eventual resubmission does not duplicate stage records; Kitchen Manager re-enters any data not yet confirmed as saved once connectivity is restored. |
| **KM-SC-23** | Concurrent User Actions | **Two production batches for different recipes draw from the same raw material stock simultaneously.** System processes ingredient deductions atomically per batch; the second batch's availability is re-checked at the moment of its own ingredient recording. |
| **KM-SC-24** | Permission Restriction | **Kitchen Manager attempts to view the other kitchen's recipe.** System denies access entirely; recipe confidentiality is enforced strictly per-kitchen with no override mechanism available to this role. |
| **KM-SC-25** | Invalid Data Entry | **Cooking loss factor entered outside the valid 0.0–1.0 range.** System blocks the BOM line submission with a validation error before the RecipeVersion can be saved. |


## 03.5  Decision Trees

### Decision Tree — Handling a Delivered Quantity Shortfall

```
START: Delivery arrives; Kitchen Manager records received_qty
|
+-- received_qty == dispatched_qty?
|     +-- YES -> Request closes FULFILLED. Done.
|     +-- NO  -> continue (shortfall or overage)
|
+-- received_qty < dispatched_qty (shortfall)?
|     +-- YES -> Kitchen Manager decision:
|     |            +-- ACCEPT partial -> PARTIALLY_FULFILLED
|     |            |     cumulative tracking begins;
|     |            |     remaining balance stays open
|     |            +-- REJECT partial (mandatory reason)
|     |                  -> reverts to APPROVED for redispatch
|     +-- NO (received_qty > dispatched_qty) -> recorded as-is,
|                                              flagged for review
|
+-- PARTIALLY_FULFILLED and > 48 hours unresolved?
      +-- YES -> Variance escalation fires to General Manager
```

### Decision Tree — BOM Deviation Response

```
START: Actual ingredient usage recorded during production
|
+-- System calculates expected qty (BOM adjusted for
|   cooking_loss_factor and yield_adjustment_factor)
|
+-- |actual - expected| / expected > threshold (default 10%)?
      +-- NO  -> No flag. Batch may finalize normally.
      +-- YES -> Batch flagged for this ingredient.
                 |
                 +-- Kitchen Manager reviews deviation
                       +-- Acknowledges with note
                       |     -> Finalization now permitted
                       +-- Does NOT acknowledge
                             -> Finalization remains BLOCKED
```

## 03.6  Cross-Module Interactions

Every action performed by this persona propagates across the following modules. This table documents the downstream effect of each primary action.

| **ACTION** | **INVENTORY / STOCK** | **KITCHEN / PRODUCTION** | **FINANCE (WAC / AP)** | **AUDIT LOG** | **NOTIFICATIONS** |
|---|---|---|---|---|---|
| **Submit raw material request** | Availability check runs at Main Inventory (informational) | KitchenRequest created (SUBMITTED) | No financial document yet | Submission logged | Approver notified |
| **Request approved (full/partial)** | Stock deducted at Main Inventory via FEFO | KitchenRequest -> APPROVED/PARTIAL | StockMovement + TransferVoucher at WAC | Before/after JSON, self-approval flag if applicable | Inventory Manager notified to dispatch |
| **Delivery verified (received_qty)** | No direct Main Inventory change | Request -> FULFILLED or PARTIALLY_FULFILLED | DELIVERY_VARIANCE pushed if mismatch | Reconciliation logged | Variance alert if applicable |
| **Recipe version created** | No effect | New RecipeVersion becomes current; old batches retain link to prior version | No direct financial effect until production | Encrypted recipe audit entry (view/edit) | None |
| **Production batch finalized** | No Main Inventory effect (kitchen-local) | Finished stock added at effective cost/g; linked to RecipeVersion | StockMovement created; feeds future TransferVoucher on dispatch | Full production batch audit trail | None unless deviation flagged |
| **BOM deviation flagged** | No effect | Batch finalization blocked pending acknowledgment | No effect | Deviation + acknowledgment logged | Kitchen Manager (and GM per notification matrix) notified |
| **Discrepancy report approved** | No Main Inventory effect | StockMovement type DISCREPANCY created | TransferVoucher generated; pushed to Finance Dept | Approval decision logged with GM as approver | Kitchen Manager notified of decision |
| **Internal transfer (Spices -> Main)** | No Main Inventory effect | Source kitchen stock decreases; destination kitchen stock increases | TransferVoucher at effective cost/g pushed to Finance Dept | Transfer + GM approval logged | Both kitchen managers notified |
| **Finished goods dispatched to branch** | No effect (kitchen is the source, not Main Inventory) | Kitchen finished stock deducted via FEFO | TransferVoucher generated | StockMovement audit entry | Branch POS notified |


## 03.7  Business Rules

- **BR-KM-01:** Kitchen Manager write access is strictly scoped to their own kitchen Location — no cross-kitchen stock or production write access exists.
- **BR-KM-02:** Recipe data is visible only to the Kitchen Manager of the owning kitchen and the General Manager — this is an absolute, non-elevatable boundary.
- **BR-KM-03:** Recipes are versioned, never edited in place; historical production batches always retain their link to the RecipeVersion active at the time they ran.
- **BR-KM-04:** Effective cost per gram is always system-calculated as Total WAC of ingredients / Final output grams — never manually entered or estimated.
- **BR-KM-05:** Three production stages are tracked — Receiving, Preparation, Cooking. There is no Portioning stage in this MVP.
- **BR-KM-06:** BOM deviation acknowledgment is mandatory once flagged; a production batch cannot be finalized with an unacknowledged deviation.
- **BR-KM-07:** No ingredient substitution mechanism exists — BOM lines reference fixed SKUs with no alternate-ingredient logic.
- **BR-KM-08:** Internal transfers between kitchens always require General Manager approval and can never be self-approved by a Kitchen Manager.
- **BR-KM-09:** Raw material requests are never soft-reserved — availability is checked informationally at submission and re-verified strictly at approval and dispatch.
- **BR-KM-10:** Governed self-approval by the Kitchen Manager is permitted for raw material requests but is always explicitly flagged in the AuditLog, never silent.
- **BR-KM-11:** Photo evidence is mandatory for every kitchen discrepancy report submission.
- **BR-KM-12:** Recipe capacity in the MVP is capped at 100 recipes × unlimited versions × 20 ingredients per version.
## 03.8  Validation Rules

| **FIELD / CHECK** | **VALIDATION RULE** | **SYSTEM RESPONSE ON FAILURE** |
|---|---|---|
| **Requested quantity (raw material request)** | Must be a positive number in grams | Submission blocked |
| **Approved quantity (approval action)** | Cannot exceed the originally requested quantity | Submission blocked |
| **received_qty (delivery verification)** | Must be a non-negative number | Submission blocked if negative |
| **cooking_loss_factor (BOM line)** | Must be a decimal value between 0.0 and 1.0 inclusive | Submission blocked with validation error |
| **yield_adjustment_factor (BOM line)** | Must be a positive decimal value | Submission blocked |
| **Recipe name fields (name_ar, name_en)** | Both mandatory on recipe creation | Submission blocked until both are provided |
| **Production stage quantities** | Must be positive numbers in grams; final output is mandatory even if intermediate stages are omitted | Submission blocked without final output value |
| **BOM deviation acknowledgment** | Mandatory action once a deviation is flagged before batch finalization | Finalization action blocked until acknowledgment is recorded |
| **Discrepancy report evidence** | At least one photo upload is mandatory | Submission blocked until evidence is attached |
| **Internal transfer quantity** | Cannot exceed available finished stock at the source kitchen | Submission blocked with insufficient-stock error |


## 03.9  Exception and Edge Cases

These cases cover boundary conditions, concurrency, offline operation, invalid data entry, permission restrictions, and recovery paths.

| **ID** | **EDGE CASE** | **EXPECTED SYSTEM BEHAVIOR** | **RESOLUTION PATH** |
|---|---|---|---|
| **KM-EC-01** | Kitchen Manager attempts to start a production batch with zero raw material stock at the kitchen. | System detects insufficient stock at the ingredient-recording step. | Kitchen Manager must submit and receive an additional raw material request before continuing. |
| **KM-EC-02** | Two production batches for different recipes are started concurrently by the same Kitchen Manager. | System supports multiple concurrent ProductionBatch records per kitchen; each tracks its own stage and ingredient data independently. | No conflict occurs provided sufficient raw material stock exists for both; ingredient deductions are tracked per-batch. |
| **KM-EC-03** | Kitchen Manager tries to reference a RecipeVersion that has been superseded by a newer version. | The prior version remains fully accessible for historical reference and remains linked to past batches, but new production batches default to the current version. | Kitchen Manager may still view the old version's data but cannot start a new batch against it once superseded, unless explicitly reactivated by creating a new version matching those specifications. |
| **KM-EC-04** | Network interruption occurs mid-recording of production stage data. | Idempotency key on the submission prevents duplicate stage records upon retry. | Kitchen Manager reconnects and verifies which stage data was saved before continuing; unsaved data must be re-entered. |
| **KM-EC-05** | Kitchen Manager submits a raw material request for a SKU not classified for PRODUCTION use at all (e.g., a SKU only valid for DIRECT_DISTRIBUTION). | System validates classification permissions at submission and rejects the line. | Kitchen Manager must select an appropriately classified SKU or escalate a classification correction to the System Administrator. |
| **KM-EC-06** | A production batch's ingredient usage is entered with an obvious typo (e.g., 100,000 g instead of 1,000 g). | No maximum-quantity ceiling exists beyond positive-number validation; the entry is likely to trigger a large BOM deviation flag. | The resulting BOM deviation flag forces Kitchen Manager review before finalization, surfacing the likely error for correction prior to acknowledgment. |
| **KM-EC-07** | Kitchen Manager attempts to approve their own raw material request when self-approval governance does not apply to the current operational context (e.g., GM is available and expects to approve personally, per firm policy). | The system technically permits self-approval whenever the Kitchen Manager holds both submit and approve permission — there is no contextual firm-policy enforcement layer in the MVP beyond the permission model itself. | Operational governance (firm policy on when self-approval is appropriate) is enforced procedurally, not by the system; every self-approval is audit-flagged for after-the-fact review. |
| **KM-EC-08** | Spices Kitchen attempts an internal transfer larger than its current finished stock. | System detects the transfer quantity exceeds available finished stock. | Transfer submission blocked; Spices Kitchen Manager must reduce the requested quantity or produce more stock first. |
| **KM-EC-09** | A BOM deviation is flagged, but the Kitchen Manager's session expires before acknowledgment. | Batch remains in an unfinalized state with the deviation flag still pending. | Kitchen Manager re-authenticates and completes the acknowledgment step; the batch is unaffected by the session interruption since finalization had not yet occurred. |
| **KM-EC-10** | Two Kitchen Managers (hypothetically covering each other) both attempt to record the same delivery's received_qty. | Each kitchen's delivery reconciliation is scoped to that kitchen's own KitchenRequest records; cross-kitchen recording is not possible since access is scoped per kitchen. | Only the Kitchen Manager scoped to the receiving kitchen can record the delivery; there is no cross-kitchen conflict by design. |
| **KM-EC-11** | Discrepancy report cost impact estimate is entered as a negative number. | System validates that cost impact must be non-negative. | Submission blocked with a validation error. |
| **KM-EC-12** | Kitchen Manager attempts to create a recipe with more than 20 ingredients in a single version. | System enforces the 20-ingredient-per-version capacity limit. | Submission blocked; Kitchen Manager must split the recipe or consolidate ingredient lines. |
| **KM-EC-13** | A finished-goods StockMovement is created moments before a branch request attempts to draw from that exact SKU at the kitchen. | Standard atomic transaction handling applies — the finished stock becomes available for FEFO selection as soon as the production batch StockMovement commits. | Branch request dispatch proceeds normally against the newly available finished stock; no special handling needed beyond standard atomicity. |
| **KM-EC-14** | Kitchen Manager attempts to view Main Inventory's supplier goods receipt screen. | This screen is entirely outside the Kitchen Manager's role scope. | System denies access; goods receipt is exclusive to the Inventory Manager role. |
| **KM-EC-15** | Production batch is started against a RecipeVersion, but the recipe is deleted or archived mid-batch (hypothetical administrative action). | No recipe deletion mechanism is described in the MVP scope — recipes can only be superseded by new versions, never deleted. | This scenario does not occur under the current MVP data model; RecipeVersion records are permanent once created. |


## 03.10  Acceptance Criteria

Given/When/Then acceptance criteria for the major use cases in this chapter, to support QA test-case authoring directly from this specification.

**KM-UC-01 — Submit Raw Material Request**

- Given a valid SKU and a positive quantity in grams, When the Kitchen Manager submits the request, Then the system runs an availability check and returns AVAILABLE or DEFICIENT without reserving any stock.
- Given the requested quantity is zero or negative, When the Kitchen Manager attempts to submit, Then the system blocks the submission.
**KM-UC-03 — Verify Received Delivery**

- Given a dispatched request with dispatched_qty of 5,000 g, When the Kitchen Manager records received_qty of 5,000 g, Then the request transitions to FULFILLED and closes.
- Given received_qty is less than dispatched_qty, When reconciliation runs, Then the request transitions to PARTIALLY_FULFILLED and the remaining balance is tracked cumulatively.
- Given a request remains PARTIALLY_FULFILLED for more than 48 hours, When the escalation job runs, Then a variance escalation notification is sent to the General Manager.
**KM-UC-04 — Create and Version a Recipe**

- Given a Kitchen Manager creates a new RecipeVersion for an existing recipe, When the version is saved, Then the version_number auto-increments and the previous version's effective_to is set while remaining linked to any prior production batches.
- Given a BOM line's cooking_loss_factor is entered as 1.5, When the Kitchen Manager attempts to save, Then the system blocks the submission since the value exceeds the valid 0.0–1.0 range.
**KM-UC-05 — Execute Multi-Stage Production Batch**

- Given a production batch records ingredient usage within the BOM's expected range, When the batch is finalized, Then the system calculates effective_cost_per_g as Total WAC of ingredients divided by final output grams, and finished stock is added at that cost.
- Given actual ingredient usage deviates from the expected BOM quantity beyond the configured threshold, When the Kitchen Manager attempts to finalize the batch, Then the system blocks finalization until the deviation is acknowledged.
**KM-UC-08 — Internal Transfer (Spices → Main Kitchen)**

- Given a Spices Kitchen Manager initiates a transfer within available finished stock, When the General Manager approves, Then stock is deducted from Spices Kitchen, added to Main Kitchen at effective cost/g, and a TransferVoucher is pushed to the Financial Department.
- Given a Kitchen Manager attempts to self-approve an internal transfer, When the approval action is attempted, Then the system blocks it — internal transfers always require General Manager approval.


# 04  General Manager — User Journeys, Use Cases & Scenarios

The General Manager is the factory's sole oversight and final approval authority. This role sits above both the Inventory Manager and the Kitchen Manager(s), approving nearly every material transaction in the system, holding the exclusive THEFT reason code, and covering for the Inventory Manager when that role is unavailable. This chapter is derived directly from PRD v7 §02 (Roles, Access & Approval), §06 (Branch Requests), §08 (Administration), and §09 (Functional Requirements — ADM series).

## 04.1  Persona Overview

### Responsibilities

- Serve as the final approval authority for Branch POS requests, Kitchen raw material requests (as alternate approver), inventory adjustments, employee consumption records, and kitchen discrepancy reports.
- Hold exclusive access to the THEFT reason code for inventory adjustments — no other role can select this code under any condition.
- Approve every internal kitchen-to-kitchen transfer (e.g., Spices Kitchen to Main Kitchen) — this approval can never be delegated or self-approved by a Kitchen Manager.
- Monitor the live operational dashboard: inventory value, pending approvals, active batches, attendance per shift, discrepancies, SLA breaches, partial fulfillments, expiry alerts, and AP balances.
- Manage the unified approval queue across all request types, resolving items by SLA priority.
- Oversee the attendance and shift management system, responding to fingerprint device failures within the 5-minute urgent alert window.
- Review the full audit trail across all modules, roles, and transaction types.
- Cover Inventory Manager responsibilities (goods receipt, dispatch, adjustments) when that role is genuinely unavailable.
- Exercise governed self-approval when operationally required, always fully audit-flagged.
### Permissions

| **CAPABILITY** | **ACCESS LEVEL** |
|---|---|
| **Branch POS request approval** | Full — General Manager exclusive; no other role approves this request type |
| **Kitchen raw material request approval** | Full — alternate approver alongside the relevant Kitchen Manager |
| **Inventory adjustment approval (all reason codes)** | Full — including exclusive access to THEFT |
| **Employee consumption approval** | Full — General Manager exclusive approver |
| **Kitchen discrepancy report decision** | Full — approve, modify, or reject |
| **Internal kitchen-to-kitchen transfer approval** | Full — General Manager exclusive; never self-approved by a Kitchen Manager |
| **Recipe data (both kitchens)** | Full — cross-kitchen view access, alongside the respective Kitchen Manager |
| **Attendance and shift management** | Full — exception handling, device failure response |
| **Audit trail** | Full — unrestricted search across all users, actions, modules, and entities |
| **Document repository (PurchaseInvoice, TransferVoucher)** | Full — search, view, export |
| **Inventory Manager duties (coverage)** | Full — goods receipt, dispatch, adjustment submission when covering for an unavailable Inventory Manager |

### Primary Objectives

- Maintain full-factory situational awareness at all times through the live dashboard.
- Meet or beat every approval SLA across Branch POS (4h), Kitchen raw material (2h), Employee consumption (24h), and Inventory adjustment (8 business hours) request types.
- Ensure zero unauthorized THEFT-code misuse by maintaining exclusive control of that reason code.
- Keep the factory's financial push to the Financial Department error-free and current.
- Maintain complete, unbroken audit accountability across every self-approval event factory-wide.
### Key Performance Indicators (KPIs)

| **KPI** | **TARGET / MEASUREMENT** |
|---|---|
| **Overall approval SLA compliance** | ≥ 95% across all four request/approval types |
| **Dashboard/notification response time to urgent alerts** | < 30 minutes from alert to acknowledged action |
| **Fingerprint device failure response time** | Within the 5-minute urgent alert window |
| **Audit trail review cadence** | Weekly review of all self-approval events across all roles |
| **Financial push failure rate** | 0% unresolved push failures older than 24 hours |
| **THEFT-reason-code adjustment frequency** | Tracked and reviewed monthly as a loss-prevention indicator |

### System Boundaries

- The General Manager approves virtually every transaction type in the system but does not perform the physical dispatch or production actions themselves — those remain with the Inventory Manager and Kitchen Manager respectively, except when explicitly covering for an unavailable Inventory Manager.
- The General Manager does not directly manage the Financial Department's ERP — all financial documents are pushed automatically; the GM's role is oversight and document review, not ERP administration.
- The General Manager cannot approve a request they are simultaneously required to have submitted under a role restriction that explicitly forbids self-approval for that specific transaction type (e.g., employee consumption is always submitted by the Inventory Manager, never by the GM, so there is no self-approval scenario for that specific type from the GM's side).
- The General Manager operates at the Administration Location conceptually, with cross-cutting visibility, but does not hold a dedicated physical Location like WAREHOUSE or KITCHEN in the data model — GM oversight applies system-wide.
- There is no formal purchase-requisition or supplier-negotiation module accessible to the General Manager in the MVP; sourcing decisions happen outside the system.

## 04.2  User Journey Map

The General Manager's day is approval-driven and dashboard-centric: a continuous cycle of monitoring the live operational picture, resolving the approval queue by SLA priority, and responding to escalations and alerts across every module in the system.

| **STEP** | **ACTION** | **SYSTEM FEEDBACK / NOTIFICATION** |
|---|---|---|
| **01** | Log in. Dashboard loads full-factory KPIs via real-time SignalR push: inventory value, pending approvals count, active batches, attendance per shift, discrepancies, SLA breaches, partial fulfillments, expiry alerts, AP balances, financial push log. | Dashboard renders within 2 seconds with live data across all Locations (Main Inventory, both Kitchens, Branch requests). |
| **02** | General Manager opens the unified Approval Queue, sorted by SLA countdown (most urgent first). | Queue shows request type, submitter, items, quantities in grams, deficiency status, SLA countdown color-coded, cost estimate, expiry info per line. |
| **03** | General Manager reviews a Branch POS request spanning multiple item types (finished food, spice product, direct distribution). | Full request visible in one view; classification validated automatically per line. |
| **04** | General Manager approves the request in full, partially (with mandatory reason per line), or rejects (with mandatory reason). | System generates TransferVouchers per line at WAC/effective cost. Requests transition to APPROVED, PARTIAL, or CANCELLED. Inventory Manager and/or Kitchen Manager notified to dispatch. |
| **05** | General Manager reviews a Kitchen raw material request routed for GM approval (Kitchen Manager did not self-approve). | Approves/rejects per the same logic as above; request enters the Inventory Manager's dispatch queue if approved. |
| **06** | General Manager reviews a pending inventory adjustment, noting the reason code and evidence. | If reason code is THEFT, General Manager is the only role that could have submitted it. For other codes, GM reviews the Inventory Manager's submission and evidence before deciding. |
| **07** | General Manager reviews a pending employee consumption record. | Approves or the record remains pending, accruing toward the 24-hour SLA escalation. |
| **08** | General Manager reviews a kitchen discrepancy report with photos and cost impact. | Approves, modifies the cost impact, or rejects with reasoning. |
| **09** | A fingerprint device failure alert fires. General Manager is notified within 5 minutes. | General Manager authorizes manual attendance recording until the device is restored. |
| **10** | General Manager reviews the notification center for SLA breaches across all request types. | Any request breaching SLA shows an urgent visual indicator; General Manager prioritizes these first in the next queue pass. |
| **11** | General Manager performs a periodic Audit Trail review, searching for self-approval events across all roles for the day. | AuditLog search returns all matching entries with before/after JSON, actor, and self-approval flags for review. |
| **12** | If the Inventory Manager is unavailable (e.g., on leave), General Manager covers goods receipt and dispatch duties directly for the day. | General Manager performs IM-UC-01 (goods receipt) and IM-UC-04/05 (dispatch) exactly as the Inventory Manager would; all actions attributed to the GM's user account with full audit trail. |

### Module Dependencies

- **Main Inventory module:** all inventory adjustments, employee consumption, and (when covering) goods receipt and dispatch actions.
- **Kitchen Operations module:** raw material request approval, discrepancy report decisions, internal transfer approvals.
- **Branch Requests module:** sole approval authority for all Branch POS requests.
- **Administration module:** dashboard, approval queue, notification center, document repository, attendance/shift management, audit trail — all are GM home-base tools.
- **Financial Department (external):** GM reviews the document repository and financial push log for anomalies, though the push itself is fully automated.
### Approval Flow Touchpoints

- Branch POS request: **General Manager is the sole approver** — no other role can approve this request type.
- Kitchen raw material request: **GM or Kitchen Manager** may approve (governed self-approval permitted for the Kitchen Manager).
- Inventory adjustment: **General Manager approves** (or Inventory Manager self-approves under governed conditions for non-THEFT codes); THEFT reason code is GM-submitted and effectively GM-approved by definition since only GM can select it.
- Employee consumption: **General Manager is the sole approver.**
- Kitchen discrepancy report: **General Manager decides** — approve, modify, or reject.
- Internal kitchen-to-kitchen transfer: **General Manager is the sole approver**, never self-approved by a Kitchen Manager.

## 04.3  Detailed Use Cases

### GM-UC-01  Approve, Partially Approve, or Reject a Branch POS Request

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Serve as the sole gatekeeper for all outbound goods to the 16 branches, ensuring correct classification, availability awareness, and SLA-compliant decisions. |
| **Actors** | General Manager (sole approver); Branch POS (requester); System (availability engine) |
| **Preconditions** | BranchRequest exists in AVAILABLE or DEFICIENT state, potentially mixing finished food, spice product, and direct-distribution lines. |
| **Trigger** | A Branch POS request enters the General Manager's approval queue. |
| **Main Success Flow** | 1. General Manager opens the request — full mixed-type request visible in one view.<br>2. Reviews each line's classification, quantity, and availability status.<br>3. For each line, decides: approve full, approve partial (mandatory reason), or reject (mandatory reason).<br>4. System validates classification per line before allowing approval.<br>5. System generates TransferVouchers per line at WAC or effective cost, using FEFO for warehouse-sourced lines.<br>6. Approved lines enter the dispatch queue for the Inventory Manager (direct distribution) and/or Kitchen Manager (finished food, spice product). |
| **Alternative Flows** | A. Request lines route to different fulfillers — GM's single approval action triggers parallel dispatch queues at both Main Inventory and the relevant Kitchen(s) simultaneously. |
| **Exception Flows** | E1. General Manager does not act within the 4-hour SLA — urgent escalation notification fires every 30 minutes.<br>E2. A line's classification does not validate against the requested item type — system blocks approval of that specific line until corrected or rejected.<br>E3. Stock for a line changed between submission and GM review — system re-displays current DEFICIENT/AVAILABLE status at the moment of decision. |
| **Postconditions** | Request transitions to APPROVED, PARTIAL, or CANCELLED. TransferVouchers generated for approved lines. Relevant fulfillers notified to dispatch. |
| **Business Rules** | The General Manager is the only role in the entire system authorized to approve a Branch POS request — this cannot be delegated, even under governed self-approval logic, since GM is not the submitter of branch requests (the branch itself is). |
| **Validation Rules** | Approved quantity per line cannot exceed the requested quantity. Partial approval and rejection both require a mandatory documented reason per line. |
| **Required Permissions** | General Manager: exclusive approval authority for this request type. |
| **Related Modules** | Branch Requests (state machine), Main Inventory, Kitchen Operations, Financial Department, Administration (SLA), Audit Log. |


### GM-UC-02  Approve a Kitchen Raw Material Request (as Alternate Approver)

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Provide approval coverage for kitchen raw material requests when the Kitchen Manager routes the request for General Manager decision rather than self-approving. |
| **Actors** | General Manager (approver); Kitchen Manager (submitter) |
| **Preconditions** | A KitchenRequest exists in AVAILABLE or DEFICIENT state and is routed to the General Manager's queue. |
| **Trigger** | A Kitchen Manager submits a raw material request without self-approving it. |
| **Main Success Flow** | 1. General Manager opens the request from the approval queue.<br>2. Reviews requested SKU, quantity, and availability status.<br>3. Approves full, approves partial (mandatory reason), or rejects (mandatory reason).<br>4. System generates StockMovement and TransferVoucher at WAC for approved lines.<br>5. Request transitions to APPROVED or PARTIAL, entering the Inventory Manager's dispatch queue; or CANCELLED if rejected. |
| **Alternative Flows** | A. General Manager notices the requested quantity seems disproportionate to typical production needs — GM may approve a reduced partial quantity with a documented operational reason rather than rejecting outright. |
| **Exception Flows** | E1. General Manager does not act within the 2-hour SLA — urgent escalation fires every 30 minutes.<br>E2. Stock availability changes between submission and GM review — system re-verifies and displays current status. |
| **Postconditions** | Request state updated; approved lines proceed to Inventory Manager dispatch. |
| **Business Rules** | This approval path exists as the alternate to Kitchen Manager self-approval — both are valid governance paths defined in PRD §02 (Approval governance). |
| **Validation Rules** | Approved quantity cannot exceed requested quantity. Reasons mandatory for partial/rejection. |
| **Required Permissions** | General Manager: full approval authority, functioning identically to Kitchen Manager approval for this request type. |
| **Related Modules** | Kitchen Operations, Main Inventory, Financial Department, Administration (SLA), Audit Log. |


### GM-UC-03  Approve Inventory Adjustment (Including Exclusive THEFT Reason Code)

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Provide the final governance checkpoint for all inventory adjustments, and serve as the only role authorized to formally record suspected theft. |
| **Actors** | General Manager (approver, and submitter for THEFT specifically); Inventory Manager (submitter for other reason codes) |
| **Preconditions** | An adjustment exists in a pending-approval state, or the General Manager is directly recording a THEFT-classified adjustment. |
| **Trigger** | An Inventory Manager submits a SPOILAGE / COUNT_VARIANCE / EXPIRY / OTHER adjustment for approval, or the General Manager identifies a suspected theft situation directly. |
| **Main Success Flow** | 1. For non-THEFT codes: General Manager opens the pending adjustment, reviews SKU, quantity, reason code, evidence, and calculated cost impact.<br>2. General Manager approves or rejects (mandatory reason if rejecting).<br>3. For THEFT: General Manager directly creates the adjustment, since this reason code is exclusively available to this role — no other user can select it, so the GM is effectively both submitter and the natural approving authority for this specific reason code.<br>4. Upon approval (any reason code), system deducts stock, recalculates WAC if needed, creates StockMovement (ADJUSTMENT), generates TransferVoucher, pushes to Financial Department. |
| **Alternative Flows** | A. General Manager is covering Inventory Manager duties entirely for the day — GM submits a SPOILAGE/COUNT_VARIANCE/EXPIRY/OTHER adjustment in the Inventory Manager's stead and self-approves, fully audit-flagged. |
| **Exception Flows** | E1. Evidence is missing or insufficient — General Manager rejects with a mandatory reason; no stock impact.<br>E2. Adjustment quantity exceeds current available stock — system blocks regardless of approver. |
| **Postconditions** | Approved adjustments deduct stock and generate financial documents. THEFT-classified adjustments carry particular scrutiny given their singular-role origin and are fully traceable in the audit trail. |
| **Business Rules** | THEFT is exclusively accessible to the General Manager — this is an absolute system constraint enforced at the API layer, not merely a UI restriction. |
| **Validation Rules** | Adjustment quantity must not exceed available stock. Evidence upload mandatory regardless of reason code, including THEFT. |
| **Required Permissions** | General Manager: approve all reason codes; exclusive submit access for THEFT. Inventory Manager: submit for the other four codes only. |
| **Related Modules** | Main Inventory, Administration (approval queue), Financial Department, Audit Log. |


### GM-UC-04  Approve Employee Consumption Record

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Provide the mandatory second-party check on daily factory staff consumption records before stock is deducted. |
| **Actors** | General Manager (sole approver); Inventory Manager (submitter) |
| **Preconditions** | An EMPLOYEE_CONSUMPTION record exists in a pending-approval state. |
| **Trigger** | Inventory Manager submits a daily employee consumption record. |
| **Main Success Flow** | 1. General Manager opens the pending record.<br>2. Reviews SKU and quantity per employee/aggregate.<br>3. Approves or the record accrues toward the 24-hour SLA.<br>4. Upon approval, system deducts stock via FEFO at WAC, creates StockMovement, generates TransferVoucher, pushes to Financial Department. |
| **Alternative Flows** | A. General Manager notices an unusually large consumption figure — no partial-approval mechanism exists for this specific transaction type in the MVP; GM either approves in full or does not act (no explicit reject flow is defined for employee consumption beyond simply not approving, though operationally GM would follow up with the Inventory Manager outside the system for correction). |
| **Exception Flows** | E1. General Manager does not act within 24 hours — urgent escalation notification fires. |
| **Postconditions** | Stock deducted only post-approval. StockMovement and TransferVoucher created. |
| **Business Rules** | Employee consumption is never self-approved by the Inventory Manager — General Manager approval is mandatory and exclusive for this transaction type. |
| **Validation Rules** | Not applicable beyond the original submission's own validation (IM-UC-03); GM's action is approve/pending, not a data-entry validation point. |
| **Required Permissions** | General Manager: sole approval authority. |
| **Related Modules** | Main Inventory, Administration (24h SLA), Financial Department, Audit Log. |


### GM-UC-05  Decide on a Kitchen Discrepancy Report

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Review cost-impacting kitchen production issues and determine the appropriate financial and stock treatment. |
| **Actors** | General Manager (decision-maker); Kitchen Manager (submitter) |
| **Preconditions** | A kitchen discrepancy report exists in a pending state with photo evidence attached. |
| **Trigger** | Kitchen Manager submits a discrepancy report. |
| **Main Success Flow** | 1. General Manager reviews the batch reference, discrepancy type, cost impact estimate, and photos.<br>2. General Manager chooses one of three actions: approve as submitted, modify the cost impact and approve, or reject.<br>3. If approved (as submitted or modified): system creates a StockMovement of type DISCREPANCY and generates a TransferVoucher at the approved cost impact.<br>4. If rejected: no stock or financial impact; Kitchen Manager notified. |
| **Alternative Flows** | A. General Manager requests additional evidence before deciding — no formal "request more information" state exists in the MVP; GM either rejects with a reason requesting resubmission, or approves/modifies based on available information. |
| **Exception Flows** | E1. Photos are insufficient to substantiate the claimed cost impact — General Manager rejects with a documented reason. |
| **Postconditions** | Report resolved to approved (with final cost impact recorded) or rejected. Kitchen Manager notified either way. |
| **Business Rules** | General Manager has exactly three possible decisions on a discrepancy report: approve, modify-and-approve, or reject. There is no fourth path. |
| **Validation Rules** | Modified cost impact, if applicable, must be a non-negative number. |
| **Required Permissions** | General Manager: exclusive decision authority for this transaction type. |
| **Related Modules** | Kitchen Operations, Main Inventory (StockMovement), Financial Department, Audit Log. |


### GM-UC-06  Monitor Live Dashboard and Manage the Unified Approval Queue

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Maintain complete, real-time situational awareness across the entire factory and efficiently work through all pending approvals in SLA priority order. |
| **Actors** | General Manager (viewer/actor) |
| **Preconditions** | General Manager is authenticated with an active session. |
| **Trigger** | General Manager logs in or returns to the dashboard view during the workday. |
| **Main Success Flow** | 1. Dashboard loads: inventory value, pending approvals count, active batches, attendance per shift, discrepancies, SLA breaches, partial fulfillments, expiry alerts, AP balances, financial push log — all via real-time SignalR push.<br>2. General Manager opens the unified Approval Queue.<br>3. Queue displays every pending item across all request/approval types, sorted by SLA countdown (color-coded green/amber/red).<br>4. General Manager works through the queue, taking action on each item per its respective use case (GM-UC-01 through GM-UC-05). |
| **Alternative Flows** | A. General Manager filters the queue by request type or SLA urgency to focus on the most time-sensitive items first. |
| **Exception Flows** | E1. SignalR connection drops — dashboard falls back to last-known state until reconnection; General Manager may need to manually refresh.<br>E2. Queue volume is unusually high (e.g., after a period of GM unavailability) — no batch-approval mechanism exists in the MVP; each item must be reviewed and actioned individually. |
| **Postconditions** | Dashboard and queue remain current for the session. All actionable items are visible in one unified location regardless of originating module. |
| **Business Rules** | The approval queue unifies all request types into a single prioritized view — General Manager does not need to navigate separately to Main Inventory, Kitchen Operations, or Branch Requests modules to find pending items. |
| **Validation Rules** | Not applicable — this is a monitoring and navigation use case; validation occurs within each individual approval action. |
| **Required Permissions** | General Manager: full unrestricted view and action access across all modules. |
| **Related Modules** | Administration (dashboard, approval queue, notification center), all transactional modules feeding into the queue. |


### GM-UC-07  Respond to Fingerprint Device Failure and Manage Attendance Exceptions

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Ensure attendance tracking continuity and accurate Financial Department push even when the biometric device is unavailable. |
| **Actors** | General Manager (responder); System (device monitoring) |
| **Preconditions** | A fingerprint device used for shift clock-in/out becomes unreachable. |
| **Trigger** | System detects the fingerprint device is unreachable. |
| **Main Success Flow** | 1. System sends an urgent alert to the General Manager within 5 minutes of detecting the failure.<br>2. General Manager authorizes manual attendance recording for affected employees until the device is restored.<br>3. Manual entries are recorded with the same AttendanceRecord structure: clock_in, clock_out, shift_id, status, computed_hours, break_minutes, anomaly_flag.<br>4. Once the device is restored, normal fingerprint-based clock-in/out resumes.<br>5. Daily attendance push to the Financial Department continues regardless of manual vs. biometric entry method. |
| **Alternative Flows** | A. Device failure is brief (resolved within minutes) — minimal manual intervention needed; only the affected clock-in/out window requires manual recording. |
| **Exception Flows** | E1. Device failure persists for an extended period (e.g., a full shift) — General Manager must ensure manual entries are recorded consistently for every affected employee to avoid attendance anomalies.<br>E2. Manual entry is not made for an employee during the outage window — that employee's AttendanceRecord may show an anomaly_flag requiring GM review and correction. |
| **Postconditions** | Attendance continuity maintained. Daily push to Financial Department is not disrupted by the device outage, provided manual entries are completed. |
| **Business Rules** | The urgent alert for device failure is bound to a strict 5-minute detection-to-notification window — this is one of the tightest SLA commitments in the entire system. |
| **Validation Rules** | Manual attendance entries follow the same structural validation as biometric entries (valid shift_id, logical clock_in/clock_out ordering). |
| **Required Permissions** | General Manager: exclusive authority to authorize and manage manual attendance recording during device outages. |
| **Related Modules** | Administration (Shift, ShiftAssignment, AttendanceRecord), Financial Department (daily attendance push), Notifications. |


### GM-UC-08  Review the Audit Trail

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Maintain unrestricted oversight of every action taken across the entire system, with particular attention to self-approval events and sensitive transaction types. |
| **Actors** | General Manager (reviewer) |
| **Preconditions** | AuditLog contains entries from ongoing system operation. |
| **Trigger** | General Manager conducts a periodic review, investigates a specific concern, or responds to an external audit request. |
| **Main Success Flow** | 1. General Manager opens the Audit Trail search.<br>2. Filters by user, action, module, date range, and/or entity type.<br>3. Reviews matching entries: actor, action, affected entity, before/after JSON, is_self_approval flag, idempotency_key, timestamp.<br>4. General Manager may export findings for external reporting (e.g., to ownership or auditors). |
| **Alternative Flows** | A. General Manager specifically filters for is_self_approval = true entries across all roles to conduct a governance review of self-approved transactions.<br>B. General Manager investigates a specific SKU's full movement history in response to a discrepancy or external question. |
| **Exception Flows** | E1. Search returns an unmanageably large result set for a broad query — General Manager narrows filters (date range, module, entity type) to focus the review. |
| **Postconditions** | Audit findings reviewed; any concerns escalated procedurally outside the system (e.g., staff conversation, policy update) since the AuditLog itself is append-only and cannot be modified. |
| **Business Rules** | The AuditLog is append-only and immutable — even the General Manager cannot edit or delete audit entries. Review is investigative, never corrective at the audit-record level. |
| **Validation Rules** | Not applicable — read-only search and review use case. |
| **Required Permissions** | General Manager: unrestricted search access across all users, actions, modules, and entities system-wide. |
| **Related Modules** | Administration (Audit Trail), all modules as source of audited events. |


### GM-UC-09  Exercise Governed Self-Approval

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Allow the General Manager to keep operations moving on transaction types where GM holds both submit and approve permission, without compromising accountability. |
| **Actors** | General Manager (submitter and approver in this scenario) |
| **Preconditions** | General Manager both submits and would need to approve a transaction type where this role holds both permissions (e.g., a THEFT-classified adjustment, which only GM can submit and which GM would naturally also approve). |
| **Trigger** | A transaction type inherently places the General Manager as both the natural submitter and approver (most notably THEFT-classified adjustments), or GM is covering Inventory Manager duties and submits a transaction that would normally require GM approval from a different party. |
| **Main Success Flow** | 1. General Manager submits the transaction (e.g., THEFT adjustment, or an adjustment submitted while covering for the Inventory Manager).<br>2. General Manager, as the only available/authorized approver, approves the same transaction.<br>3. System detects submitter_id == approver_id and sets is_self_approval = true.<br>4. Full before/after state JSON captured.<br>5. Transaction completes exactly as it would under two-party approval. |
| **Alternative Flows** | A. A second General Manager account exists (unlikely in a single-factory MVP context, but architecturally possible) — that second GM could approve instead, avoiding self-approval; however, the MVP scope assumes a single GM per factory. |
| **Exception Flows** | E1. Not applicable — the General Manager holds broad approval authority across nearly all transaction types by design, so self-approval blocking scenarios (as seen with the Inventory Manager and employee consumption) are rare for this role, occurring primarily where the data model strictly assigns approval to a different named role than GM. |
| **Postconditions** | AuditLog entry permanently flagged is_self_approval = true. |
| **Business Rules** | Self-approval is never silent, regardless of role — the same governance rule that applies to Inventory Manager and Kitchen Manager self-approval applies equally to the General Manager. |
| **Validation Rules** | System validates the acting user holds both submit and approve permission for the transaction type. |
| **Required Permissions** | General Manager: governed self-approval across the transaction types this role is authorized for. |
| **Related Modules** | Administration (approval queue), Audit Log. |


### GM-UC-10  Cover Inventory Manager Duties When Unavailable

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Ensure continuity of Main Inventory operations (goods receipt, dispatch, adjustments) when the Inventory Manager is genuinely unavailable, preventing operational disruption. |
| **Actors** | General Manager (acting as Inventory Manager) |
| **Preconditions** | The Inventory Manager is unavailable (leave, absence, or other operational reason). General Manager has the necessary system access to perform Inventory Manager functions. |
| **Trigger** | A time-sensitive Main Inventory action (goods receipt, dispatch, adjustment) is required and the Inventory Manager cannot perform it. |
| **Main Success Flow** | 1. General Manager performs the required action directly — e.g., records a goods receipt (as in IM-UC-01) or dispatches an approved kitchen/branch request (as in IM-UC-04/05).<br>2. All standard validation and business rules for the transaction type apply identically regardless of which role performs the action.<br>3. If the action is normally submitted by Inventory Manager and approved by General Manager (e.g., an adjustment), General Manager both submits and approves — triggering governed self-approval (GM-UC-09).<br>4. System records the General Manager as the acting user for all resulting entities and audit entries. |
| **Alternative Flows** | A. Coverage is only partial (e.g., GM handles goods receipt but a second staff member with appropriate access handles dispatch) — not formally modeled as a distinct workflow; each action is simply attributed to whichever authorized user performs it. |
| **Exception Flows** | E1. General Manager, while covering, encounters a scenario requiring specialized Inventory Manager judgment (e.g., unusual FEFO batch conflict) — handled using the same system logic and rules as if the Inventory Manager were performing the action; no special GM-covering-mode exists in the system beyond standard permission access. |
| **Postconditions** | Main Inventory operations continue without disruption. All actions fully attributed and audit-logged under the General Manager's user account for the coverage period. |
| **Business Rules** | There is no formal "acting as" system mode — the General Manager simply uses their own standing permissions, which include full Inventory Manager capability by design, since PRD §02 explicitly states the GM covers when the Inventory Manager is unavailable. |
| **Validation Rules** | Identical to the underlying use case being performed (IM-UC-01, IM-UC-02, IM-UC-04, IM-UC-05, etc.). |
| **Required Permissions** | General Manager: full Inventory Manager capability is inherently included in the GM permission set. |
| **Related Modules** | Main Inventory, Administration, Financial Department, Audit Log. |


### GM-UC-11  Manage SLA Escalations Across All Request Types

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Ensure no approval decision is silently missed by responding promptly to escalating urgent notifications as SLA windows approach and breach. |
| **Actors** | General Manager (responder); System (escalation engine) |
| **Preconditions** | A pending request or approval item exists with an associated SLA window. |
| **Trigger** | An SLA window is approached or breached for any of the four SLA-governed transaction types: Branch POS request (4h), Kitchen raw material (2h), Employee consumption (24h), Inventory adjustment (8 business hours). |
| **Main Success Flow** | 1. System monitors elapsed time since submission for each pending item.<br>2. As the SLA window is breached, system fires an urgent escalation notification to the General Manager.<br>3. For Branch POS and Kitchen raw material requests specifically, escalation repeats every 30 minutes until resolved.<br>4. General Manager prioritizes SLA-breached items at the top of the approval queue and takes action.<br>5. Upon action (approve/partial/reject), the escalation stops. |
| **Alternative Flows** | A. Multiple SLA-breached items accumulate simultaneously (e.g., after a period of GM being away from the system) — General Manager works through them by breach severity and business priority once returning to the queue. |
| **Exception Flows** | E1. General Manager remains unavailable well beyond all SLA windows — no further escalation tier exists beyond the General Manager in the current MVP; this role is the final escalation point for these transaction types. |
| **Postconditions** | All SLA-breached items are visible and actionable; escalation notifications cease once the General Manager acts. |
| **Business Rules** | Escalation intervals and SLA windows are fixed per PRD §06.3: Branch POS (4h, 30-min repeat), Kitchen raw material (2h, 30-min repeat), Employee consumption (24h), Inventory adjustment (8 business hours). |
| **Validation Rules** | Not applicable — this is a monitoring/notification use case. |
| **Required Permissions** | General Manager: sole recipient of these escalation notifications, being the approver for all four transaction types (directly or as alternate approver). |
| **Related Modules** | Administration (notification center, SLA engine), Branch Requests, Kitchen Operations, Main Inventory. |


### GM-UC-12  Approve Internal Kitchen-to-Kitchen Transfer

| **ATTRIBUTE** | **DETAIL** |
|---|---|
| **Goal** | Provide the mandatory, non-delegable approval for stock movements between the Spices Kitchen and Main Kitchen. |
| **Actors** | General Manager (sole approver); Kitchen Manager (initiator, either kitchen) |
| **Preconditions** | An internal transfer request exists (typically Spices Kitchen → Main Kitchen) with sufficient finished stock at the source kitchen. |
| **Trigger** | A Kitchen Manager initiates an internal transfer between the two kitchens. |
| **Main Success Flow** | 1. General Manager reviews the transfer: source kitchen, destination kitchen, SKU, quantity in grams.<br>2. General Manager approves or rejects.<br>3. Upon approval, system executes via the standard StockMovement engine, generates a TransferVoucher at effective cost/g, and pushes it to the Financial Department. |
| **Alternative Flows** | A. Transfer direction is reversed (Main Kitchen → Spices Kitchen, if operationally needed) — same approval requirement and logic applies regardless of direction. |
| **Exception Flows** | E1. Source kitchen's finished stock is insufficient for the requested transfer quantity — system blocks; General Manager cannot approve a transfer the underlying stock cannot support. |
| **Postconditions** | Stock moved between kitchens upon approval; TransferVoucher pushed to Financial Department; both Kitchen Managers notified. |
| **Business Rules** | This is the one kitchen-related transaction type that is never subject to Kitchen Manager self-approval under any operational condition — General Manager approval is structurally mandatory. |
| **Validation Rules** | Transfer quantity cannot exceed available finished stock at the source kitchen. |
| **Required Permissions** | General Manager: exclusive, non-delegable approval authority. |
| **Related Modules** | Kitchen Operations, Financial Department, Audit Log. |


## 04.4  Scenario Library

The following table enumerates every realistic operational scenario for this persona, including happy paths, error handling, approval/rejection paths, and irregular operating conditions.

| **ID** | **CATEGORY** | **SCENARIO → SYSTEM BEHAVIOR** |
|---|---|---|
| **GM-SC-01** | Happy Path | **Standard branch request approval within SLA.** Branch submits a mixed request; GM reviews and approves in full within the 4-hour SLA; dispatch proceeds smoothly across both Main Inventory and Kitchen. |
| **GM-SC-02** | Happy Path | **Routine THEFT-classified adjustment identified and recorded.** General Manager directly identifies and records a THEFT adjustment with full evidence; stock deducted upon GM's own approval action. |
| **GM-SC-03** | Error Handling | **GM attempts to approve a branch request line with invalid classification.** System blocks approval of that specific line until the classification issue is corrected or the line is rejected outright. |
| **GM-SC-04** | Error Handling | **Financial push failure appears in the notification center.** GM reviews the failed push in the Administration notification center; system automatically retries; GM monitors for resolution. |
| **GM-SC-05** | Approval/Rejection | **GM rejects a kitchen discrepancy report due to insufficient evidence.** Kitchen Manager's submitted photos do not substantiate the claimed cost impact; GM rejects with a documented reason; no stock or financial impact. |
| **GM-SC-06** | Approval/Rejection | **GM modifies and approves a discrepancy report's cost impact.** GM reviews the submission and determines the actual cost impact is lower than claimed; approves with a modified value; TransferVoucher reflects the modified amount. |
| **GM-SC-07** | Inventory Shortage | **GM approves a DEFICIENT branch request line as partial.** Line shows insufficient stock; GM approves the available partial quantity with a documented reason rather than rejecting outright, keeping the branch partially supplied. |
| **GM-SC-08** | Inventory Shortage | **GM must decide between competing DEFICIENT requests from two different branches for the same SKU.** No automatic prioritization exists; GM makes a judgment call based on operational priority and approves/partials each request independently. |
| **GM-SC-09** | Overstock | **GM notices unusually high finished-goods stock at a kitchen during dashboard review.** No overstock alert exists in the MVP; GM identifies this visually via the dashboard and may informally direct increased branch dispatch to draw down the surplus. |
| **GM-SC-10** | Stock Adjustment | **GM approves a large COUNT_VARIANCE adjustment following a full physical stocktake.** Inventory Manager submits several count variances after a comprehensive count; GM reviews each individually, approving those with adequate evidence. |
| **GM-SC-11** | Production Delay | **GM notices a kitchen raw material request has breached its 2-hour SLA while GM was in a meeting.** Escalation notifications accumulated every 30 minutes; GM returns to the queue, sees the SLA-breach indicator, and approves immediately, restarting the dispatch chain. |
| **GM-SC-12** | Recipe Modification (GM Visibility) | **GM reviews a Kitchen Manager's new recipe version for cost implications.** GM has cross-kitchen recipe view access; reviews the updated BOM and cooking loss factors alongside the Kitchen Manager, though recipe creation itself remains the Kitchen Manager's action. |
| **GM-SC-13** | Wastage Recording (GM Oversight) | **GM reviews the cumulative EXPIRY adjustment total for the month during a dashboard review.** GM uses the dashboard's expiry alert and adjustment history to assess whether wastage levels are within acceptable operational bounds. |
| **GM-SC-14** | Inventory Reconciliation | **GM oversees a full-factory reconciliation exercise spanning Main Inventory and both kitchens.** GM reviews and approves multiple COUNT_VARIANCE adjustments from the Inventory Manager while cross-referencing kitchen discrepancy reports for the same period. |
| **GM-SC-15** | Transfer Request | **GM approves an internal Spices Kitchen to Main Kitchen transfer ahead of a large production run.** Spices Kitchen Manager initiates the transfer in advance of anticipated need; GM approves promptly to avoid delaying the Main Kitchen's production schedule. |
| **GM-SC-16** | Purchase Request (Out-of-Scope Clarification) | **GM is asked whether the system can generate a formal purchase order to a supplier.** No purchase-order or requisition module exists in the MVP; GM confirms this is handled entirely outside the system, with goods receipt (IM-UC-01) as the only system touchpoint for supplier transactions. |
| **GM-SC-17** | Audit Situation | **GM conducts a scheduled weekly review of all self-approval events across all three roles.** GM filters the AuditLog for is_self_approval = true entries from the past 7 days, reviewing each for operational justification. |
| **GM-SC-18** | Shift Change | **GM manages an attendance anomaly caused by a shift handover during a fingerprint device outage.** Device failure alert fires during a shift change; GM authorizes manual attendance recording for both outgoing and incoming shift employees to avoid anomaly flags. |
| **GM-SC-19** | Emergency Override | **GM fast-tracks a critical branch request outside normal SLA expectations due to a reported stockout.** Branch reports an urgent shortage; GM immediately reviews and approves ahead of other queued items, even those with earlier submission times. |
| **GM-SC-20** | Offline / Interrupted Workflow | **GM's session drops while mid-review of a large branch request with many lines.** Approval action had not yet been submitted; GM re-authenticates and re-reviews the request from the approval queue; no partial approval was recorded since the action was never completed. |
| **GM-SC-21** | Concurrent User Actions | **GM and a covering staff member (hypothetically) both attempt to act on the same pending approval.** Single-GM MVP scope means this scenario is unlikely, but the system's atomic transaction handling ensures only the first completed approval action is recorded; the second attempt would see the request already in a post-approval state. |
| **GM-SC-22** | Permission Restriction (Self-Check) | **GM attempts to approve an employee consumption record they themselves submitted while covering for the Inventory Manager.** This is explicitly permitted as governed self-approval when GM is covering Inventory Manager duties; system flags is_self_approval=true rather than blocking, since GM holds both submit (while covering) and approve permission for this transaction type. |
| **GM-SC-23** | Invalid Data Entry | **GM attempts to approve a partial quantity greater than the originally requested quantity.** System blocks the action; approved quantity can never exceed requested quantity regardless of approver role. |
| **GM-SC-24** | Recovery Scenario | **An adjustment was approved in error and GM needs to correct the resulting stock position.** No formal reversal workflow exists for an already-approved adjustment; GM (or Inventory Manager) submits a new offsetting OTHER-classified adjustment, which GM then approves, to correct the stock position with full audit traceability of both transactions. |
| **GM-SC-25** | Cross-Role Coverage | **Inventory Manager is on leave for a full week; GM performs all Main Inventory duties directly.** GM personally records all goods receipts and dispatches for the week; all resulting adjustments requiring approval are self-approved by GM under governed self-approval rules, fully audit-flagged throughout. |


## 04.5  Decision Trees

### Decision Tree — Branch POS Request Approval Decision

```
START: Branch POS request enters GM approval queue
|
+-- Review each line's classification and availability
|
+-- For each line, GM decides:
|     +-- Sufficient stock, operationally justified
|     |     -> APPROVE FULL quantity
|     +-- Insufficient stock OR reduced quantity justified
|     |     -> APPROVE PARTIAL (mandatory reason)
|     +-- Not operationally justified / invalid classification
|           -> REJECT (mandatory reason)
|
+-- System validates classification per approved line
|     +-- Valid   -> TransferVoucher generated; dispatch queued
|     +-- Invalid -> Line approval blocked until corrected
|
+-- 4-hour SLA elapsed without full resolution?
      +-- YES -> Urgent escalation every 30 minutes until resolved
```

### Decision Tree — Inventory Adjustment Reason Code Authority

```
START: Adjustment reason code needed
|
+-- Is this suspected deliberate misappropriation (theft)?
|     +-- YES -> ONLY General Manager may select THEFT.
|     |          GM submits and the transaction proceeds
|     |          with GM as the recorded actor.
|     +-- NO  -> continue
|
+-- Reason is SPOILAGE / COUNT_VARIANCE / EXPIRY / OTHER
      +-- Submitted by: Inventory Manager (or GM if covering)
      +-- Approved by:  General Manager
      |                 (or Inventory Manager self-approval
      |                  under governed conditions)
      +-- GM reviews evidence and cost impact before deciding:
            +-- APPROVE -> stock deducted, WAC recalculated
            +-- REJECT (mandatory reason) -> no stock impact
```

## 04.6  Cross-Module Interactions

Every action performed by this persona propagates across the following modules. This table documents the downstream effect of each primary action.

| **ACTION** | **INVENTORY / STOCK** | **KITCHEN / PRODUCTION** | **FINANCE (WAC / AP)** | **AUDIT LOG** | **NOTIFICATIONS** |
|---|---|---|---|---|---|
| **Approve Branch POS request** | Stock deducted at Main Inventory (direct-distribution lines) via FEFO | Kitchen finished stock deducted (food/spice lines) via FEFO | TransferVouchers per line at WAC/effective cost | Approval decision + classification validation logged | Inventory Manager and/or Kitchen Manager notified to dispatch |
| **Approve Kitchen raw material request** | Stock deducted at Main Inventory via FEFO | KitchenRequest -> APPROVED/PARTIAL | StockMovement + TransferVoucher at WAC | Approval decision logged | Inventory Manager notified to dispatch |
| **Approve inventory adjustment (incl. THEFT)** | Stock deducted; WAC recalculated if needed | No effect | TransferVoucher generated; pushed to Finance Dept | Full before/after JSON with approver = GM | Submitter notified of decision |
| **Approve employee consumption** | Stock deducted via FEFO at WAC | No effect | TransferVoucher generated | Approval logged | Inventory Manager notified |
| **Decide kitchen discrepancy report** | No direct Main Inventory effect | StockMovement type DISCREPANCY created if approved | TransferVoucher generated if approved | Decision (approve/modify/reject) logged | Kitchen Manager notified of outcome |
| **Approve internal kitchen transfer** | No Main Inventory effect | Source kitchen stock decreases; destination increases | TransferVoucher at effective cost/g | Approval logged (GM exclusive) | Both kitchen managers notified |
| **Cover Inventory Manager duties** | Goods receipt / dispatch / adjustment performed directly by GM | Kitchen dispatch proceeds normally as recipient | Standard financial documents generated, actor = GM | Full audit trail attributed to GM account | Standard notifications per underlying use case |
| **Respond to fingerprint device failure** | No effect | No effect | Daily attendance push continues via manual entries | AttendanceRecord anomaly handling logged | 5-minute urgent alert to GM |
| **Review audit trail** | No effect (read-only) | No effect (read-only) | No effect (read-only) | Search/export action itself may be logged | None |


## 04.7  Business Rules

- **BR-GM-01:** The General Manager is the sole approver for Branch POS requests — this authority cannot be delegated to any other role.
- **BR-GM-02:** The THEFT reason code is exclusively accessible to the General Manager, enforced at the API layer, not merely the UI.
- **BR-GM-03:** Internal kitchen-to-kitchen transfers always require General Manager approval and can never be self-approved by a Kitchen Manager.
- **BR-GM-04:** Employee consumption records always require General Manager approval — this is never self-approved by the Inventory Manager under any circumstance.
- **BR-GM-05:** Every self-approved transaction by the General Manager (where applicable) is permanently and explicitly flagged in the AuditLog with full before/after JSON.
- **BR-GM-06:** The General Manager inherently holds full Inventory Manager capability to enable coverage when that role is unavailable — there is no separate "covering mode" in the system; standing permissions simply include this capability.
- **BR-GM-07:** SLA windows are fixed: Branch POS request 4 hours, Kitchen raw material request 2 hours, Employee consumption 24 hours, Inventory adjustment 8 business hours — with 30-minute repeat escalation for the first two.
- **BR-GM-08:** The fingerprint device failure alert must reach the General Manager within 5 minutes of detection — the tightest SLA in the system.
- **BR-GM-09:** The AuditLog is append-only and immutable even to the General Manager — no audit entry can ever be edited or deleted by any role.
- **BR-GM-10:** A kitchen discrepancy report has exactly three possible General Manager decisions: approve, modify-and-approve, or reject — no fourth path exists.
- **BR-GM-11:** Partial approval and rejection, across every transaction type the General Manager governs, always require a mandatory documented reason.
- **BR-GM-12:** The General Manager has full cross-kitchen recipe view access, unlike Kitchen Managers who are scoped strictly to their own kitchen.
## 04.8  Validation Rules

| **FIELD / CHECK** | **VALIDATION RULE** | **SYSTEM RESPONSE ON FAILURE** |
|---|---|---|
| **Approved quantity (any request type)** | Cannot exceed the originally requested quantity | Submission blocked |
| **Partial approval reason** | Mandatory documented reason for any partial approval across all governed transaction types | Submission blocked without reason |
| **Rejection reason** | Mandatory documented reason for any rejection across all governed transaction types | Submission blocked without reason |
| **THEFT reason code selection** | Only selectable by a General Manager user account; validated server-side, not just client-side | API rejects the request for any other role attempting direct submission |
| **Internal transfer quantity** | Cannot exceed available finished stock at the source kitchen | Submission blocked with insufficient-stock error |
| **Discrepancy report modified cost impact** | Must be a non-negative number if General Manager modifies the submitted value | Submission blocked if negative |
| **Manual attendance entry (device failure)** | Must follow the same structural validation as biometric entries (valid shift_id, logical clock_in/clock_out ordering) | Submission blocked if clock_out precedes clock_in |
| **Self-approval eligibility** | System validates the acting user holds both submit and approve permission for the specific transaction type before allowing self-approval | Self-approval path blocked if permission mismatch detected |
| **Idempotency key (GM-initiated transactions while covering)** | Mandatory on every mutating request regardless of which role performs the action | Server rejects requests without a valid idempotency key |


## 04.9  Exception and Edge Cases

These cases cover boundary conditions, concurrency, offline operation, invalid data entry, permission restrictions, and recovery paths.

| **ID** | **EDGE CASE** | **EXPECTED SYSTEM BEHAVIOR** | **RESOLUTION PATH** |
|---|---|---|---|
| **GM-EC-01** | General Manager is unavailable and no designated backup exists for a critical SLA-bound approval (e.g., branch stockout). | No secondary GM role or delegation mechanism exists in the MVP. | Operational escalation must occur outside the system (phone call, in-person); this is a genuine MVP scope limitation with no in-system resolution path. |
| **GM-EC-02** | A THEFT-classified adjustment is submitted and there is a factory ownership question about whether the GM account itself might be compromised. | The system has no secondary reviewer or dual-control mechanism for THEFT adjustments — GM is the sole authority by design. | This is a recognized MVP limitation; any concern about GM account integrity must be handled through account security procedures outside the application (e.g., credential rotation, access review by IT/ownership). |
| **GM-EC-03** | Two Branch POS requests with identical SLA urgency compete for GM's immediate attention. | The approval queue sorts by SLA countdown but does not enforce a strict single-item-at-a-time workflow. | GM manually prioritizes based on business judgment; both remain visible and actionable in the queue simultaneously. |
| **GM-EC-04** | General Manager approves a request, but the underlying stock changes (depletes) in the brief window between approval click and system processing. | System re-verifies availability at the moment of processing, not just at initial queue display. | If stock is no longer sufficient, the system alerts the GM/approver rather than silently completing an impossible dispatch. |
| **GM-EC-05** | Fingerprint device failure alert is missed because the General Manager's session was inactive at the moment of the 5-minute notification window. | Notification remains in the notification center regardless of session activity at the time it was generated. | GM sees the alert upon next login, though the 5-minute SLA for initial notification delivery itself is unaffected — only GM's response time is delayed by their own availability. |
| **GM-EC-06** | General Manager attempts to approve an internal kitchen transfer where the source and destination kitchen are the same (data entry error). | No explicit same-kitchen validation is described in the MVP; this would be an unusual and likely erroneous submission. | Kitchen Manager should not be able to select an identical source and destination in the UI; if it occurs, GM should reject with a reason citing the data error. |
| **GM-EC-07** | General Manager, while covering Inventory Manager duties, encounters a WAC price-spike alert triggered by their own goods receipt entry. | Alert logic is identical regardless of which role recorded the triggering receipt. | GM receives the alert as both the acting Inventory Manager and the standard GM recipient — effectively a single notification, not duplicated, since GM is already a standard recipient of this alert type. |
| **GM-EC-08** | A kitchen discrepancy report and a related inventory adjustment are submitted for what turns out to be the same underlying incident (e.g., a spoilage event that affected both raw material at the kitchen and a related Main Inventory batch). | No cross-linking mechanism exists between KitchenDiscrepancy reports and Main Inventory adjustments in the MVP data model. | General Manager manually cross-references both submissions during review to ensure consistent treatment and avoid double-counting cost impact. |
| **GM-EC-09** | General Manager attempts to review the audit trail for a date range spanning a period before the system was live (pre-launch). | No AuditLog entries exist for that period since the system had no operational data. | Search returns an empty result set for the pre-launch portion of the requested range; no error occurs, simply no matching data. |
| **GM-EC-10** | General Manager's approval action for a Branch POS request partially succeeds (some lines processed) before a system error interrupts the remainder. | Atomic transaction handling at the individual line level (each line's TransferVoucher generation is its own transaction) means already-processed lines remain valid. | GM reviews the request status after the interruption; unprocessed lines remain in their pre-approval state and must be re-actioned. |
| **GM-EC-11** | General Manager attempts to grant themselves an approval permission they do not currently hold (e.g., testing system boundaries). | Permission model is fixed per role definition in the MVP; there is no self-service permission elevation mechanism. | Any permission changes require System Administrator action outside the General Manager's own capability, per the role-based access model. |
| **GM-EC-12** | A Branch POS request's SLA breach escalation fires while the General Manager is actively reviewing a different, unrelated request. | Notifications are independent of the GM's current screen/context; the escalation still fires and appears in the notification center. | GM sees the new urgent notification upon completing the current review or via the persistent notification center indicator. |


## 04.10  Acceptance Criteria

Given/When/Then acceptance criteria for the major use cases in this chapter, to support QA test-case authoring directly from this specification.

**GM-UC-01 — Approve Branch POS Request**

- Given a Branch POS request with mixed item types, When the General Manager approves the request in full, Then TransferVouchers are generated per line at WAC/effective cost and the request transitions to APPROVED.
- Given the General Manager does not act within the 4-hour SLA, When the SLA window elapses, Then an urgent escalation notification fires and repeats every 30 minutes until resolved.
- Given a line's classification does not validate, When the General Manager attempts to approve that line, Then the system blocks approval of that specific line until corrected or rejected.
**GM-UC-03 — Approve Inventory Adjustment (Including THEFT)**

- Given the General Manager selects the THEFT reason code, When the adjustment is submitted, Then the system accepts it since this role is the exclusive authorized submitter for this reason code.
- Given any other role attempts to select THEFT via direct API manipulation, When the request is sent, Then the system rejects it with a permission error regardless of client-side manipulation.
- Given the General Manager approves a non-THEFT adjustment submitted by the Inventory Manager, When approval is confirmed, Then stock is deducted, WAC recalculated if needed, and a TransferVoucher pushed to the Financial Department.
**GM-UC-07 — Respond to Fingerprint Device Failure**

- Given a fingerprint device becomes unreachable, When the system detects the failure, Then an urgent alert is sent to the General Manager within 5 minutes.
- Given manual attendance recording is authorized, When entries are made during the outage, Then they follow the same AttendanceRecord structure and validation as biometric entries.
**GM-UC-09 — Exercise Governed Self-Approval**

- Given the General Manager both submits and approves an eligible transaction, When the approval action is recorded, Then the AuditLog entry is flagged is_self_approval = true with full before/after state captured.
**GM-UC-12 — Approve Internal Kitchen-to-Kitchen Transfer**

- Given a Kitchen Manager initiates a transfer within available finished stock, When the General Manager approves, Then stock moves between kitchens and a TransferVoucher is pushed to the Financial Department at effective cost/g.
- Given a Kitchen Manager attempts to self-approve an internal transfer, When the approval action is attempted, Then the system blocks it since this approval is exclusively reserved for the General Manager.


# 05  Appendix — Cross-Persona Interaction Summary

The three personas documented in this specification do not operate in isolation. This appendix consolidates the hand-off points between Inventory Manager, Kitchen Manager, and General Manager into a single reference view, useful for validating end-to-end workflow completeness during implementation review.

## 5.1  Hand-Off Matrix

| **TRANSACTION** | **INITIATED BY** | **APPROVED BY** | **EXECUTED BY** |
|---|---|---|---|
| **Goods receipt** | Inventory Manager | N/A — no approval required | Inventory Manager |
| **Inventory adjustment (SPOILAGE/COUNT_VARIANCE/EXPIRY/OTHER)** | Inventory Manager | General Manager (or self-approval) | System (on approval) |
| **Inventory adjustment (THEFT)** | General Manager | General Manager (exclusive) | System (on approval) |
| **Employee consumption** | Inventory Manager | General Manager (exclusive) | System (on approval) |
| **Kitchen raw material request** | Kitchen Manager | GM or Kitchen Manager (self-approval) | Inventory Manager (dispatch) |
| **Branch POS request** | Branch POS (external) | General Manager (exclusive) | Inventory Manager and/or Kitchen Manager (dispatch) |
| **Kitchen discrepancy report** | Kitchen Manager | General Manager (approve/modify/reject) | System (on approval) |
| **Internal kitchen transfer** | Kitchen Manager (either kitchen) | General Manager (exclusive) | System (on approval) |
| **Recipe creation/versioning** | Kitchen Manager | N/A — no approval required | Kitchen Manager |
| **Production batch** | Kitchen Manager | N/A — BOM deviation acknowledgment required if flagged | Kitchen Manager |

## 5.2  Shared System Constants

| **CONSTANT** | **VALUE** | **APPLIES TO** |
|---|---|---|
| **Low-stock threshold** | 5,000 g (5 KG) — fixed, not configurable per SKU | Inventory Manager, General Manager |
| **Expiry alert window** | 7 days (configurable) | Inventory Manager, General Manager |
| **WAC price-spike threshold** | 15% vs. 30-day average (configurable) | Inventory Manager, General Manager |
| **BOM deviation threshold** | ±10% (configurable) | Kitchen Manager |
| **Branch POS request SLA** | 4 hours, 30-min repeat escalation | General Manager |
| **Kitchen raw material request SLA** | 2 hours, 30-min repeat escalation | General Manager, Kitchen Manager |
| **Employee consumption SLA** | 24 hours | General Manager |
| **Inventory adjustment SLA** | 8 business hours | General Manager |
| **Delivery failure alert** | 48 hours with no delivery | Inventory Manager, Kitchen Manager, General Manager |
| **Fingerprint device failure alert** | 5 minutes | General Manager |
| **Idempotency key retention** | 24 hours (server-stored result for duplicate detection) | All personas |

## 5.3  Absolute System Boundaries (All Personas)

- There is no formal purchase-requisition or purchase-order module in the MVP — all supplier sourcing decisions happen outside the system; the goods receipt is the only system touchpoint.
- There is no ingredient substitution mechanism — recipe BOM lines reference fixed SKUs only.
- There is no overstock ceiling alert — the system only alerts on low stock, not excess stock.
- There is no court holiday / operational calendar concept in the factory context — not applicable to this system.
- The AuditLog is append-only and immutable for every role, including the General Manager — no audit entry can ever be edited or deleted.
- Stock is never soft-reserved anywhere in the system — availability is always informational at submission and re-verified strictly at approval and dispatch.
- Self-approval, wherever permitted, is never silent — it is always explicitly flagged in the immutable audit trail with full before/after JSON.
- Recipe data confidentiality is absolute — visible only to the owning kitchen's Kitchen Manager and the General Manager, with no elevated-access request mechanism for any other role.

## Document Control — Closing Summary

| **ATTRIBUTE** | **VALUE** |
|---|---|
| **Total Personas Documented** | 3 — Inventory Manager, Kitchen Manager, General Manager |
| **Total Detailed Use Cases** | 34 (11 Inventory Manager, 11 Kitchen Manager, 12 General Manager) |
| **Total Scenario Library Entries** | 75 (25 per persona) |
| **Total Decision Trees** | 6 (2 per persona) |
| **Total Business Rules** | 36 (12 per persona) |
| **Total Edge Cases** | 42 (15, 15, 12 respectively) |
| **Source PRD Version** | Maharaja Factory OS PRD v7.0 |
| **Document Status** | Execution-Ready |

Confidential — Internal Use Only
