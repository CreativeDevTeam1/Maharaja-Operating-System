# Main Inventory Browser Test Report

**Date:** 29 July 2026
**Frontend:** `http://localhost:3000`
**Backend:** `http://localhost:5087`
**Role:** Inventory Manager (`inventory`)
**Browser:** Playwright Chromium 1.60.0

## Result Summary

| Area | Result | Notes |
|---|---|---|
| Login and role navigation | Pass | All Main Inventory links are visible. |
| English manual pages | Pass | All 14 routes loaded without HTTP 5xx or uncaught browser errors after the pagination fix. |
| Arabic manual pages | Pass | All 14 routes loaded in RTL without HTTP 5xx or uncaught browser errors. |
| Dashboard and current stock | Pass | Dashboard, queue, stock, and detail surfaces loaded from the live API. |
| Suppliers | Pass after fix | A timestamped test supplier was created and found through browser search. |
| SKUs | Pass | A timestamped bilingual test SKU was created and found through browser search. |
| Goods receipt editor | Pass | Add, validation, edit, delete, focus, accessibility, RTL, and responsive tests passed. |
| Goods receipt save and void | Pass | A 10-unit receipt with an attachment was posted and immediately reversed. |
| Saved goods receipts | Pass after fix | The page originally crashed with an infinite render loop. |
| Kitchen dispatch queue | Partial | Queue, filters, details, accessibility, RTL, and responsive behavior passed. FEFO loading did not. |
| Branch distribution queue | Partial | Queue, filters, details, accessibility, RTL, and responsive behavior passed. FEFO loading did not. |
| Inventory adjustment | Fail after API success | The POST succeeded and created a pending request, but the UI did not navigate to Approval Status. |
| Employee consumption editor | Pass | Add, validation, edit, delete, focus, accessibility, RTL, and responsive tests passed. |
| Employee consumption submission | Not completed | The combined test stopped at the adjustment navigation defect. |
| Alerts | Partial | Page and most filter/detail/accessibility checks passed; three existing assertions need alignment. |
| Notifications | Partial | Routes and cross-page persistence passed; three existing layout/selector assertions need alignment. |
| Finance export status | Partial | Page, keyboard, English, and responsive checks mostly passed; three existing assertions need alignment. |
| Admin audit | Pass | The Inventory Manager-accessible audit page loaded in English and Arabic. |

## Confirmed Application Defects

### 1. Saved Goods Receipts infinite render loop - fixed

**Observed:** `/dashboard/inventory/goods-receipts` showed `Too many re-renders`.

**Cause:** `usePagination` called state setters during render when a caller supplied a new array reference.

**Fix:** The item-reference reset now runs in a React effect.

### 2. Supplier creation always returned HTTP 400 - fixed

**Observed:** The supplier dialog showed `One or more validation errors occurred`.

**Cause:** The form omitted `code`, while the live API requires `Code`.

**Fix:** The read-only form now generates and submits a collision-resistant `SUP-...` code.

### 3. Adjustment submission does not open Approval Status - open

**Observed:** `POST /api/factory/inventory-adjustments` returned success and persisted the request, but the browser remained on the adjustment draft page.

**Expected:** Navigate to `/dashboard/inventory/inventory-adjustment/approval-status` and show `Pending GM Approval`.

### 4. Kitchen FEFO load does not populate the preview - open

**Observed:** An approved queue row supplied a valid request GUID. On the Record Dispatch page, clicking `Load pick list` left `No pick list loaded` visible and showed no error.

**Expected:** Show the pick-list summary and FEFO batch breakdown.

### 5. Branch FEFO load not reached - blocked by kitchen failure

The branch queue and Record Dispatch route load correctly. The combined preview test stopped at the kitchen FEFO defect before validating the branch response.

## Automated Runs

- Manual routes and navigation: `3/3` passed.
- Goods Receipt and Employee Consumption interaction suites: `34/34` passed.
- Alerts, Finance, Notifications, and dispatch queues: `59/68` passed.
- Queue-specific suite: all queue tests passed.
- Live supplier and SKU creation: passed.
- Live receipt save and void: passed.
- Factory TypeScript check: passed.

The nine failures in the broad existing suite include ambiguous text selectors, retired labels/data slots, an outdated drawer-width expectation, and an Arabic test that searches for an English heading. They are retained as test-maintenance findings rather than counted as route crashes.

## Test Data and Side Effects

- Created one timestamped `E2E Manual Supplier ...` record.
- Created one timestamped `E2E-MANUAL-...` SKU.
- Successfully posted and voided one 10-unit sanitizer receipt; its net stock effect is zero.
- One earlier receipt reached `Saved` before the void-dialog selector was corrected. It added 10 sanitizer units and remains saved.
- Created one 1-unit `SPOILAGE` adjustment in pending approval status.
- No kitchen or branch dispatch was confirmed.
- No employee-consumption request was submitted.

## Evidence

- Focused live specification: `apps/factory/e2e/main-inventory-manual-live.spec.ts`
- Failure screenshots, videos, and error contexts: `apps/factory/test-results/`
- Playwright HTML report: `apps/factory/playwright-report/index.html`
- Main Inventory manual: `docs/manuals/main-inventory-user-manual.pdf`
