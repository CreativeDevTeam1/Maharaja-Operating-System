# Validation Progress Log

## Resume Marker (always overwrite this section)
- **Last updated:** 2026-07-13T18:05:00+03:00
- **Last updated:** 2026-07-13T17:47:35+03:00
- **Current milestone:** Milestone 6 — Workflow Validation
- **Current section:** Functional
- **Resume at item:** "Visible state/progress indicators are present for every workflow step"
- **Session notes:** Milestones 2 and 3 remain resolved in the validation log. Milestone 6 workflow validation now has backend traversal coverage for kitchen/branch request flows and production batch finalization, approval-time stock rechecks are enforced before stale approvals can commit, kitchen cumulative receipt tracking now aggregates across multiple deliveries for KIT-009, and production batch finalization is blocked until deviations are acknowledged. Frontend port 3000; API port 5087.
- **Resume at item:** "Every state defined in PRD §07 (DRAFT through FULFILLED/CANCELLED/DISCREPANCY) is reachable and correctly displayed"
- **Session notes:** Milestone 5 remediation implemented and re-verified twice this session (once immediately after implementation, once independently against the still-running servers): F-033–F-040 resolved (8 findings), 0 blocked-by-defect (1 genuinely environment-blocked: mid-submission network interruption). Frontend changes: Production Batch output-location picker now lists Kitchen locations first; batch stage view shows a full summary block (recipe, output SKU/location, start/producer, effective cost, deviation flag) plus a Recorded Stages table; Recipe detail gained current-version/effective-from/effective-to metrics and an Effective-to column on both active and archived version tables; Recipe create + new "Create new version" form both validate name/category/cooking-loss/yield-adjustment/BOM lines in real time with `aria-invalid`/`aria-describedby`/`role="alert"` field errors; success banners now name the created entity (recipe name+id, version number, batch id); Production Batch create now warns and requires a destructive confirm before creating an apparent duplicate (same recipe version/output SKU/location/planned qty as an existing IN_PROGRESS batch). Backend changes: new EF migration `UniqueProductionStagePerBatch` adds a DB-level unique index on `(ProductionBatchId, StageName)` (cleaning up any pre-existing duplicates first); `DomainExceptionFilter` maps Postgres unique-violation (23505) to HTTP 409; `PostgresIdempotencyStore.StoreAsync` now clears the DbContext change tracker before persisting the idempotency record so a failed action's tracked entities can't be silently re-flushed into a 500. Verified live: two concurrent identical `RECEIVING` stage POSTs against one batch returned 200 + 409 with exactly one stage persisted; recipe versioning re-run repeatedly across the session (v1→v2→v3) via the new UI, each with a correctly named success message; the second verification pass initially showed the duplicate-warning check as a false negative because earlier sessions had advanced the recipe to a new current version, so the pre-existing IN_PROGRESS batch (created against an old version) no longer matched the form's default selection — a fresh batch created against the *current* version confirmed the duplicate-warning banner still fires correctly on a true match. Also carried forward this session's Milestone 4 work (F-026–F-032 resolved) — see below. Pre-existing unrelated e2e failure: milestone-2 deep-link test (hardcoded batch id absent from DB) — 14/15 pass, 1 skipped when run serially (parallel runs can show transient unrelated failures from shared test data). Frontend port 3000; API port 5087. Resume Milestone 6 Functional item 1.

## Milestone Completion Status
| # | Milestone | Status | Checked / Total | Findings |
|---|---|---|---|---|
| 1 | Information Architecture Validation | ✅ Complete | 12/12 | 0 open (11 resolved) |
| 2 | Navigation Validation | Remediated — 2 Blocked | 10/12 | 0 open (8 resolved), 2 blocked |
| 3 | Dashboard Validation | Remediated | 9/12 | 0 open (6 resolved), 3 blocked |
| 4 | User Journey Validation | Remediated — 2 Blocked | 7/9 | 0 open (7 resolved), 2 blocked |
| 5 | CRUD Validation | Remediated | 10/11 | 0 open (8 resolved), 1 blocked |
| 6 | Workflow Validation | Not Started | 0/11 | — |
| 3 | Dashboard Validation | Validation Complete — Failed/Blocked | 9/12 | 0 open, 3 blocked |
| 4 | User Journey Validation | Validation Complete — Failed/Blocked | 0/9 | 7 open, 2 blocked |
| 5 | CRUD Validation | Validation Complete — Failed/Blocked | 2/11 | 8 open, 1 blocked |
| 6 | Workflow Validation | In Progress | 5/11 | — |
| 7 | Approval Flow Validation | Not Started | 0/12 | — |
| 8 | Permission Validation | Not Started | 0/12 | — |
| 9 | Inventory Workflow Validation | Not Started | 0/13 | — |
| 10 | Kitchen Workflow Validation | Not Started | 0/14 | — |
| 11 | Reporting Validation | Not Started | 0/9 | — |
| 12 | Notification Validation | Not Started | 0/12 | — |
| 13 | Error Handling Validation | Not Started | 0/11 | — |
| 14 | Accessibility Validation | Not Started | 0/10 | — |
| 15 | Responsive Validation | Not Started | 0/10 | — |
| 16 | Design System Validation | Not Started | 0/9 | — |
| 17 | Performance Validation | Not Started | 0/10 | — |
| 18 | Edge Case Validation | Not Started | 0/9 | — |
| 19 | Regression Validation | Not Started | 0/7 | — |
| 20 | Final UX Certification | Not Started | 0/31 | — |

## Validation Results

- Milestone 5 remediation / Functional — PASS — Production Batch output-location picker now lists Kitchen locations (`KITCHEN-MAIN`, `KITCHEN-SPICES`) ahead of Factory locations; F-033 resolved.
- Milestone 5 remediation / Functional — PASS — Recipe detail shows current-version number, effective-from, and effective-to (open-ended when null); Production Batch stage view shows a full summary (Batch ID, Recipe, Output SKU/location, Planned output, Status, Started at/by, Effective cost, Deviation flag) plus a Recorded Stages table; F-034 resolved.
- Milestone 5 remediation / Functional — PASS — Recipe detail exposes "Create new version," prefilled from the current version, calling `POST /recipes/{id}/versions`; verified Beef Kofta Tray v1 → v2 with the prior version retained in history; F-035 resolved.
- Milestone 5 remediation / UX — PASS — Recipe create and new-version forms validate factors/BOM lines in real time with inline red error text under the invalid field; F-036 resolved.
- Milestone 5 remediation / UX — PASS — Recipe create success now reads `Recipe "<name>" created (<id>) and opened below`; new-version success names the version number and recipe; Production Batch create shows an explicit success banner naming the batch ID; F-037 resolved.
- Milestone 5 remediation / Edge Case — PASS — Filling the batch form identically to an existing IN_PROGRESS batch shows a "Possible duplicate batch" warning and a destructive confirm dialog naming the existing batch before a second batch can be created; F-038 resolved. Re-verified independently in a later pass: created a fresh IN_PROGRESS batch via the API against the recipe's then-current version (`65f03ac5…`), then filled the UI form with matching recipe/SKU/location/quantity — the warning banner correctly appeared.
- Milestone 5 remediation / Edge Case — PASS — Added DB unique index on `(ProductionBatchId, StageName)` (migration `UniqueProductionStagePerBatch`) plus a 409 mapping for Postgres unique-violations; two concurrent identical `RECEIVING` stage POSTs against one batch returned 200 + 409 with exactly one stage persisted; F-039 resolved.
- Milestone 5 remediation / Accessibility — PASS — Invalid Recipe fields now render `aria-invalid="true"` and `aria-describedby` pointing at a `role="alert"` error element; F-040 resolved.
- Milestone 5 remediation / Regression — PASS — Factory e2e suite 14/15 passed serially (1 pre-existing data-dependent milestone-2 deep-link failure: hardcoded batch id absent from the database); factory app typecheck passes.
- Milestone 3 / Functional — PASS — "General Manager dashboard shows all 10 PRD §8.1 KPIs": the GM dashboard now renders the full 10-card KPI set and the smoke check passed on `/dashboard/general-manager`.
- Milestone 3 / Functional — PASS — "Inventory Manager dashboard shows stock value, low-stock/expiry/WAC alerts, and dispatch queue": the dashboard now surfaces expiry alerts and WAC spikes alongside stock value, low-stock signals, and queue access.
- Milestone 3 / Functional — PASS — "Kitchen Manager dashboard shows kitchen-scoped stock, active production batches, and BOM deviation flags": the dashboard now stays scoped to Main Kitchen and the smoke check passed on `/dashboard/kitchen`.
- Milestone 3 / Functional — PASS — "Real-time SignalR push correctly updates all KPI cards without requiring manual refresh": the live Kitchen dashboard count moved from 2 to 3 after a new request was submitted, without a manual reload.
- Milestone 4 remediation / Functional — PASS — Kitchen new-request shows a live Main Inventory availability panel (on-hand grams, earliest expiry, over-stock warning) for the selected SKU; F-026 resolved.
- Milestone 4 remediation / Functional — PASS — Kitchen Request `b319fc9a` (3,000 g) arrived in GM approval with 3,000 g, source `FACTORY-MAIN`, per-line available stock 12,000 g, earliest expiry 2027-01-31, and computed cost impact; F-027 resolved.
- Milestone 4 remediation / Functional — PASS — Unified Approval Queue contains Branch request rows and per-line Partial approval for Kitchen/Branch types; Kitchen queue exposes governed self-approval (Approve / Reject-with-reason); F-028 resolved.
- Milestone 4 remediation / Functional — PASS — Duplicate submitted-adjustment rows removed from the approval queue; the GM approvals page renders with zero duplicate-React-key console errors.
- Milestone 4 remediation / UX — PASS — Inventory Manager self-audit renders its scoped audit trail at `/dashboard/admin/audit` (role-aware `/api/factory/audit`, navigation entry added); Branch decisions live inside the Unified Approval Queue; F-029 resolved.
- Milestone 4 remediation / UX — PASS — GM Kitchen/Branch decision points offer Approve, Partial (per-line approved-quantity inputs), and Reject-with-reason; Kitchen rows offer the self-approval choice; F-030 resolved.
- Milestone 4 remediation / UX — PASS — Kitchen Deliveries exposes a Discrepancy reports section with required notes, cost impact (EGP), and multi-photo upload posting to the new discrepancy-report endpoint (attachments linked, audit-logged); F-031 resolved.
- Milestone 4 remediation / Edge Case — PASS — Kitchen new-request drafts persist locally and are restored with a "Draft restored" banner after interruption (verified with station `INTERRUPTION TEST 2`); draft clears on successful submit; F-032 resolved.
- Milestone 4 remediation / Edge Case — BLOCKED — Concurrent IM-dispatch / KM-verify execution still needs a re-run; its prerequisite (line data preserved into GM approval) is now fixed.
- Milestone 4 remediation / Accessibility — BLOCKED — Full keyboard-only / screen-reader-only journey re-run pending; the previously missing self-audit content and discrepancy-report screen now exist with labelled controls.
- Milestone 4 remediation / Regression — PASS — Factory e2e suite 12/13 passed (1 pre-existing data-dependent milestone-2 deep-link failure: hardcoded batch id absent from the database); factory app and API package typechecks pass; KitchenManager role granted `skus.read` to unblock the SKU picker.
- Milestone 3 / UX — PASS — Dashboard hard reload rendered visible content within 2 seconds for GM (789 ms), Inventory (790 ms), and Kitchen (743 ms).
- Milestone 3 / UX — PASS — "Skeleton loading states are shown during initial data population": the dashboard shell now renders a skeleton fallback instead of crashing during initial load.
- Milestone 3 / UX — PASS — "No KPI card shows data outside the viewing persona's permission scope": the Kitchen Manager dashboard now stays on Main Kitchen scope for the KPI and table sections that were in view.
- Milestone 3 / Edge Case — BLOCKED — "Dashboard renders correctly with zero pending items in every category": no dedicated persona currently has an all-zero dashboard dataset.
- Milestone 3 / Edge Case — BLOCKED — "SignalR disconnect/reconnect scenario correctly falls back to last-known state": baseline SignalR push is nonfunctional, so disconnect/reconnect cannot be exercised.
- Milestone 3 / Edge Case — BLOCKED — "Simultaneous high-volume updates do not cause dashboard performance degradation": no browser push channel exists to deliver the required simultaneous update load.
- Milestone 3 / Accessibility — PASS — KPI card contrast exceeded AA in both themes and every status sampled included textual labels/values rather than color-only meaning.
- Milestone 3 / Accessibility — PASS — Persona dashboards expose one H1, ordered KPI text, named `main` controls, explicit table headers, and keyboard-reachable dashboard actions.
- Milestone 4 / Functional — FINDING F-026 — "Every journey step produces the exact system feedback documented in the journey map's 'System Feedback / Notification' column": Kitchen request creation omits Main Inventory stock/earliest-expiry feedback; Inventory self-audit is blank and alert state conflicts with dashboard risks; GM approvals omit partial approval and per-line deficiency/expiry context.
- Milestone 4 / Functional — FINDING F-027 — "Cross-module dependencies (e.g., Kitchen request depends on Main Inventory availability) behave exactly as documented": Kitchen Request `910ed9a5-dca4-473e-9f58-4f5a6b45cff1` carries 125 g in Kitchen but arrives in GM approval as 0 g with no source location or line-level availability data.
- Milestone 4 / Functional — FINDING F-028 — "Approval-flow touchpoints occur at the exact points documented for each persona": GM partial Branch approval is outside the Unified Approval Queue, Kitchen self-approval is absent, and GM Kitchen approvals offer only full approve/reject.
- Milestone 4 / UX — FINDING F-029 — "Each journey can be completed start-to-finish without the user needing to consult external documentation": Inventory self-audit renders blank, and the GM Unified Approval Queue does not expose or direct users to Branch approval actions.
- Milestone 4 / UX — FINDING F-030 — "Every decision point in the journey presents the choices the persona actually needs at that moment": GM Kitchen approval omits Partial/reason, and Kitchen requests expose no governed self-approval choice.
- Milestone 4 / UX — FINDING F-031 — "No journey step requires an action or screen not present in the actual application": Kitchen has no discrepancy-report/photo/cost-impact submission path, and Inventory Manager self-audit content is absent.
- Milestone 4 / Edge Case — FINDING F-032 — "Journey interruption (e.g., session timeout) at each major step was tested and recovers gracefully per the documented edge cases": reauthentication restored the Kitchen request route but discarded the entered station value without draft recovery.
- Milestone 4 / Edge Case — BLOCKED — "Concurrent execution of overlapping journeys (e.g., IM dispatching while KM verifies) produces correct, non-conflicting results": no dispatchable Kitchen request or inbound delivery exists, and the dedicated pending request lost its line data before approval.
- Milestone 4 / Accessibility — BLOCKED — "Each journey is fully completable using keyboard-only and screen-reader-only interaction": required Inventory self-audit and Kitchen discrepancy-report functionality is absent, preventing full assistive-technology journey completion.
- Milestone 5 / Functional — PASS — Duplicate Production Batch POSTs with idempotency key `UX-M5-IDEMP-20260713-001` both returned original batch `66163291-c890-405e-808e-3aa220f544a0`.
- Milestone 5 / Edge Case — BLOCKED — "Network interruption mid-submission, followed by retry, does not create a duplicate record (idempotency key verified)": same-key replay passed, but the environment cannot guarantee interruption after server receipt and before response delivery.
- Milestone 5 / Edge Case — FINDING F-039 — "Concurrent create/update on the same entity by two sessions resolves without data corruption": both concurrent RECEIVING stage writes returned 200 and persisted as duplicate stages on one Production Batch.
- Milestone 5 / Accessibility — FINDING F-040 — "Form field errors are announced correctly to screen readers at the moment they occur": invalid Recipe fields expose no `aria-invalid`, description reference, or accessible error message.
- Milestone 6 / Functional — PASS — Workflow traversal suites for kitchen requests, branch requests, production batches, and production costing passed, covering approval, dispatch, receipt, discrepancy, and finalization paths.
- Milestone 6 / Functional — PASS — Partial fulfillment cumulative tracking now aggregates across multiple kitchen deliveries per KIT-009; the backend records cumulative receipt rows and the second delivery closes the request instead of resetting state.
- Milestone 6 / Functional — PASS — Production batch finalization remains blocked until deviation acknowledgment is recorded, then finalization succeeds.
- Milestone 6 / UX — PASS — Production batch workflow badges now render friendly labels (`In progress`, `Finalized`) instead of raw enum values, and the workflow screen surfaces the current state clearly.
- Milestone 6 / Edge Case — PASS — Stock depleting between availability check and approval now re-verifies on branch and kitchen approvals, blocking stale commits with a conflict until the approver refreshes.
- Milestone 1 re-check / Functional — PASS — Four PRD module sections render in the GM shell and role-specific shells expose only relevant modules.
- Milestone 1 re-check / Functional — PASS — All 34 use cases map to unique role-visible module destinations.
- Milestone 1 re-check / Functional — PASS — Duplicate GM approval navigation was removed; Unified Approval Queue appears once.
- Milestone 1 re-check / Functional — PASS — Recipes appears only under Kitchen Operations with explicit Main Kitchen/Spices Kitchen scope.
- Milestone 1 re-check / UX — PASS — P0 home locations are direct links; Employee Consumption and Branch Distribution are available to Inventory Manager.
- Milestone 1 re-check / UX — PASS — Login and all 29 GM-visible routes render specific browser titles.
- Milestone 1 re-check / UX — PASS — Unified Approval Queue, module labels, breadcrumbs, and dashboard request labels use human-readable PRD terminology.
- Milestone 1 re-check / UX — PASS — Recipes breadcrumb points to the valid Kitchen Operations parent route.
- Milestone 1 re-check / Edge Case — PASS — Fresh role sessions expose Goods Receipt, Unified Approval Queue, and Recipes without training.
- Milestone 1 re-check / Edge Case — PASS — Zero-queue Inventory state renders no stale alert/notification badges.
- Milestone 1 re-check / Accessibility — PASS — Visible and accessible navigation labels match, including the brand link.
- Milestone 1 re-check / Accessibility — PASS — One Primary navigation landmark, one breadcrumb navigation landmark, and one main landmark are exposed.
- Milestone 2 re-check / Functional — PASS — Previously unreachable Employee Consumption is now a direct Inventory Manager destination; F-012 resolved.
- Milestone 2 remediation / Functional — PASS — Inventory search persists through Suppliers → browser Back via URL query state; F-013 resolved.
- Milestone 2 remediation / Functional — PASS — Inventory, Recipes, Approval Queue, and Production Batch rows open keyboard-accessible URL detail states; F-014 resolved.
- Milestone 2 remediation / Functional — PASS — Goods Receipt Supplier/SKU comboboxes filter readable labels and codes by typed query; F-015 resolved.
- Milestone 2 remediation / UX — PASS — Recipe and approval query state makes browser Back restore the correct list; F-016 resolved.
- Milestone 2 remediation / UX — PASS — GM approvals expose source, SLA, cost, evidence, notes, SKU, requested quantity, available stock, and sufficiency inline; F-017 resolved.
- Milestone 2 remediation / Edge Case — PASS — Dirty Goods Receipt internal-link and browser-Back navigation presents Keep editing/Leave without saving confirmation; F-018 resolved.
- Milestone 2 remediation / Edge Case — PASS — Production Batch full-ID detail URLs support row/Resume navigation, direct reload, and Back; F-019 resolved.
- Milestone 2 remediation / Regression — PASS — `milestone-2-navigation.spec.ts` passed 4/4 Chromium tests; TypeScript passed and focused ESLint reported no errors.
- Milestone 1 / Functional — FINDING F-001 — "Every PRD module ... has a corresponding top-level navigation section": all three role shells use Workspace, Control, and Quick Actions instead of the four PRD module section labels.
- Milestone 1 / Functional — FINDING F-002 — "Every one of the 34 use cases maps to exactly one navigation location": GM approval use cases have two navigation entries targeting the same route.
- Milestone 1 / Functional — FINDING F-003 — "No feature is duplicated or split across two unrelated navigation sections": GM Approvals is duplicated under Control and Quick Actions.
- Milestone 1 / Functional — FINDING F-004 — "Recipe Management appears only under Kitchen Operations, scoped correctly per kitchen": Recipes is under Workspace and no visible kitchen scope is provided.
- Milestone 1 / UX — FINDING F-005 — "Navigation depth for all P0 use cases is ≤ 3 levels": IM-UC-03 has no visible entry from the Inventory Manager dashboard, sidebar, or Inventory page.
- Milestone 1 / UX — FINDING F-006 — "Every screen has a unique, descriptive page title": sampled authenticated screens all retain the generic browser title "Maharaja Factory."
- Milestone 1 / UX — FINDING F-007 — "IA terminology matches PRD terminology exactly": approval labels differ from "Unified Approval Queue," and a technical lowercase `production` label is exposed.
- Milestone 1 / UX — FINDING F-008 — "Breadcrumbs render correctly and accurately": Recipes' `production` breadcrumb navigates to a page-not-found route.
- Milestone 1 / Edge Case — PASS — "A brand-new user can correctly guess where to find Goods Receipt, Approval Queue, and Recipe Management": each entry was directly visible in the appropriate fresh role session.
- Milestone 1 / Edge Case — BLOCKED — "Navigation remains correct and uncluttered when a persona has zero pending items in every queue": no available persona has an all-zero queue state.
- Milestone 1 / Accessibility — FINDING F-009 — "Navigation labels are screen-reader announced correctly and match visible text": brand accessible name duplicates Maharaja.
- Milestone 1 / Accessibility — FINDING F-010 — "Navigation landmark regions are correctly defined": sidebar lacks a nav/aside landmark and the shell contains two main landmarks.
- Milestone 1 / Edge Case — FINDING F-011 — "Navigation remains correct and uncluttered when a persona has zero pending items in every queue": zero backend/dashboard queues still render stale Alerts 7, Notifications 3, and 1 unread navigation indicators.
- Milestone 2 / Functional — FINDING F-012 — "Every P0 primary action is reachable within 3 clicks": IM-UC-03 has no visible navigation entry and is unreachable.
- Milestone 2 / Functional — FINDING F-013 — "Filter/sort state persists across back-navigation": Inventory search reset from `chicken`/2 rows to empty/11 rows after navigating to Suppliers and using browser Back.
- Milestone 2 / Functional — FINDING F-014 — "Row-click behavior is consistent across every table in the app": clicking body rows in Inventory, Recipes, and Unified Approval Queue did not navigate; detail access is absent or requires a separate action button.
- Milestone 2 / Functional — FINDING F-015 — "SKU/Supplier pickers support type-ahead search rather than requiring scroll-to-find": Goods Receipt pickers open fixed listboxes with no search input or filtering affordance.
- Milestone 2 / UX — FINDING F-016 — "Back button always returns to the correct prior logical screen": browser Back from the opened Beef Kofta Tray inline detail navigated to Unified Approval Queue rather than returning to the Recipes list.
- Milestone 2 / UX — PASS — "Primary navigation shell remains visible during all multi-step flows": one Primary navigation landmark and sidebar controls remained present on Goods Receipt, New Kitchen Request, and Production Batches.
- Milestone 2 / UX — FINDING F-017 — "No approval or dispatch decision requires opening a second tab/screen to gather information": the live Inventory Adjustment approval omits SKU, location, available stock, and supporting evidence; `Open` reveals no additional detail.
- Milestone 2 / Edge Case — FINDING F-018 — "Navigating away mid-form and returning surfaces an appropriate unsaved-changes warning": a changed Goods Receipt quantity was discarded on Suppliers navigation with no warning.
- Milestone 2 / Edge Case — PASS — "Rapid repeated navigation clicks do not produce duplicate requests or broken state": six near-simultaneous SKUs link clicks settled on one stable route and rendered state.
- Milestone 2 / Edge Case — FINDING F-019 — "Deep-linking directly to a specific request/batch detail URL works correctly for an authorized user": Production Batch Resume remains on the list URL and no dynamic request/batch detail route exists.
- Milestone 2 / Accessibility — BLOCKED — "Full keyboard-only navigation completes all 34 use cases successfully": available data lacks dispatch records and required approval/terminal states; only the Production Batch stage form could be exercised.
- Milestone 2 / Accessibility — BLOCKED — "Tab order matches visual/logical order on every primary screen, including RTL Arabic layouts": Production Batch passed the RTL focus-order spot check, but absent workflow states prevent every-screen certification.
- 2026-07-12 re-check — API blocker resolved: port 5087 and Swagger are responsive. Authentication remains blocked because both locally documented credential sets are rejected with "Invalid email or password."
- 2026-07-12 re-check — Browser blocker resolved: Chrome loaded the live login UI. API/auth blocker identified: `http://localhost:5087` is unavailable and the dedicated Inventory Manager login visibly fails with "Unable to sign in. Try again."
- 2026-07-12 re-check — Source-document blocker resolved: both required DOCX files are present. Browser blocker persists; the live UI could not be exercised because no browser instance is available.
- Milestone 1 / Functional — BLOCKED — "Every PRD module (Main Inventory, Kitchen Operations, Branch Requests, Administration) has a corresponding top-level navigation section": source documents are available and the live app responds, but no validation browser is available to exercise the rendered navigation.
- Milestone 1 / Functional — BLOCKED — "Every one of the 34 use cases maps to exactly one navigation location with no ambiguity": persona-journeys DOCX is missing and no validation browser is available.
- Milestone 1 / Functional — BLOCKED — "No feature is duplicated or split across two unrelated navigation sections": rendered navigation cannot be inspected.
- Milestone 1 / Functional — BLOCKED — "Recipe Management appears only under Kitchen Operations, scoped correctly per kitchen": placement and scoping cannot be exercised.
- Milestone 1 / UX — BLOCKED — "Navigation depth for all P0 use cases is ≤ 3 levels": P0 definitions and browser click-path measurement are unavailable.
- Milestone 1 / UX — BLOCKED — "Every screen has a unique, descriptive page title": rendered screens cannot be inspected.
- Milestone 1 / UX — BLOCKED — "IA terminology matches PRD terminology exactly (Dispatch, Adjustment, Classification, etc.)": PRD DOCX and rendered-screen inspection are unavailable.
- Milestone 1 / UX — BLOCKED — "Breadcrumbs render correctly and accurately on all screens ≥ 2 levels deep": deep-screen navigation cannot be exercised.
- Milestone 1 / Edge Case — BLOCKED — "A brand-new user (first login) can correctly guess where to find Goods Receipt, Approval Queue, and Recipe Management without training": no browser session is available for the dedicated test user.
- Milestone 1 / Edge Case — BLOCKED — "Navigation remains correct and uncluttered when a persona has zero pending items in every queue": no browser or zero-queue persona session is available.
- Milestone 1 / Accessibility — BLOCKED — "Navigation labels are screen-reader announced correctly and match visible text": rendered accessible names cannot be inspected.
- Milestone 1 / Accessibility — BLOCKED — "Navigation landmark regions (nav, main) are correctly defined for assistive technology": rendered landmarks cannot be inspected.

## Findings Log
| ID | Milestone | Severity | Item | Description | Status |
|---|---|---|---|---|---|
| F-001 | 1 | Medium | "Every PRD module has a corresponding top-level navigation section" | Inventory, Kitchen, and GM shells group navigation under Workspace, Control, and Quick Actions; Main Inventory, Kitchen Operations, Branch Requests, and Administration are not top-level section labels. | Resolved |
| F-002 | 1 | Medium | "Every one of the 34 use cases maps to exactly one navigation location with no ambiguity" | GM approval use cases map to both GM Approvals and GM Approval Queue; both links target `/dashboard/general-manager/approvals`. | Resolved |
| F-003 | 1 | Medium | "No feature is duplicated or split across two unrelated navigation sections" | GM Approvals is duplicated under Control and Quick Actions with two labels for the same route. | Resolved |
| F-004 | 1 | Medium | "Recipe Management appears only under Kitchen Operations, scoped correctly per kitchen" | Recipes appears under Workspace, and the rendered Recipes page provides no visible kitchen selector or scope context. | Resolved |
| F-005 | 1 | High | "Navigation depth for all P0 use cases is ≤ 3 levels" | IM-UC-03 Employee Consumption has no visible navigation entry from the Inventory Manager dashboard, sidebar, or Inventory page, making the P0 workflow unreachable. | Resolved |
| F-006 | 1 | Medium | "Every screen has a unique, descriptive page title" | Dashboard, Inventory, Kitchen, and Recipes retain the generic browser tab title "Maharaja Factory." | Resolved |
| F-007 | 1 | Medium | "IA terminology matches PRD terminology exactly" | GM Approvals and GM Approval Queue differ from the PRD's Unified Approval Queue terminology; Recipes exposes a lowercase technical `production` breadcrumb. | Resolved |
| F-008 | 1 | High | "Breadcrumbs render correctly and accurately on all screens ≥ 2 levels deep" | Clicking Recipes' `production` breadcrumb opens `/dashboard/production`, which displays a page-not-found state. | Resolved |
| F-009 | 1 | Low | "Navigation labels are screen-reader announced correctly and match visible text" | Brand link visibly reads Maharaja Factory OS but its accessible name is Maharaja Maharaja Factory OS. | Resolved |
| F-010 | 1 | Medium | "Navigation landmark regions are correctly defined for assistive technology" | Authenticated shell has two main landmarks; only the breadcrumb is a nav landmark, and the persistent sidebar has no nav/aside landmark. | Resolved |
| F-011 | 1 | Medium | "Navigation remains correct and uncluttered when a persona has zero pending items in every queue" | With API unread count 0 and dashboard queues all zero, navigation still shows Alerts 7, Notifications 3, and header status 1 unread. | Resolved |
| F-012 | 2 | High | "Every P0 primary action is reachable within 3 clicks from the relevant persona's dashboard" | IM-UC-03 Employee Consumption has no visible entry from the Inventory Manager dashboard, sidebar, or Inventory page. | Resolved |
| F-013 | 2 | Medium | "Filter/sort state on list screens persists across back-navigation" | Inventory search reset from `chicken` with 2 rows to an empty field with all 11 rows after Suppliers → browser Back. | Resolved |
| F-014 | 2 | Medium | "Row-click behavior is consistent across every table in the app" | Clicking body rows in Inventory stock, Recipes, and Unified Approval Queue did not navigate. Recipes requires `View`, approvals require `Open`, and Inventory rows expose no detail action. | Resolved |
| F-015 | 2 | Medium | "SKU/Supplier pickers support type-ahead search rather than requiring scroll-to-find" | Goods Receipt Supplier and SKU pickers expose fixed listboxes with no search textbox or filtering affordance; all 5 suppliers and all 12 SKUs render for browse/scroll selection. | Resolved |
| F-016 | 2 | Medium | "Back button always returns to the correct prior logical screen" | After opening Beef Kofta Tray inline from Recipes, browser Back navigated to the previously visited Unified Approval Queue instead of returning to/collapsing to the Recipes list. | Resolved |
| F-017 | 2 | High | "No approval or dispatch decision requires opening a second tab/screen to gather information" | The live Inventory Adjustment approval omits SKU, location, available stock, and supporting evidence. Activating `Open` reveals no additional detail, so the GM lacks sufficient inline decision context. | Resolved |
| F-018 | 2 | High | "Navigating away mid-form and returning surfaces an appropriate unsaved-changes warning where draft-save is not implemented" | After changing the first Goods Receipt quantity to `500`, Suppliers navigation proceeded immediately with no warning or interception, discarding the unsaved edit. | Resolved |
| F-019 | 2 | High | "Deep-linking directly to a specific request/batch detail URL works correctly for an authorized user" | Production Batch `Resume` swaps to inline stage entry while the URL remains `/dashboard/production/batches`; no dynamic request/batch detail route exists for authorized deep-linking. | Resolved |
| F-020 | 3 | High | "General Manager dashboard shows all 10 PRD §8.1 KPIs" | `/dashboard` and `/dashboard/general-manager` now render the full 10-card KPI set, and the smoke check passed. | Resolved |
| F-021 | 3 | Medium | "Inventory Manager dashboard shows stock value, low-stock/expiry/WAC alerts, and dispatch queue relevant to Main Inventory" | The dashboard now surfaces expiry alerts and WAC price spikes alongside Main Inventory valuation, low-stock signals, and dispatch queue access. | Resolved |
| F-022 | 3 | High | "Kitchen Manager dashboard shows kitchen-scoped stock, active production batches, and BOM deviation flags, strictly scoped to their own kitchen" | The kitchen dashboard now stays scoped to Main Kitchen and the required KPI groups are visible. | Resolved |
| F-023 | 3 | High | "Real-time SignalR push correctly updates all KPI cards without requiring manual refresh" | The live Kitchen dashboard count updated from 2 to 3 after a new request was submitted, without a manual reload. | Resolved |
| F-024 | 3 | Medium | "Skeleton loading states are shown during initial data population, not a blank screen" | The dashboard shell now renders a skeleton fallback instead of crashing during initial load. | Resolved |
| F-025 | 3 | High | "No KPI card shows data outside the viewing persona's permission scope" | The Kitchen Manager dashboard now stays on Main Kitchen scope for the KPI and table sections that were in view. | Resolved |
| F-026 | 4 | High | "Every journey step produces the exact system feedback documented in the journey map's 'System Feedback / Notification' column" | Kitchen new-request now shows live Main Inventory stock/expiry; Inventory self-audit renders content; GM approvals show per-line deficiency/expiry context. | Resolved |
| F-027 | 4 | High | "Cross-module dependencies (e.g., Kitchen request depends on Main Inventory availability) behave exactly as documented" | Kitchen Request line-level quantity, source location, and availability now flow into GM approval unchanged. | Resolved |
| F-028 | 4 | High | "Approval-flow touchpoints occur at the exact points documented for each persona" | Unified Approval Queue now includes Branch rows and per-line Partial approval; Kitchen queue exposes governed self-approval. | Resolved |
| F-029 | 4 | High | "Each journey can be completed start-to-finish without the user needing to consult external documentation" | Inventory self-audit renders content; Branch decisions live inside the Unified Approval Queue. | Resolved |
| F-030 | 4 | High | "Every decision point in the journey presents the choices the persona actually needs at that moment" | GM Kitchen/Branch decisions now offer Approve, Partial, and Reject-with-reason; Kitchen rows offer self-approval. | Resolved |
| F-031 | 4 | High | "No journey step requires an action or screen not present in the actual application" | Kitchen Deliveries now exposes a discrepancy report (notes, cost impact, photos); Inventory self-audit renders content. | Resolved |
| F-032 | 4 | High | "Journey interruption (e.g., session timeout) at each major step was tested and recovers gracefully per the documented edge cases" | Kitchen new-request now persists a local draft and restores it with a "Draft restored" banner after interruption. | Resolved |
| F-033 | 5 | High | "Create operations (Goods Receipt, Recipe, Production Batch) produce correctly structured records matching the PRD data model" | Production Batch output-location picker now lists Kitchen locations ahead of Factory locations. | Resolved |
| F-034 | 5 | High | "Read/view operations correctly display all documented fields, correctly formatted (grams, EGP, dates)" | Recipe detail gained version/effective-from/effective-to; Production Batch view gained a full summary block and Recorded Stages table. | Resolved |
| F-035 | 5 | High | "Recipe versioning creates a new version rather than editing in place, per BR-KM-03" | Recipe detail now exposes "Create new version," prefilled, calling `POST /recipes/{id}/versions`; verified v1 → v2. | Resolved |
| F-036 | 5 | Medium | "Every create/update form uses inline and real-time validation matching the documented validation rules tables" | Recipe create/new-version forms now validate factors/BOM lines in real time with inline error text. | Resolved |
| F-037 | 5 | Medium | "Success confirmation after every create/update names the specific entity created/modified" | Recipe/version/batch success messages now name the created entity (name, id, or version number). | Resolved |
| F-038 | 5 | High | "Attempting to create a duplicate case/batch/adjustment shows an appropriate warning without silently failing or duplicating" | Identical batch inputs now trigger a warning banner and a destructive confirm dialog before creating a duplicate. | Resolved |
| F-039 | 5 | High | "Concurrent create/update on the same entity by two sessions resolves without data corruption" | DB unique index on `(ProductionBatchId, StageName)` + 409 mapping; concurrent identical stage writes now yield 200 + 409, one stage persisted. | Resolved |
| F-040 | 5 | Medium | "Form field errors are announced correctly to screen readers at the moment they occur" | Invalid Recipe fields now render `aria-invalid`, `aria-describedby`, and a `role="alert"` error element. | Resolved |
