# Factory UI Guidelines

The single source of truth for the Factory application UI.

This document defines the architecture, component catalogue, usage rules, accessibility requirements, naming conventions, and the mandatory pre-merge UI Review Checklist. Every Factory persona — Inventory Manager, General Manager, and the future personas we will build — must compose its screens from this framework.

---

## 1. UI architecture

The Factory app sits on three layers:

```
┌──────────────────────────────────────────────────────────────────────┐
│ Feature pages    apps/factory/features/<feature>/ui/*.tsx            │
│                  – role-specific workflow screens; no styling tokens │
├──────────────────────────────────────────────────────────────────────┤
│ Factory UI       apps/factory/components/* + apps/factory/lib/*      │
│ Framework        – Factory-specific compositions on top of @maharaja │
├──────────────────────────────────────────────────────────────────────┤
│ Design system    packages/ui (@maharaja/ui)                          │
│                  – atomic primitives, application-agnostic           │
└──────────────────────────────────────────────────────────────────────┘
```

### Layer responsibilities

| Layer            | Owns                                                                      | May not own                                  |
| ---------------- | ------------------------------------------------------------------------- | -------------------------------------------- |
| `@maharaja/ui`   | Tokens, atomic primitives (Button, Input, Card…), generic layout utils    | Factory branding, workflow concepts, copy    |
| Factory UI       | Page scaffolds, workflow patterns, tones, formatting, translation hook    | Atomic primitives, design-system tokens      |
| Feature pages    | Domain types, business logic, page composition, copy                      | New layout/spacing primitives, new tokens    |

### Rule of thumb

> If two unrelated Factory pages would render the same block of JSX, that block is a Factory UI component.
> If three unrelated apps would render the same block of JSX, that block is a `@maharaja/ui` primitive.

### Project layout

```
apps/factory/
  components/                ← Factory UI framework
    layout/                  PageContainer, PageSection, ActionGroup
    page-header/             PageHeader
    feedback/                StatusBanner, PageLoading, PageError, FieldError
    cards/                   SectionCard, MiniKpi, MiniKpiGrid
    data-display/            Metric/MetricGrid, SummaryItem/SummaryGrid,
                             OutcomeRow, ValidationItem, FieldBlock, DatePicker
    data-table/              DataTableScroll, TablePagination,
                             StickyActionsHead, StickyActionsCell,
                             TableEmptyRow
    filters/                 FilterBar, FilterField, SearchInput
    forms/                   FormGrid
    workflow/                ValidationPanel, OutcomeList,
                             ApprovalStatusBadge, approvalStateVisual
    dialogs/                 ConfirmDialog
    FactoryShell/            App shell (header/sidebar)
    index.ts                 Public barrel — import from here
  lib/                       Cross-cutting helpers
    use-factory-translation  Hook: { t, isRtl, dir, language }
    formatting               formatMoney, formatGrams, formatNumber, formatPercent
    tones                    Tone type and tone class maps
    index.ts                 Public barrel
  features/<feature>/
    domain/                  Types, formatting, validation, filters
    application/             Hooks / use-cases / state
    infrastructure/          Mock adapters today, repositories tomorrow
    ui/                      Feature-specific pages and sub-components
```

---

## 2. Component catalog

Every component below is imported from `apps/factory/components` unless otherwise noted.

### 2.1 Layout

| Component       | Purpose                                                                                                       |
| --------------- | ------------------------------------------------------------------------------------------------------------- |
| `PageContainer` | Outermost wrapper of every page. Applies responsive padding, vertical rhythm, overflow guard, and `dir`.      |
| `PageSection`   | Semantic `<section>` for grouped content inside a page. Defaults to the standard vertical rhythm.             |
| `ActionGroup`   | CTA cluster. Mobile = stacked full-width; ≥ sm = inline, alignment-aware (`start` / `end` / `between`).        |

### 2.2 Page header

| Component    | Purpose                                                                                                |
| ------------ | ------------------------------------------------------------------------------------------------------ |
| `PageHeader` | Toned icon + title + description + badges + actions. Always the first child of `PageContainer`.       |

### 2.3 Feedback

| Component      | Purpose                                                                                                                            |
| -------------- | ---------------------------------------------------------------------------------------------------------------------------------- |
| `StatusBanner` | Page-level coloured alert (`info` / `success` / `warning` / `danger`). Default icons; supports custom icon and trailing actions.   |
| `PageLoading`  | Skeleton scaffold. Variants: `form`, `table`, `detail`, `simple`.                                                                  |
| `PageError`    | Full-page destructive alert. Use only when a top-level fetch fails.                                                                |
| `FieldError`   | Inline destructive error for forms or dialog bodies.                                                                               |

### 2.4 Cards

| Component     | Purpose                                                                                                                        |
| ------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `SectionCard` | Titled card used for every grouped section (Summary, Form, Validation, Outcome, Preview…). Icon is rendered in muted tone.    |
| `MiniKpi`     | Compact KPI used in queue / result page summaries.                                                                             |
| `MiniKpiGrid` | Adaptive Flexbox wrapper for one to four `MiniKpi`s; cards fill each row without empty columns and use a tablet 2×2 layout for four cards. |

### 2.5 Data display

| Component        | Purpose                                                                                       |
| ---------------- | --------------------------------------------------------------------------------------------- |
| `Metric`         | Icon-led value used in result/status cards.                                                  |
| `MetricGrid`     | Responsive grid wrapper for `Metric`s (default 3 columns at `lg+`).                          |
| `SummaryItem`    | Bordered label/value pair for top-summary cards.                                             |
| `SummaryGrid`    | Responsive grid wrapper for `SummaryItem`s (default 4 columns at `lg+`).                     |
| `OutcomeRow`     | Icon + label + value row used in outcome lists.                                              |
| `ValidationItem` | Icon + label + detail row with pass/fail tone, used inside `ValidationPanel`.                |
| `FieldBlock`     | Label + control wrapper for form fields; supports required asterisk.                          |
| `DatePicker`     | Calendar input bound to ISO `YYYY-MM-DD` strings with locale-aware popover alignment.        |

### 2.6 Data table

| Component           | Purpose                                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `DataTableScroll`   | Factory card-composition wrapper. The shared `Table` owns its fixed, scrollable viewport. Optional `divider`.    |
| `TablePagination`   | Re-export of the shared, non-collapsing `DataTablePagination`; always render it for paginated table cards.        |
| `StickyActionsHead` | Header cell for the sticky right-edge action column. Use `className="min-w-XX"` to set width.                   |
| `StickyActionsCell` | Body cell for the same column. Children render inside a flex container; control with `contentAlign`.            |
| `TableEmptyRow`     | Factory adapter for shared `TableStateRow`; fills the fixed viewport below its header.                            |

All Factory data tables inherit the monorepo [Data Table Card Layout Standard](docs/TABLE_CARD_STANDARD.md). Keep the shared `Table` default `layout="fixed"`, keep pagination mounted for zero/one page, and use `TableStateRow`/`TableEmptyRow` for state changes rather than replacing or resizing the table card.

### 2.7 Filters

| Component     | Purpose                                                                                                                  |
| ------------- | ------------------------------------------------------------------------------------------------------------------------ |
| `FilterBar`   | Three-slot filter layout: `primary` (left), `secondary` (right), `toggles` (trailing).                                   |
| `FilterField` | Label + control with a predefined `sm+` width (`xs`/`sm`/`md`/`lg`/`xl`/`auto`).                                         |
| `SearchInput` | Input with a leading search icon; RTL-aware.                                                                             |

> **A `Switch` is never a filter.** Filtering is done exclusively with `Select`,
> `SearchInput`, `DatePicker`, or the shared `FilterMultiSelect` from
> `@maharaja/ui`. Use `FilterMultiSelect` when a queue needs several independent,
> combinable refinements (what used to be a row of "X only" toggles) — it keeps
> them in one labelled, keyboard-navigable control that aligns with the rest of
> the filter row. `Switch` is reserved for entity state and settings
> (Active/Inactive, Enable/Disable, feature flags, preferences). This is enforced
> by `packages/ui/scripts/design-system-guardrails.mjs` and
> `apps/factory/e2e/switch-not-a-filter.spec.ts`.

### 2.8 Forms

| Component  | Purpose                                                                  |
| ---------- | ------------------------------------------------------------------------ |
| `FormGrid` | Responsive form-field grid. Columns: 2, 3, or 4 at the largest breakpoint. |

### 2.9 Workflow

| Component              | Purpose                                                                                                                           |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------- |
| `ValidationPanel`      | Title + `ValidationItem` list + optional banner + separator + stacked action buttons. Right-hand panel of form workflows.       |
| `OutcomeList`          | Mirror of `ValidationPanel` for result pages — wraps `OutcomeRow`s instead.                                                       |
| `ApprovalStatusBadge`  | Tone-aware badge for approval state (`pending` / `approved` / `rejected` / `draft`).                                              |
| `approvalStateVisual`  | Helper returning `{ icon, iconTone, tone }` for an approval state. Use to pick header icon + status tone consistently.            |

### 2.10 Dialogs

| Component       | Purpose                                                                                                                                |
| --------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `ConfirmDialog` | Async-aware confirmation with built-in loading / error / dismiss handling. Supports `default` and `destructive` variants.              |
| `ViewDetailsDialog` | Record "View details" modal (`@maharaja/ui`). Compose fields with `DetailsDialogGrid` / `DetailsDialogItem` / `DetailsDialogSection`, async feedback with `DetailsDialogState`. |
| `WorkflowDialogContent` | Shell for multi-step / multi-field editing workflows (`@maharaja/ui`). Caller owns open state; `closeDisabled` blocks dismissal while saving. |

> **A `Popover` is never a modal.** Create forms, edit forms, record detail
> views, multi-step workflows, and configuration screens all use the shared
> `Dialog` — it opens centered, traps focus, blocks the background, and closes on
> the close button, Escape, or an outside press. `Popover` is reserved for
> lightweight contextual content and simple action menus (date picker,
> notification bell, `FilterMultiSelect`, hint text). Keep `AlertDialog` for
> destructive confirmations and `Sheet`/`Drawer` for surfaces deliberately
> designed to slide in from an edge. The shared `Dialog` width scale is
> `sm` → `default` → `lg` (record details) → `xl` (workflows). This is enforced
> by `packages/ui/scripts/design-system-guardrails.mjs` and
> `apps/factory/e2e/popover-not-a-modal.spec.ts`; see
> `packages/ui/VIEW_DETAILS_DIALOG_STANDARD.md`.

### 2.11 Hooks & helpers (`apps/factory/lib`)

| Symbol                   | Purpose                                                                                       |
| ------------------------ | --------------------------------------------------------------------------------------------- |
| `useFactoryTranslation`  | Returns `{ language, isRtl, dir, t }`. Replaces the duplicated `useLanguagePreference` + `t`. |
| `formatMoney`            | Canonical EGP currency formatter.                                                              |
| `formatGrams`            | Canonical gram quantity formatter (rounded, locale-grouped).                                   |
| `formatNumber`           | Locale-aware number formatter.                                                                 |
| `formatPercent`          | `formatNumber` + `%`.                                                                          |
| `Tone`                   | Shared tone vocabulary (`default` / `primary` / `info` / `success` / `warning` / `danger`).    |
| `toneSurface`, `toneSoft`, `toneText`, `toneBanner`, `toneRowBg`, `toneBadge` | Class-name maps for the same tone vocabulary. |

---

## 3. Usage guidelines

### 3.1 Page skeleton

Every Factory page is composed exactly like this:

```tsx
"use client";

import { Button } from "@maharaja/ui";
import { PageContainer, PageHeader, /* other Factory components */ } from "@/components";
import { useFactoryTranslation } from "@/lib";

export function MyPage() {
  const { t } = useFactoryTranslation();

  return (
    <PageContainer>
      <PageHeader
        icon={SomeIcon}
        iconTone="info"
        title={t("Title", "العنوان")}
        description={t("One-liner.", "وصف.")}
        actions={
          <>
            <Button variant="outline" size="sm">…</Button>
            <Button size="sm">…</Button>
          </>
        }
      />

      {/* status banners */}
      {/* mini KPI grid */}
      {/* section cards */}
      {/* workflow panel */}
    </PageContainer>
  );
}
```

### 3.2 Decision tree by screen type

| Screen archetype                     | Required components                                                                                                                                 |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- |
| Queue / list                         | `PageContainer` → `PageHeader` → optional `StatusBanner` → `MiniKpiGrid` → `SectionCard` containing `FilterBar` + `DataTableScroll` (+ sticky actions) |
| Form workflow                        | `PageContainer` → `PageHeader` → optional `StatusBanner` → `SectionCard`(s) with `FormGrid` of `FieldBlock`s → `ValidationPanel`                    |
| Result / approval status             | `PageContainer` → `PageHeader` (state-toned icon via `approvalStateVisual`) → state `StatusBanner` → `SectionCard` with `MetricGrid` → `OutcomeList` |
| Reference data (SKUs, suppliers)     | `PageContainer` → `PageHeader` → filter row → `Card` with `Table` → `ConfirmDialog` for destructive actions                                         |
| Dashboard                            | `PageContainer` → `PageHeader` → KPI row → `SectionCard`s with tables / signals                                                                     |

### 3.3 Tones

There is exactly one tone vocabulary across the app: `default`, `primary`, `info`, `success`, `warning`, `danger`.

Use the helper maps in `apps/factory/lib/tones.ts` (`toneSurface`, `toneBanner`, …) to derive class names. Never invent new tone keys or hand-roll colour Tailwind classes in feature pages.

### 3.4 Translation

Always:

```ts
const { t, dir } = useFactoryTranslation();
```

Static copy lives in the JSON catalogue (`apps/factory/localization/{en,ar}.json`) and is resolved by key:

```ts
t("kitchenManager.kitchenManagerDashboard")   // catalogue key (standard)
t("inventory.urgentCount", { count: 3 })       // key + {placeholder} interpolation
```

The legacy inline `t("English", "العربية")` overload still works for runtime/interpolated strings, but new static text must use catalogue keys. Never re-implement the inline `(en, ar) => isRtl ? ar : en` pattern in a page. See `apps/factory/localization/README.md` for the key convention and how to add a language.

### 3.5 Money and grams

Always import from `apps/factory/lib`:

```ts
import { formatMoney, formatGrams } from "@/lib";
```

Never instantiate a local `Intl.NumberFormat` in a page or feature domain helper.

### 3.6 Status banners

A page may render at most three `StatusBanner`s in sequence (e.g. a "draft saved" success above a "pending approval" warning). If you need more, you are probably mixing two pages — re-think the workflow.

### 3.7 Sticky action columns

Every table that has more than two row-level actions must use `StickyActionsHead` + `StickyActionsCell` so the action cluster remains accessible during horizontal scroll. Otherwise tables become unusable on tablet-width viewports.

---

## 4. Layout and responsive rules

### 4.1 Breakpoints (matching Tailwind defaults)

| Token | Min width | Used for                                          |
| ----- | --------- | ------------------------------------------------- |
| —     | 0         | Mobile: single column, full-width controls        |
| `sm`  | 640px     | Two-column grids, inline action clusters          |
| `md`  | 768px     | Two-column form grids                             |
| `lg`  | 1024px    | Three- and four-column summary/metric grids       |
| `xl`  | 1280px    | Wide form grids, side-by-side queue + side panel  |

### 4.2 Vertical rhythm

`PageContainer` and `PageSection` ship three options:

* `tight`   → `space-y-3 sm:space-y-4`  — reference data pages
* `default` → `space-y-4 sm:space-y-5`  — operational pages
* `loose`   → `space-y-6 sm:space-y-8`  — workspace / dashboard

### 4.3 Padding

`PageContainer` applies `p-3 sm:p-4 lg:p-6`. Do not override per page.

### 4.4 Buttons in headers and panels

* Page-header CTAs use `size="sm"`.
* Action buttons inside a `ValidationPanel` or `OutcomeList` use the full-width pattern: `className="w-full gap-1.5"`.
* Row-level table actions use `size="xs"` or `size="icon-xs"`.

---

## 5. Accessibility requirements

| Concern              | Requirement                                                                                                                                                  |
| -------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Landmarks            | One `<h1>` per page (provided by `PageHeader`). One `<main>` per route (provided by the layout).                                                              |
| Icon-only controls   | Always pass `aria-label` (translated).                                                                                                                       |
| Inputs               | Every `Input`, `Select`, `Switch`, `Textarea` lives inside a `FieldBlock` or carries `aria-label`.                                                            |
| Filters              | Every filter `SelectTrigger` carries `aria-label`. `FilterMultiSelect` names its trigger and wraps its options in a labelled `role="group"`. Never filter with a `Switch`. |
| Colour as meaning    | Status colour must always be accompanied by an icon or text label. No info-by-colour-only.                                                                  |
| Keyboard             | Sticky action columns must remain focusable; do not trap focus.                                                                                              |
| Contrast             | Use only the documented tone classes. Soft surfaces (`/10`) require accompanying `text-*-700 dark:text-*-400` to stay above AA contrast.                     |
| RTL                  | Use `ps-*` / `pe-*` / `start-*` / `end-*` (never `pl-*` / `pr-*`). Directional chevrons/arrows mirror automatically in RTL via a global rule in `app/globals.css` — do **not** add `rtl:rotate-180` or `rtl:hidden`/`ltr:hidden` icon pairs (both double-flip). Numeric `.font-mono` values keep LTR digit order: block elements get it from the stylesheet; table cells are excluded from that rule — `TableCell` bidi-isolates its content with an inner `<bdi>` when the cell carries `font-mono`, so the `<td>` keeps the document direction and its logical utilities mirror correctly. |
| Dialogs              | `ConfirmDialog` already wires up focus-trap and ESC dismiss. Use it for every destructive action.                                                            |
| Tables               | Every header cell gets readable text; row-level actions get `aria-label`s. Alignment is logical only: text columns keep the `text-start` default (auto-mirrors in RTL); numeric/code columns use `font-mono` (plus `text-end` where a page deliberately end-aligns) — never `text-left`/`text-right`; intentionally centered content (badges in fixed-width columns, checkboxes) uses `text-center` and stays centered in both directions. A column's header must carry the same alignment as its cells. |

---

## 6. Design system compliance rules

1. **No new atoms in the Factory app.** If you need a new button shape, badge variant, dialog primitive, calendar, etc., it belongs in `packages/ui`.
2. **Do not reach into `packages/ui` internals.** Always import from the package root (`@maharaja/ui`) and `@maharaja/ui/lib/utils` for `cn`.
3. **No new tokens.** Colours, radii, spacing, typography come from the design system. The only Factory-side tone definitions live in `apps/factory/lib/tones.ts` and they reference design-system colour ramps.
4. **No raw Tailwind colour utility for status meaning.** Use the tone helpers (`toneBanner`, `toneBadge`, …).
5. **Compose, do not fork.** If a Factory pattern needs a slot or variant the current component does not support, add the slot/variant rather than copy-pasting the JSX.

---

## 7. Naming conventions

| Concern                 | Convention                                                                                              | Example                                |
| ----------------------- | ------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Component files         | `kebab-case.tsx`                                                                                       | `section-card.tsx`                     |
| Component exports       | `PascalCase`                                                                                            | `SectionCard`                          |
| Hooks                   | `useXxx`                                                                                                | `useFactoryTranslation`                |
| Helper functions        | `camelCase`                                                                                             | `formatMoney`                          |
| Types                   | `PascalCase`                                                                                            | `ApprovalState`, `PageHeaderTone`      |
| Tone variants           | Always from the `Tone` union                                                                            | `tone="warning"`                       |
| Feature folders         | `kebab-case`, one folder per business capability                                                       | `branch-distribution`, `documents-finance` |
| Pages inside `features` | `<noun>-page.tsx` for full pages, `<noun>-section.tsx` for embedded sections                            | `dispatch-queue-page.tsx`              |
| `app/` route files      | Always thin wrappers that import the feature page                                                       | `<DispatchQueuePage />`                |

---

## 8. Do's and Don'ts

### Do

* ✅ Start every page with `PageContainer` + `PageHeader`.
* ✅ Reach for the existing Factory component before writing JSX.
* ✅ Use `useFactoryTranslation` for `t` / `dir` / `language` / `isRtl`.
* ✅ Use the tone vocabulary for every coloured surface, badge, or banner.
* ✅ Use `formatMoney` / `formatGrams` for every currency and gram value.
* ✅ Keep every card data table on the shared `Table` default `layout="fixed"`; wrap it in `DataTableScroll` for Factory card composition.
* ✅ Always render `TablePagination`, including zero/one-page results, and wire its page-size handler.
* ✅ Use `StickyActionsHead` / `StickyActionsCell` for the right-edge action column.
* ✅ Use `ConfirmDialog` for destructive confirmations.
* ✅ Use `ValidationPanel` and `OutcomeList` for the right-hand panels of form and result pages.
* ✅ Use `PageLoading` (variant matching the page) while data is loading.

### Don't

* ❌ Don't redefine the page header markup inline — use `PageHeader`.
* ❌ Don't hand-roll `[&>*]:w-full sm:[&>*]:w-auto` button clusters — use `ActionGroup`.
* ❌ Don't add new tone keys or pick raw Tailwind colours for status.
* ❌ Don't add new currency / quantity formatters per feature.
* ❌ Don't reach into another feature's `ui/` folder. If a sub-component is needed in two features, lift it into `apps/factory/components`.
* ❌ Don't wrap a `Table` in a custom `<div className="overflow-x-auto">`.
* ❌ Don't introduce shadcn primitives directly into a feature — they must flow through `@maharaja/ui` first.
* ❌ Don't create a per-feature `field-error.tsx` — re-export the shared one.

---

## 9. `packages/ui` vs `apps/factory/components`

When you need a new piece of UI, walk this tree:

```
            ┌─ Does it embed Factory-specific copy, tone vocabulary,
            │  or workflow concepts (validation panels, outcome rows)?
            │
            ├─ Yes → apps/factory/components
            │
            └─ No
               │
               ├─ Could a non-Factory app (Finance app, Branch app,
               │  Storefront app) reuse it unchanged?
               │
               ├─ Yes → packages/ui
               │
               └─ No (Factory-only generic block)
                       │
                       └─ apps/factory/components
```

Concretely:

* `Button`, `Input`, `Card`, `Table`, `Alert`, `Skeleton`, `Calendar`, `Dialog`, `KpiCard`, `EmptyState` → `packages/ui`. **Never duplicate these.**
* `PageHeader`, `SectionCard`, `MiniKpi`, `ValidationPanel`, `OutcomeList`, `StatusBanner`, `ConfirmDialog`, `StickyActionsCell` → `apps/factory/components`.

If a Factory component proves valuable in a second app, promote it to `packages/ui` — but only after extracting Factory-specific copy / tone defaults.

---

## 10. UI Review Checklist (mandatory pre-merge)

Every PR that adds or changes a Factory page must pass this checklist. Paste it into the PR description and tick each box.

```
### Composition
- [ ] The page begins with <PageContainer> and <PageHeader>.
- [ ] No bespoke replacement for ActionGroup, SectionCard, StatusBanner,
      MiniKpi, ValidationPanel, OutcomeList, or DataTableScroll.
- [ ] No new wrappers, layout helpers, or design tokens introduced.
- [ ] No copy-pasted JSX block already present in another feature.

### Visual consistency
- [ ] Tones are picked from `Tone` (default | primary | info | success | warning | danger).
- [ ] Section card icons use muted-foreground; only PageHeader icon carries colour.
- [ ] Spacing follows PageContainer / PageSection defaults (no inline space-y-* overrides).
- [ ] Money / grams use formatMoney / formatGrams.

### Responsive behaviour
- [ ] Verified at 360px, 768px, 1024px, 1440px.
- [ ] Tables keep the shared fixed viewport, wrap in DataTableScroll, and scroll internally without breaking layout.
- [ ] Pagination remains mounted and anchored on first, middle, last, empty, loading, and error states.
- [ ] Header CTAs stack full-width on mobile (ActionGroup default).
- [ ] No fixed widths that break below sm.

### Accessibility
- [ ] One <h1> per route (delivered by PageHeader).
- [ ] All icon-only buttons carry translated aria-label.
- [ ] Form fields are inside FieldBlock or carry aria-label.
- [ ] No information conveyed by colour alone.
- [ ] Keyboard tab order is logical; focus visible.
- [ ] ConfirmDialog used for any destructive action.

### Design system compliance
- [ ] No new atom added in the Factory app.
- [ ] All Tailwind colour utilities for status come from tone helpers.
- [ ] Imports from @maharaja/ui only at the package root.
- [ ] Imports from apps/factory/components via the barrel.

### Interaction consistency
- [ ] Loading state uses PageLoading (matching variant).
- [ ] Empty/loading/error table states stay inside the fixed shell using TableEmptyRow/TableStateRow.
- [ ] Error state uses PageError (page-level) or FieldError (field/dialog).
- [ ] Success/warning surfaces use StatusBanner, not bespoke Alert markup.

### State handling
- [ ] Loading: skeleton shown before first paint.
- [ ] Empty: clear "no rows match" or "no data yet" copy.
- [ ] Error: actionable message; never silent.
- [ ] Success: confirmation via toast (notify) or StatusBanner.
- [ ] Async confirm dialogs: spinner + disabled buttons during submit.

### RTL support
- [ ] No `pl-*` / `pr-*` / `left-*` / `right-*`. Only `ps-*` / `pe-*` / `start-*` / `end-*`.
- [ ] Arrows / chevrons mirror in RTL (global `app/globals.css` rule — no per-icon `rtl:rotate-180`).
- [ ] DatePicker popover aligns based on `dir`.
- [ ] All Arabic strings reviewed by a native-speaking teammate (or marked TODO).

### Mobile usability
- [ ] Buttons reach the 44×44 touch target (use size="sm" or larger for tap actions).
- [ ] Sticky action columns are reachable without horizontal-scroll dead zones.
- [ ] Filter bar collapses cleanly under 640px.
- [ ] No horizontal page scroll on a 360px viewport (only intentional table scroll).
```

---

## 11. Adding a new Factory persona

The framework is designed so a new persona (e.g. General Manager, Procurement Specialist) does not require new layout primitives. Follow this recipe:

1. Create the feature folder under `apps/factory/features/<persona-or-capability>/`.
2. Compose the new pages from the existing components — `PageContainer`, `PageHeader`, `SectionCard`, `ValidationPanel`, etc.
3. Add domain-specific tone mappings to the feature's `ui/styles.ts` (badge classes for new status enums) — never invent new tone keys.
4. Register the routes in `apps/factory/config/routes.ts` and the menu in `apps/factory/config/navigation.ts`.
5. Run the UI Review Checklist before merging.

If you find yourself reaching for a JSX pattern that does not exist in the framework, stop. File a proposal to extend the framework — do not solve it inside the feature.
