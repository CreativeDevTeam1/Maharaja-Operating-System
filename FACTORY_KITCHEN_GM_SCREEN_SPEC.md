# Kitchen Manager and General Manager Screen Specification

This document defines the implementation-ready screen inventory, navigation structure, page hierarchy, component composition, permission rules, responsive behavior, interaction states, and accessibility requirements for the Kitchen Manager and General Manager personas.

## Design Source

- Factory UI source of truth: `FACTORY_UI_GUIDELINES.md`
- Persona and finance boundary: `FACTORY_PERSONAS.md`
- Existing implementation pattern: Inventory Manager screens under `apps/factory/features/inventory`
- Figma/FigJam design intent: enterprise workflow planning, vertical hierarchy, role-based operational control

No new reusable Factory UI components were introduced. The screens reuse the existing Factory component catalogue.

## Kitchen Manager

### Screen Inventory

| Screen | Route | Purpose | Permission |
| --- | --- | --- | --- |
| Kitchen Manager Dashboard | `/dashboard/kitchen` | Daily action surface for kitchen requests, deliveries, consumption, and exceptions. | `factory.kitchen.read` |
| Kitchen Request Queue | `/dashboard/kitchen/requests` | Track request lifecycle across draft, GM approval, inventory dispatch, partial fulfillment, and closure. | `factory.kitchen.read` |
| New Kitchen Request | `/dashboard/kitchen/new-request` | Create governed ingredient requests for Main Kitchen or Spices. | `factory.kitchen.write` |
| Delivery Confirmation | `/dashboard/kitchen/deliveries` | Confirm received quantities and record partial delivery exceptions. | `factory.kitchen.confirm` |
| Kitchen Consumption Monitoring | `/dashboard/kitchen/consumption` | Compare planned versus actual usage by area, SKU, and FEFO batch. | `factory.kitchen.read` |
| Kitchen Alerts | `/dashboard/kitchen/alerts` | Review kitchen-side shortages, blocked requests, delivery variances, and service-window risks. | `factory.kitchen.read` |

### Navigation Structure

Kitchen Manager appears in the shared Factory shell under Workspace. The role has quick access to:

- Dashboard
- Request Queue
- New Request
- Delivery Confirmation
- Consumption Monitoring
- Alerts and notifications

The role does not receive direct inventory posting, finance export retry, or supplier/SKU administration actions unless separately granted.

### Dashboard Structure

- `PageContainer` and `PageHeader` establish the shared Factory shell structure.
- `StatusBanner` highlights urgent kitchen action.
- `MiniKpiGrid` summarizes pending requests, GM approval blockers, delivery variances, and service-window pressure.
- `SectionCard` with `DataTableScroll` shows active kitchen requests.
- `ValidationPanel` shows operational checks and linked actions.

### Core Workflows

- Kitchen request: choose area, station, needed-by time, SKU, grams, priority, and reason.
- Approval routing: high-risk, critical, unusual, or high-value requests are routed to General Manager before inventory dispatch.
- Delivery confirmation: kitchen confirms actual received grams, records variance note, and triggers exception state when partial.
- Consumption visibility: kitchen reviews planned versus actual usage but does not directly change main stock.
- Alerts: blocked requests, service-window risks, partial deliveries, and over-plan usage are surfaced for action.

### Component Composition

- `PageContainer`, `PageHeader`, `SectionCard`
- `MiniKpiGrid`, `MiniKpi`
- `StatusBanner`
- `FilterBar`, `FilterField`
- `FormGrid`, `FieldBlock`
- `ValidationPanel`, `ValidationItem`
- `DataTableScroll`, `Table`, `StickyActionsHead`, `StickyActionsCell`, `TableEmptyRow`
- `SummaryGrid`, `SummaryItem`
- Shared `Badge`, `Button`, `Input`, `Select`, `Textarea`, `Label`

### States and Interactions

- Request statuses: Draft, Pending GM Approval, Approved, Partially Fulfilled, Fulfilled, Rejected.
- Delivery statuses: Ready for confirmation, Partial, Confirmed, Exception.
- Alert priorities: Critical, High, Medium.
- Validation blocks invalid quantities, inactive SKUs, and unapproved dispatch paths.
- Sticky table actions remain visible during horizontal scrolling.
- Empty table states use `TableEmptyRow`.

### Responsive Behavior

- Content stacks in a single full-width column; `ValidationPanel` and `OutcomeList` sit full-width beneath the section they relate to (no right-hand side panels).
- Tables remain horizontally scrollable through `DataTableScroll`.
- Cards collapse into a single column on smaller screens.
- Controls retain touch-friendly spacing and stable sizing.

### Accessibility

- All icon-only controls include `aria-label`.
- Form labels use `FieldBlock` and `Label`.
- Status is communicated through text labels and color.
- Tables preserve semantic headers and row structure.
- Numeric inputs use explicit constraints and left-to-right direction for grams.

## General Manager

### Screen Inventory

| Screen | Route | Purpose | Permission |
| --- | --- | --- | --- |
| General Manager Dashboard | `/dashboard/general-manager` | Cross-functional command center for approvals, risk, and operational signals. | `factory.gm.read` |
| GM Approval Queue | `/dashboard/general-manager/approvals` | Approve, reject, or escalate governed workflows with decision notes. | `factory.gm.approve` |
| Operations Monitoring | `/dashboard/general-manager/operations` | Monitor Inventory Manager and Kitchen Manager workflows from one view. | `factory.gm.read` |
| GM Analytics | `/dashboard/general-manager/analytics` | Read-only executive metrics for SLA, fulfillment, exceptions, and export health. | `factory.gm.read` |
| Governance Rules | `/dashboard/general-manager/governance` | Explain permission boundaries, approval logic, and restricted finance ownership. | `factory.gm.read` |

### Navigation Structure

General Manager appears under Workspace with quick access to the GM Approval Queue under Control. The role can view and govern workflows across Inventory Manager and Kitchen Manager responsibilities.

Accessible areas include:

- GM Dashboard
- Approval Queue
- Operations Monitoring
- Analytics
- Governance Rules
- Inventory workflows
- Kitchen workflows
- Alerts and notifications
- Finance Export Status visibility and technical retry

Restricted finance actions remain outside Factory OS and belong to the standalone Finance app.

### Dashboard Structure

- `PageContainer` and `PageHeader` establish the shared Factory shell structure.
- `StatusBanner` highlights critical decisions.
- `MiniKpiGrid` summarizes pending approvals, operational risk, inventory exposure, and resolved exceptions.
- Approval table gives the GM direct visibility into governed records.
- `ValidationPanel` explains governance controls and workflow boundaries.

### Core Workflows

- Approval review: GM opens governed record, reviews type, department, requester, quantity, amount impact, risk, age, and status.
- Decision: GM approves, rejects, or escalates with required reason for critical items.
- Workflow effect: approval releases the record to Inventory or Kitchen execution; rejection keeps stock unchanged and records audit trail.
- Operations monitoring: GM opens linked operational signals from inventory, kitchen, delivery, and finance export.
- Analytics review: GM tracks approval SLA, kitchen fulfillment, inventory exceptions, finance export health, delivery closure, and governed stock impact.

### Component Composition

- `PageContainer`, `PageHeader`, `SectionCard`
- `MiniKpiGrid`, `MiniKpi`
- `MetricGrid`, `Metric`
- `StatusBanner`
- `ValidationPanel`, `ValidationItem`
- `OutcomeList`, `OutcomeRow`
- `SummaryGrid`, `SummaryItem`
- `DataTableScroll`, `Table`, `StickyActionsHead`, `StickyActionsCell`
- Shared `Badge`, `Button`, `Textarea`

### States and Interactions

- Approval statuses: Pending, Approved, Rejected, Escalated.
- Risk levels: Critical, High, Medium, Low.
- Critical items are visually emphasized and require decision note.
- GM action buttons are permission-gated through `ProtectedRoute`.
- Linked operational signals route to their owning feature screen.

### Responsive Behavior

- Content stacks in a single full-width column; governance/decision panels (`ValidationPanel`, `OutcomeList`) sit full-width beneath the table they relate to (no right-hand context panels).
- Approval and signal tables use horizontal scrolling with sticky actions.
- Metric grids adapt from three columns to compact single-column presentation.
- Header actions remain compact and accessible on smaller screens.

### Accessibility

- Decision controls include clear text labels or icon-only `aria-label` values.
- Approval, risk, and status labels use visible text in addition to tone color.
- Tables use semantic headers and maintain row context.
- Governance messages are written as direct operational rules.
- Layout avoids dense nested cards and preserves readable spacing.

## Permission Visibility Matrix

| Capability | Kitchen Manager | General Manager |
| --- | --- | --- |
| View kitchen dashboard | Yes | Yes |
| Create kitchen request | Yes | Yes |
| Confirm kitchen delivery | Yes | Yes |
| View kitchen consumption | Yes | Yes |
| View kitchen alerts | Yes | Yes |
| Approve governed workflows | No | Yes |
| View inventory workflows | No by default | Yes |
| Retry technical Finance export | No by default | Yes |
| Mark invoice as paid | No | No in Factory OS |
| Reconcile accounting records | No | No in Factory OS |

## Review Checklist

- Uses existing Factory UI components only.
- Route files remain thin wrappers.
- Feature logic is isolated under `domain`, `application`, `infrastructure`, and `ui`.
- Permissions are explicit and role-based.
- Tables use `DataTableScroll` and sticky actions.
- Screens support LTR/RTL shell behavior through existing Factory translation utilities.
- Loading, notification, and permission behaviors remain handled by the shared Factory shell.
