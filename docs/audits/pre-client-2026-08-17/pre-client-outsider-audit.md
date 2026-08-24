# Maharaja Factory OS — Independent Pre-Client Audit

**Audit date:** 17 August 2026  
**Purpose:** Identify the highest-value issues that can be resolved before the client presentation.  
**Environment reviewed:** Local frontend connected to the local seeded API/database. This was a read-only product review; no workflow records were created, approved, dispatched, or deleted.

## Executive verdict

The product is credible enough to present. It has a coherent design system, real role-based workflows, broad operational coverage, Arabic/RTL support, useful controls, and API-backed data. It does not look like an unfinished prototype.

The principal risk tomorrow is **trust**, not missing functionality. The seeded environment currently tells a noisy and sometimes contradictory story: 38 pending approvals, 27 SLA breaches, records aged 74–75 days, missing kitchen areas, a failed finance export, low-stock and expiry signals, mostly-zero executive trends, and labels whose values count different lifecycle stages. A client can reasonably interpret that as broken operations or unreliable reporting even when the underlying calculations are technically explainable.

**Readiness assessment:** 7.5/10 for a guided presentation; 6/10 if the client is allowed to browse freely without explanation.

The best use of the remaining day is to curate the presentation state and remove visible ambiguity. Do not attempt a large redesign.

## Fix today — ranked by presentation impact

### P0 — must address before presenting

1. **Prepare a clean, deliberate presentation dataset.**
   - Current GM state shows 38 pending approvals and 27 SLA breaches.
   - Several approvals are 74–75 days old.
   - Inventory shows low-stock, expiry/WAC, and finance-failure signals.
   - Kitchen requests contain many overdue rows and missing area values.
   - Either clean/archive irrelevant seeded records or intentionally select a small set that demonstrates one healthy flow, one approval, one controlled exception, and one completed flow.
   - Do not present a completely empty system; it weakens the product story. Aim for realistic, explainable data.

2. **Format `Needed by` in the Kitchen Manager dashboard table.**
   - The detail dialog formats creation/update times, but the dashboard table still renders `row.neededBy` directly.
   - This exposes raw ISO timestamps such as `2026-08-10T05:50:00+00:00`.
   - Use the same localized date/time formatter already used by the detail dialog.
   - Evidence: `apps/factory/features/kitchen-manager/ui/kitchen-manager-pages.tsx` renders the raw value in the dashboard table.

3. **Resolve missing kitchen Area/Station/SKU labels.**
   - Many kitchen rows display `—` for Area, and dashboard rows can show incomplete station/SKU context.
   - This makes valid requests look corrupted or only partially migrated.
   - Backfill destination/area relationships for demo records. If historical rows legitimately have no area, display a truthful fallback such as “Legacy request — area unavailable” instead of a bare dash.

4. **Rename misleading KPI labels so the counted lifecycle stage is obvious.**
   - Kitchen “Delivery confirmations = 4” counts deliveries already `Confirmed` or `Partial`, while its subtitle says “0 awaiting receipt.” This is internally explainable but sounds like four confirmations still require action.
   - Rename it to **Confirmed deliveries**, or make the primary number the count awaiting receipt.
   - Inventory “Pending work = 0” sits beside “Urgent risks = 9.” The calculation separates pending approval/dispatch work from alerts, but “Open operational tasks” implies urgent risks should be included.
   - Rename it to **Pending approvals/dispatches** and keep risk alerts separate.

5. **Make request status language match the physical workflow.**
   - Rows shown as “Fulfilled” may still be understood by workers as fully received and closed.
   - If the backend state represents dispatched but not confirmed received, show “Dispatched — awaiting receipt.”
   - Reserve “Fulfilled/Completed” for confirmed closure. This distinction matters for stock accountability.

6. **Fix the executive dashboard story.**
   - The 8-week chart is mostly 0%, with one active week. This looks like missing analytics rather than an operational trend.
   - For tomorrow, either seed a believable trend, shorten the reporting window to dates with data, or show a clear “No measured activity in this period” state instead of charting zeros as performance.
   - A 0% metric is materially different from “no data”; the UI should not conflate them.

### P1 — high-value polish if time remains

7. **Reduce sidebar duplication and role overload.**
   - “Notifications” appears once in each visible navigation group.
   - The GM receives nearly every module in one long sidebar.
   - Inventory and Kitchen roles also see cross-functional groups because their permissions allow those pages.
   - Keep one global Notifications link. Consider a compact “More” group or role-home shortcuts later. For tomorrow, removing duplicates alone would substantially reduce noise.

8. **Add visible labels/tooltips to icon-only row actions.**
   - The controls have useful accessible names, which is good, but users must still infer clipboard/open/approve/reject icons visually.
   - Add tooltips everywhere and consider a visible “Review” label for the primary action in approval and request tables.

9. **Standardize quantity presentation.**
   - Some summaries use kilograms while detailed tables use grams.
   - Canonical storage in grams is correct, but worker-facing presentation should use one predictable rule, such as kg at or above 1,000 g and grams below it.
   - Include the unit in input labels and read-only values consistently.

10. **Clarify the New Kitchen Request destination.**
    - The form shows “Default kitchen destination,” which does not tell the worker where the stock will go.
    - Display the assigned kitchen name and make it read-only for a scoped Kitchen Manager, unless the role is explicitly allowed to select another kitchen.

11. **Check the receipt dialog at shorter laptop heights.**
    - The goods-receipt line form is visually strong, but it is tall and uses a sticky footer. Confirm all lower fields can be reached at 768 px height and that the footer never hides validation messages.

12. **Clean lint warnings in product code, not demo scripts.**
    - Lint completes with zero errors but 139 warnings. Most are demo-script console warnings.
    - Product-code warnings include effect-driven state updates and several unused values. They are not presentation blockers, but separating script lint from application lint would make CI signal more meaningful.

## Core walkthrough

### 1. Sign in — healthy

The login screen is polished, focused, and easy to understand. Language and theme controls are available before authentication. The visual hierarchy is strong and the form avoids unnecessary decisions.

![Login screen](./01-login.png)

### 2. General Manager dashboard — functional, but presentation data is alarming

The page gives the GM a strong cross-functional command view: approvals, SLA, discrepancies, expiry, trends, queue actions, and operational signals are all visible. This is one of the product's strongest strategic screens.

The current state is too noisy for a first client impression. The approval toast also covers part of the KPI area, and the large queue dominates the page. The most important problem is that “38 approvals / 27 breaches / 0% fulfillment” becomes the story before the presenter can explain the controls.

![General Manager dashboard](./02-gm-dashboard.png)

**Health:** Needs presentation-state cleanup; workflow breadth is strong.

### 3. Inventory Manager dashboard — useful control surface, terminology needs tightening

The dashboard successfully groups stock risk, receiving, dispatch, finance, and control checks. Priority ordering is a good fit for an operational user.

The primary ambiguity is the relationship between “Urgent risks” and “Pending work.” A worker or client will naturally assume urgent risks are pending work. Some table content is dense/truncated at desktop width, so the horizontal-scroll affordance should be unmistakable.

![Inventory Manager dashboard](./03-inventory-dashboard.png)

**Health:** Usable and credible; clarify KPI definitions and table scanning.

### 4. New Goods Receipt — strong empty state and clear primary action

The empty state explains what to do and presents one obvious action. This is appropriate for workers who do not need to understand the full data model before starting.

![New Goods Receipt](./05-new-goods-receipt.png)

The line-entry dialog groups supplier/invoice information separately from receipt lines. Required fields are marked, sensible defaults are selected, and Save/Cancel are easy to locate.

![Goods receipt line dialog](./06-goods-receipt-line.png)

**Health:** Strong. Verify vertical scrolling and consider more human units for price/quantity explanations.

### 5. Kitchen Manager dashboard — the most important screen to polish today

The dashboard is task-oriented and gives the Kitchen Manager requests, dispatch readiness, receipt confirmation, and SLA risk in one place. That is the correct product shape.

It also contains the most visible trust issues: raw `Needed by` timestamps, missing areas/stations, ambiguous fulfillment language, and a delivery KPI that mixes completed confirmation totals with pending confirmation context.

![Kitchen Manager dashboard](./04-kitchen-dashboard.png)

**Health:** Functionally strong; requires label/data cleanup before client exposure.

### 6. New Kitchen Request — simple and worker-friendly

The request form is intentionally short: destination, needed-by time, SKU, quantity, and availability. This is a good design decision. The disabled submit state is clear.

The main improvement is replacing “Default kitchen destination” with the actual assigned kitchen. Workers should never have to guess where stock will be issued.

![New Kitchen Request](./07-new-kitchen-request.png)

**Health:** Strong, with one important destination-label clarification.

### 7. Arabic and RTL — working, with small localization leaks

RTL direction, navigation placement, headings, filters, statuses, and buttons switch correctly. This materially improves readiness for factory use.

Visible English fragments remain in data presentation, notably “1 item,” personal names, identifiers, and `g`. Names/IDs are expected; “item/items” should be localized. Consider using `جم` in Arabic display while preserving numeric direction and backend grams.

![Arabic Kitchen Request queue](./08-kitchen-requests-arabic.png)

**Health:** Good RTL foundation; finish small unit/plural translations.

## What is already strong

- Clear visual system across roles: cards, status tones, spacing, tables, dialogs, and page headers are consistent.
- Role-specific landing dashboards give each employee an operational starting point.
- The main reviewed services instantiate API repositories; old mock adapters are present as development/test code but are not the active implementations for the reviewed flows.
- Core forms use required markers, disabled invalid submissions, descriptive labels, and clear primary actions.
- Tables have scrollable regions and icon buttons have accessible names.
- A skip-to-content link, semantic headings, status regions, and localized UI controls are present.
- Arabic/RTL is not superficial; the shell and core Kitchen request page genuinely reverse direction.
- TypeScript type checking passes.
- Unit tests pass: 4 files, 28 tests.
- Browser sessions reported no runtime page errors during the reviewed flows.
- Lint reports zero errors.

## UX risks beyond tomorrow

### Information architecture

Permissions are being used directly as navigation visibility. That is secure, but permission visibility is not always the same as a good role menu. A role can legitimately access a page without needing it permanently exposed in the main sidebar. Introduce role-focused “primary tasks” versus “secondary access” later.

### Exception overload

The dashboards correctly surface exceptions, but too many red/amber signals at once reduce prioritization. Distinguish:

- requires my action now;
- awaiting another role;
- monitoring only;
- historical/closed.

The current pages sometimes show all four as operational burden.

### Lifecycle vocabulary

Create one shared vocabulary matrix for Request, Approval, Dispatch, Receipt, Discrepancy, and Closure. Every role should see wording that reflects the same physical state. This will prevent “Approved,” “Fulfilled,” “Confirmed,” and “Closed” from drifting between screens.

### Demo and fallback artifacts

The repository still contains mock/demo datasets and comments describing old fallback behavior. The active reviewed flows use APIs, but dead demo files increase the chance of a future accidental import or misleading maintenance assumption. Move them under test fixtures or clearly mark them as non-production.

## Accessibility risks

This was not a complete WCAG audit, but the following should be tracked:

- Icon-only actions depend on accessible names but remain hard to discover visually.
- Dense tables require careful keyboard and horizontal-scroll testing at laptop/tablet widths.
- Status must remain understandable without color; badges generally include text, which is good.
- Toasts can cover important dashboard information and should not hold essential instructions exclusively.
- Arabic mixed-direction cells containing identifiers, names, quantities, and units need deliberate `dir` handling.
- The receipt dialog needs keyboard focus-trap, Escape, restoration, and short-viewport checks.
- Chart data has an accessible table representation, which is a strong implementation choice.

## Technical observations

- `npm run typecheck --workspace @maharaja/factory`: passed.
- `npm test --workspace @maharaja/factory`: 28/28 passed.
- `npm run lint --workspace @maharaja/factory`: zero errors, 139 warnings.
- No browser runtime page errors were reported in the GM, Inventory, or Kitchen audit sessions.
- Local API logs are very verbose and repeatedly warn about multi-collection Entity Framework queries without configured query splitting. This is not a presentation blocker, but it can hide important warnings and may become a performance issue as data grows.
- Local HTTP development also logs an HTTPS-redirection warning; this is expected to be environment-specific and was not treated as a production defect.
- Startup surfaced inventory consistency/expiry warnings in the seeded local environment, including expired stock risk and a small WAC aggregate drift. These require production-data validation before being described as production incidents.

## Recommended schedule for the remaining day

### First 60–90 minutes

1. Fix Kitchen `Needed by` formatting.
2. Rename the Kitchen delivery KPI and Inventory pending KPI.
3. Localize “item/items” and Arabic gram display where visible.
4. Remove duplicate Notifications links from the sidebar.

### Next 90 minutes

5. Curate/backfill the presentation dataset:
   - one pending kitchen request;
   - one approved request ready for dispatch;
   - one delivery awaiting receipt;
   - one completed delivery;
   - one explainable discrepancy;
   - healthy stock plus one controlled low-stock example;
   - no unexplained failed finance export;
   - no 74-day stale approvals.

6. Confirm Area, Station, SKU, requester, and needed-by values are populated for every record you will open.

### Final 60 minutes

7. Rehearse one end-to-end story:
   - Kitchen Manager creates request.
   - GM reviews and approves.
   - Inventory dispatches stock.
   - Kitchen confirms receipt.
   - GM sees updated operational status/audit trail.

8. Run a final smoke check in English and Arabic.
9. Open every exact page in the presentation order and leave the browser in a known state.
10. Keep a backup screenshot/video path in case internet or deployment access fails.

## Suggested presentation framing

Lead with the business control loop, not the number of screens:

> “Maharaja Factory OS gives every stock movement an owner, approval state, physical handoff, and audit trail. Kitchen requests demand, management governs exceptions, inventory controls issue and valuation, and receipt confirmation closes accountability.”

Then demonstrate one complete flow. Use dashboards after the workflow to show that their numbers are consequences of real transactions, not decorative analytics.

## Do not spend today on

- A full visual redesign.
- Rebuilding the navigation architecture from scratch.
- Eliminating every lint warning in demo scripts.
- Adding more dashboard cards or new reports.
- Wiping all alerts to make the system look perfect.
- Changing business rules immediately before the presentation unless a verified defect blocks the core flow.

## Evidence limits

- This audit used the local seeded environment, not a fresh independent production crawl.
- The production Vercel environment, production database, external Finance integration, backups, and staging isolation were not revalidated in this audit.
- No destructive or state-changing workflow action was executed.
- No complete screen-reader, automated contrast, mobile-device, load, penetration, or disaster-recovery test was performed.
- Findings about local expiry/WAC data must be checked against production before operational action is taken.

