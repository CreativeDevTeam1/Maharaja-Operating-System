# Maharaja Operating System — Architecture

## Overview

This is a **npm workspaces + Turborepo monorepo** containing three production Next.js apps and a shared packages layer. All atomic and molecule UI components live outside the apps and are imported into each one. App-specific composite components (Navbar, Sidebar, feature layouts) live inside their respective app and are assembled from shared pieces — they never move to the shared layer unless they are needed by more than one app.

---

## Directory Tree

```
Maharaja-Operating-System/
│
├── apps/
│   ├── factory/                              # Inventory & operations management app (port 3000)
│   │   ├── app/                              # Next.js App Router pages (thin route wrappers only)
│   │   │   ├── (auth)/login/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx                # App shell: FactoryShell composite
│   │   │       ├── inventory/                # Routes: overview + workflow sub-routes (each ~6 lines, renders a feature UI)
│   │   │       ├── notifications/
│   │   │       ├── skus/
│   │   │       └── suppliers/
│   │   ├── components/                       # Factory UI Framework — categorized composite library
│   │   │   ├── FactoryShell/                 # App shell (sidebar + top bar + breadcrumb + account menu)
│   │   │   ├── layout/                       # PageContainer, PageSection, ActionGroup
│   │   │   ├── page-header/                  # PageHeader (toned icon + title + actions)
│   │   │   ├── feedback/                     # StatusBanner, PageLoading, PageError, FieldError
│   │   │   ├── cards/                        # SectionCard, MiniKpi
│   │   │   ├── data-display/                 # Metric/MetricGrid, SummaryItem/SummaryGrid, OutcomeRow,
│   │   │   │                                 # ValidationItem, FieldBlock, DatePicker
│   │   │   ├── data-table/                   # DataTableScroll, StickyActions, TableEmptyRow
│   │   │   ├── filters/                      # FilterBar, FilterField, SearchInput
│   │   │   ├── forms/                        # FormGrid
│   │   │   ├── workflow/                     # ValidationPanel, OutcomeList, ApprovalStatusBadge, approval-state
│   │   │   ├── dialogs/                      # ConfirmDialog
│   │   │   └── index.ts                      # Public barrel — feature UIs import from here
│   │   ├── features/                         # Feature-scoped clean architecture modules
│   │   │   ├── auth/                         # domain / application / infrastructure / ui
│   │   │   ├── dashboard/
│   │   │   ├── inventory/                    # Inventory overview workspace
│   │   │   ├── goods-receipts/               # New goods receipt + saved receipt detail
│   │   │   ├── kitchen-dispatch/             # Dispatch queue, record, result
│   │   │   ├── branch-distribution/          # Branch direct distribution queue, record, result
│   │   │   ├── employee-consumption/         # Consumption record + GM approval status
│   │   │   ├── inventory-adjustment/         # Adjustment form + GM approval status
│   │   │   ├── alerts-monitoring/            # Alerts triage queue + alert detail
│   │   │   ├── documents-finance/            # Documents & finance export status
│   │   │   ├── notifications/
│   │   │   ├── skus/
│   │   │   └── suppliers/
│   │   ├── hooks/                            # App-wide hooks only (not feature-specific)
│   │   ├── lib/                              # Cross-cutting Factory helpers
│   │   │   ├── api.ts                        # Typed API client for this app
│   │   │   ├── formatting.ts                 # formatMoney, formatGrams, formatNumber, formatPercent
│   │   │   ├── tones.ts                      # Tone type + tone class maps
│   │   │   ├── use-factory-translation.ts    # { t, isRtl, dir, language }
│   │   │   └── index.ts                      # Public barrel
│   │   ├── providers/                        # Factory-only provider composition
│   │   ├── config/                           # App-level config (nav items, route constants, route policies)
│   │   ├── proxy.ts                          # Next.js request boundary for protected routes
│   │   └── styles/
│   │
│   ├── finance/                              # Finance & reporting app
│   │   ├── app/
│   │   ├── components/                       # Finance-only composite components
│   │   ├── features/
│   │   ├── lib/
│   │   ├── providers/
│   │   └── styles/
│   │
│   ├── pos/                                  # Point-of-sale app
│   │   ├── app/
│   │   ├── components/                       # POS-only composite components
│   │   ├── features/
│   │   ├── lib/
│   │   ├── providers/
│   │   └── styles/
│   │
│   └── storybook/                            # Component development & documentation
│       ├── .storybook/
│       │   ├── main.cjs                      # Storybook config, Vite, story globs
│       │   ├── preview.tsx                   # Global decorators, a11y config, Chromatic modes
│       │   └── test-runner.ts                # axe-playwright a11y test runner
│       └── docs/                             # MDX guidance docs
│           ├── 1-introduction.mdx
│           ├── 2-theming-and-rtl.mdx
│           ├── 3-accessibility.mdx
│           └── 4-testing.mdx
│
├── packages/
│   ├── ui/                                   # @maharaja/ui — shared atomic & molecule components
│   │   └── src/
│   │       ├── components/                   # 59 components + .stories.tsx files
│   │       ├── styles/
│   │       │   └── globals.css               # Design tokens (CSS variables) + Tailwind v4 layers
│   │       ├── lib/                          # cn(), tone(), shared utilities
│   │       └── providers/                    # ThemeProvider, AppPreferencesProvider
│   │
│   ├── design-system/                        # @maharaja/design-system — raw tokens, icons, typography
│   │   └── src/
│   │       ├── icons/
│   │       ├── styles/
│   │       ├── themes/
│   │       ├── tokens/
│   │       └── typography/
│   │
│   ├── api/                                  # @maharaja/api — typed API clients and DTOs
│   │   └── src/
│   │       ├── clients/
│   │       ├── dto/
│   │       ├── errors/
│   │       ├── factory/
│   │       ├── interceptors/
│   │       ├── queries/
│   │       ├── realtime/
│   │       ├── repositories/
│   │       └── services/
│   │
│   ├── auth/                                 # @maharaja/auth — session, guards, role permissions
│   │   └── src/
│   │       ├── domain/
│   │       ├── application/
│   │       ├── infrastructure/
│   │       ├── guards/
│   │       ├── middleware/
│   │       ├── permissions/
│   │       ├── protected-routes/
│   │       ├── roles/
│   │       ├── session/
│   │       └── server.ts
│   │
│   ├── types/                                # @maharaja/types — shared TypeScript types
│   │   └── src/
│   │       ├── common/
│   │       ├── factory/
│   │       ├── finance/
│   │       └── pos/
│   │
│   ├── utils/                                # @maharaja/utils — pure utility functions
│   │   └── src/
│   │       ├── currency/
│   │       ├── date/
│   │       ├── formatters/
│   │       ├── guards/
│   │       └── validation/
│   │
│   ├── config/                               # @maharaja/config — shared ESLint, Prettier, TS, Tailwind configs
│   └── resources/                            # @maharaja/resources — shared images, fonts
│
├── tooling/
├── scripts/
├── turbo.json
└── package.json                              # Root workspace config
```

---

## Component Dependency Diagram

```
┌─────────────────────────────────────────────────────────────────┐
│                        SHARED LAYER                             │
│                     (packages/ui)                               │
│                                                                 │
│  Atoms                    Molecules                             │
│  ─────────────────────    ──────────────────────────────────    │
│  Button    Input          Card          KpiCard                 │
│  Badge     Label          Table         AlertCard               │
│  Avatar    Checkbox       Dialog        EmptyState              │
│  Spinner   Switch         Combobox      ErrorState              │
│  Tooltip   Slider         DropdownMenu  NotificationBell        │
│  Kbd       Separator      Breadcrumb    Sidebar (primitives)    │
│  Progress  Toggle         Select        AppNavbar               │
│  Skeleton  RadioGroup     Sheet         Pagination              │
│            Textarea       Drawer        ResponsiveTabs          │
│                           Alert         ...59 total             │
└───────────────────────┬─────────────────────────────────────────┘
                        │  imported via  @maharaja/ui
          ┌─────────────┼──────────────┐
          │             │              │
          ▼             ▼              ▼
┌──────────────┐ ┌──────────────┐ ┌──────────────┐
│   FACTORY    │ │   FINANCE    │ │     POS      │
│  apps/       │ │  apps/       │ │  apps/       │
│  factory/    │ │  finance/    │ │  pos/        │
│              │ │              │ │              │
│  Composites  │ │  Composites  │ │  Composites  │
│  ──────────  │ │  ──────────  │ │  ──────────  │
│  Navbar      │ │  Navbar      │ │  Navbar      │
│  Sidebar     │ │  Sidebar     │ │  Sidebar     │
│  DashNav     │ │  ReportNav   │ │  POSLayout   │
│  InventoryX  │ │  FinanceX    │ │  CartPanel   │
│  ...         │ │  ...         │ │  ...         │
└──────────────┘ └──────────────┘ └──────────────┘
          │             │              │
          └─────────────┼──────────────┘
                        │  also import
          ┌─────────────┼──────────────┐
          ▼             ▼              ▼
   @maharaja/api   @maharaja/auth  @maharaja/types
   @maharaja/utils @maharaja/design-system
```

**Rule:** arrows only point downward. Shared packages never import from apps. Apps never import from each other.

---

## Mandatory Application Architecture

Every production app uses the same high-level layers. The Factory app is the reference implementation and must be used as the default pattern for new work.

```
apps/<app>/
├── app/                         # Next.js App Router only
├── components/                  # App-only composite components
├── config/                      # App route, navigation, labels, static policies
├── features/                    # Feature modules
├── providers/                   # App-level provider composition
├── hooks/                       # App-wide hooks only, not feature-specific hooks
├── lib/                         # App-level infrastructure shims
└── styles/                      # App-only CSS when needed
```

### App Router Layer

`apps/<app>/app` is the routing boundary only. Route files must stay thin.

Allowed in route files:

- Import a feature UI component and render it.
- Compose a route layout.
- Export Next.js metadata, loading, error, not-found, and route config.
- Perform route-level redirects when the redirect is a routing concern.

Not allowed in route files:

- Mock data arrays.
- Business rules.
- Form validation.
- API calls directly from UI event handlers.
- Role or permission matrices.
- Large page components.
- `localStorage`, `sessionStorage`, or token logic except through a feature/application service.

Example:

```tsx
// apps/factory/app/dashboard/page.tsx
import { FactoryDashboard } from "../../features/dashboard/ui/factory-dashboard"

export default function Page() {
  return <FactoryDashboard />
}
```

### Feature Layer

Each feature must use the following internal structure when it contains more than a single presentational component:

```
apps/<app>/features/<feature>/
├── domain/                      # Types, entities, value objects, validation, pure rules
├── application/                 # Use cases, services, hooks that orchestrate use cases
├── infrastructure/              # Repositories, adapters, mappers, mock implementations
└── ui/                          # Feature screens and feature-specific components
```

Layer rules:

- `domain` is framework-agnostic and must not import React, Next.js, browser APIs, or API clients.
- `application` may import domain contracts and orchestrate repositories/services. React hooks belong here when they coordinate feature state.
- `infrastructure` implements contracts. Mock data is allowed only here.
- `ui` renders state and delegates actions to application hooks/services.
- `ui` may import shared UI from `@maharaja/ui`, but must not instantiate API clients or contain replaceable mock data.

Feature modules may import shared packages and their own feature siblings downward:

```
ui -> application -> domain
ui -> infrastructure only for wiring local adapters when no provider exists yet
application -> domain
infrastructure -> domain/application contracts
```

Feature modules must not import from another feature's internals. If two features need the same type or rule, move it to `packages/types`, `packages/utils`, `packages/auth`, or a clearly named shared app-level module.

### App Components Layer

`apps/<app>/components` contains app-only composites such as `FactoryShell`, `FactorySidebar`, `FactoryNavbar`, or complex layout surfaces.

In the Factory app, this directory has been formalized into the **Factory UI Framework** — a categorized composite library backed by a governance doc. See the dedicated section below.

Rules:

- App components assemble shared primitives from `@maharaja/ui`.
- App components may read session/permission state through `@maharaja/auth`.
- App components may read app config from `apps/<app>/config`.
- App components must not define mock API data or persistence rules.
- Feature UI must import composites from the app barrel (`apps/<app>/components`), not reach into category sub-paths.

### Config Layer

`apps/<app>/config` is the source for static app policy and navigation:

- Route constants.
- Navigation groups.
- Breadcrumb labels.
- Permission checks attached to routes/nav items.
- Feature flags that are static at build time.

Dynamic settings from a backend do not belong here. They belong behind repositories or configuration services.

### Providers Layer

`apps/<app>/providers` composes app-level dependencies such as session providers, query clients, or app-only contexts.

Providers wire implementations to contracts. They must not contain feature business rules.

---

## Factory UI Framework

The Factory app sits on three layers. The middle layer — the Factory UI Framework — is the Factory-specific composite library that every persona screen must compose from. Its full catalogue, usage rules, accessibility requirements, and pre-merge checklist live in `FACTORY_UI_GUIDELINES.md`. Persona definitions and the Factory ↔ Finance boundary live in `FACTORY_PERSONAS.md`.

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

| Layer            | Owns                                                                    | May not own                                  |
| ---------------- | ----------------------------------------------------------------------- | -------------------------------------------- |
| `@maharaja/ui`   | Tokens, atomic primitives, generic layout utils                         | Factory branding, workflow concepts, copy    |
| Factory UI       | Page scaffolds, workflow patterns, tones, formatting, translation hook  | Atomic primitives, design-system tokens      |
| Feature pages    | Domain types, business logic, page composition, copy                    | New layout/spacing primitives, new tokens    |

### Promotion rule

- If two unrelated Factory pages would render the same block of JSX → promote to `apps/factory/components/<category>`.
- If three unrelated apps would render the same block of JSX → promote to `@maharaja/ui`.

### Categorized component catalogue

The framework is organized by intent, not by domain. Each category exports through a category barrel; the top-level `apps/factory/components/index.ts` re-exports them.

| Category        | Components                                                           |
| --------------- | -------------------------------------------------------------------- |
| `layout/`       | `PageContainer`, `PageSection`, `ActionGroup`                        |
| `page-header/`  | `PageHeader`                                                         |
| `feedback/`     | `StatusBanner`, `PageLoading`, `PageError`, `FieldError`             |
| `cards/`        | `SectionCard`, `MiniKpi`                                             |
| `data-display/` | `Metric`/`MetricGrid`, `SummaryItem`/`SummaryGrid`, `OutcomeRow`, `ValidationItem`, `FieldBlock`, `DatePicker` |
| `data-table/`   | `DataTableScroll`, `StickyActionsHead`, `StickyActionsCell`, `TableEmptyRow` |
| `filters/`      | `FilterBar`, `FilterField`, `SearchInput` (multi-value refinements use `FilterMultiSelect` from `@maharaja/ui`; a `Switch` is never a filter) |
| `forms/`        | `FormGrid`                                                           |
| `workflow/`     | `ValidationPanel`, `OutcomeList`, `ApprovalStatusBadge`, `approvalStateVisual` |
| `dialogs/`      | `ConfirmDialog`                                                      |
| `FactoryShell/` | App shell (sidebar + top bar)                                        |

### Factory cross-cutting helpers (`apps/factory/lib/`)

| Helper                     | Purpose                                                              |
| -------------------------- | -------------------------------------------------------------------- |
| `use-factory-translation`  | `{ t, isRtl, dir, language }` — feature pages read language here     |
| `formatting`               | `formatMoney`, `formatGrams`, `formatNumber`, `formatPercent`        |
| `tones`                    | `Tone` union and tone → Tailwind class maps                          |

### Framework rules

- Feature UI must import from the `apps/factory/components` barrel and the `apps/factory/lib` barrel. Never deep-import a category file (e.g. `components/cards/section-card`).
- Feature UI must not introduce new layout primitives, spacing constants, color tokens, or tone vocabularies. If a pattern is missing, add it to the framework first.
- The framework must not import from any feature module. Dependency arrow points feature → framework → `@maharaja/ui` only.
- Every page is composed inside a `PageContainer` whose first child is a `PageHeader`.
- All copy that ships in feature UI flows through `useFactoryTranslation`. Hardcoded English/Arabic strings are not allowed.
- All money/quantity/percentage rendering goes through `apps/factory/lib/formatting`.
- All status color choices go through `Tone` + the tone class maps in `apps/factory/lib/tones`.

### Governance docs

- `FACTORY_UI_GUIDELINES.md` — full component catalogue, props contracts, accessibility requirements, RTL/theming rules, and the **mandatory pre-merge UI Review Checklist**.
- `FACTORY_PERSONAS.md` — Inventory Manager / General Manager scope, permissions, and the Factory OS ↔ standalone Finance app boundary.

Both docs are the source of truth for their topic; this Architecture doc references them rather than duplicating them.

---

## Authentication Architecture

Authentication is a shared package responsibility because every app must consume the same session, token, guard, and RBAC model.

```
packages/auth/src/
├── domain/                      # Auth types, contracts, errors
├── application/                 # AuthService and auth use cases
├── infrastructure/              # Replaceable auth repositories/adapters
├── session/                     # Session storage, cookies, React provider
├── permissions/                 # Permission matrix and access helpers
├── roles/                       # Role labels and role-specific helpers
├── guards/                      # Guard helpers
├── protected-routes/            # Client protected route components
├── middleware/                  # Server/proxy route helper predicates
└── server.ts                    # Server-safe exports only
```

Rules:

- UI must call `useSession()` or an app-level auth hook. UI must not read or write tokens directly.
- Login flows must call an `AuthRepository` through `AuthService`.
- Session persistence must go through `SessionStoragePort`.
- Mock auth users and mock tokens must live only in auth infrastructure adapters.
- Route protection must exist in both places:
  - Server boundary: `proxy.ts` redirects unauthenticated protected paths.
  - Client boundary: `ProtectedRoute` prevents protected UI from rendering during hydration.
- Permissions must use explicit permission strings such as `factory.dashboard.read`, not ad hoc role-name checks in UI.
- Roles are coarse identity groups. Permissions are the authorization surface used by routes, navigation, and actions.

Future JWT support must fit the existing `AuthTokenSet` shape:

```ts
type AuthTokenSet = {
  accessToken: string
  refreshToken?: string
  tokenType: "Bearer"
  expiresAt: string
}
```

Future refresh-token support must replace the repository implementation, not the UI:

```ts
interface AuthRepository {
  login(credentials: LoginCredentials): Promise<LoginResult>
  refresh(session: AuthSession): Promise<LoginResult>
  revoke(session: AuthSession): Promise<void>
}
```

---

## API and Data Access Strategy

`packages/api` owns reusable API clients, DTOs, error types, and service groups. Apps consume it through feature repositories or thin app-level shims.

Rules:

- UI components must not import `ApiClient` directly.
- Route files must not call API services directly.
- Feature `application` code depends on repository contracts, not concrete HTTP clients.
- Feature `infrastructure` implements repository contracts using `@maharaja/api`.
- Mock data must be implemented as a repository adapter, not as arrays inside UI.
- API DTOs may differ from domain models. Use mappers in `infrastructure` when backend shapes differ from UI/domain needs.
- Mutating API calls must support idempotency when the API layer exposes it.
- API errors must be normalized before reaching UI. UI renders user-safe messages and does not branch on raw HTTP response bodies.

Example repository pattern:

```ts
// features/dashboard/application/dashboard-service.ts
export interface FactoryDashboardRepository {
  getOverview(): Promise<FactoryDashboardOverview>
}

export class FactoryDashboardService {
  constructor(private readonly repository: FactoryDashboardRepository) {}

  getOverview() {
    return this.repository.getOverview()
  }
}
```

```ts
// features/dashboard/infrastructure/mock-dashboard-repository.ts
export class MockFactoryDashboardRepository implements FactoryDashboardRepository {
  async getOverview() {
    return overview
  }
}
```

When the backend is ready, create an API-backed repository with the same interface and swap the provider/wiring only.

---

## State Management Strategy

Use the smallest state owner that fits the data lifecycle.

| State type | Owner |
| --- | --- |
| Local input state | Feature UI component or feature application hook |
| Form validation state | Feature application hook + domain validation |
| Auth session | `@maharaja/auth` session provider |
| App preferences | `@maharaja/ui` providers |
| Route protection | `proxy.ts` + `ProtectedRoute` |
| Remote server state | Feature application hook backed by repository contract |
| Cross-feature domain state | Shared package or app provider, only after clear reuse exists |

Rules:

- Do not introduce global state for page-local workflows.
- Do not store server data in app components unless it is truly app-wide.
- Do not put business decisions in React render blocks when they can be pure domain functions.
- Loading and error states are part of feature application state and must be represented explicitly.

---

## Localization and RTL Strategy

Language and direction are app preferences, not feature state.

Rules:

- Use `AppPreferencesProvider` from `@maharaja/ui` as the language source of truth.
- Read language through `useLanguagePreference()`.
- Switch language through `setLanguage("en" | "ar")` or `toggleLanguage()`.
- The provider must update both `document.documentElement.lang` and `document.documentElement.dir`.
- The root layout must seed language from the `maharaja-language` cookie so the first render has the correct `lang` and `dir`.
- Arabic uses `dir="rtl"`; English uses `dir="ltr"`.
- App shells must expose an explicit language selector. Do not rely only on a single-letter icon if users need to discover Arabic/RTL mode.
- Use Tailwind logical properties for spacing and alignment: `ms`, `me`, `ps`, `pe`, `text-start`, `text-end`.
- Keep numbers, IDs, codes, emails, SKU codes, and idempotency keys `dir="ltr"` even inside Arabic pages.
- Feature pages may render Arabic copy, but must not own language persistence.
- Static copy in the Factory app is keyed against the JSON catalogue in `apps/factory/localization/{en,ar}.json` and resolved with `t("<feature>.<key>")` via `useFactoryTranslation` (resolver in `apps/factory/lib/i18n.ts`). Both locale files share an identical key set; adding a language = add `<locale>.json` + register it. See `apps/factory/localization/README.md`.
- RTL polish that is identical everywhere lives once in `apps/factory/app/globals.css`, not per component: directional chevrons/arrows mirror via the `lucide-<icon>` classes, and numeric `.font-mono` values keep LTR digit order while right-aligning. Do not add per-icon `rtl:rotate-180`.
- Currency is **EGP** (Egypt); all money flows through `formatMoney`.

Factory shell requirement:

- Desktop top bar exposes a language dropdown with `English` and `العربية`.
- Mobile actions menu exposes the same language options.
- Sidebar side follows language direction: left for English, right for Arabic.

---

## Factory App Reference Structure

The Factory app is the reference implementation. New apps and new feature work must follow it.

```
apps/factory/
├── app/                              # Route files only — each ~6 lines, renders a feature UI
│   ├── (auth)/login/page.tsx
│   ├── dashboard/layout.tsx          # Mounts FactoryShell
│   ├── dashboard/page.tsx
│   ├── dashboard/inventory/...       # Workflow sub-routes wrap feature UIs
│   ├── dashboard/notifications/
│   ├── dashboard/skus/
│   ├── dashboard/suppliers/
│   ├── error.tsx / loading.tsx / not-found.tsx
│   └── page.tsx
├── components/                       # Factory UI Framework (see Factory UI Framework section)
│   ├── FactoryShell/
│   ├── layout/  page-header/  feedback/  cards/
│   ├── data-display/  data-table/  filters/  forms/  workflow/  dialogs/
│   └── index.ts                      # Public barrel
├── config/
│   ├── navigation.ts
│   └── routes.ts
├── features/                         # Every feature: domain / application / infrastructure / ui
│   ├── auth/
│   ├── dashboard/
│   ├── inventory/
│   ├── goods-receipts/
│   ├── kitchen-dispatch/
│   ├── branch-distribution/
│   ├── employee-consumption/
│   ├── inventory-adjustment/
│   ├── alerts-monitoring/
│   ├── documents-finance/
│   ├── notifications/
│   ├── skus/
│   └── suppliers/
├── lib/                              # api.ts, formatting, tones, use-factory-translation, index.ts
├── providers/
│   └── factory-providers.tsx
└── proxy.ts
```

Factory-specific rules:

- `FactoryShell` owns shell composition only: sidebar, top bar, breadcrumb, account menu, notification entry point.
- Factory navigation must come from `config/navigation.ts`.
- Route constants and route permissions must come from `config/routes.ts`.
- Every feature follows the four-folder clean-architecture layout. No page logic lives in `app/`.
- Feature UI imports composites from `apps/factory/components` and helpers from `apps/factory/lib` — never deep-imports.
- Login UI must be loaded through `features/auth/ui`.
- All eleven inventory workflows have been migrated out of `app/dashboard/...` and now live as feature modules. Backend integration proceeds by replacing repository adapters under `features/<feature>/infrastructure/`.

---

## Backend Synchronization Plan

Backend integration must be adapter replacement, not UI refactoring.

1. Define or confirm DTOs in `packages/api/src/<domain>/dto.ts`.
2. Add API service functions in `packages/api/src/<domain>/services.ts`.
3. Create a feature repository contract in `apps/<app>/features/<feature>/application`.
4. Implement an API-backed repository in `apps/<app>/features/<feature>/infrastructure`.
5. Replace mock repository wiring in the provider or service factory.
6. Keep feature UI and route files unchanged.

Do not start backend integration by importing API clients into pages. That bypasses the architecture and creates coupling.

---

## Migration Policy for Legacy Factory Pages

Some existing Factory pages predate the stricter feature architecture. Migrate them opportunistically before connecting backend endpoints.

For each legacy page:

1. Move page-local types and pure rules to `features/<feature>/domain`.
2. Move mock arrays and persistence adapters to `features/<feature>/infrastructure`.
3. Move orchestration hooks to `features/<feature>/application`.
4. Move rendered screen/components to `features/<feature>/ui`.
5. Leave the route file as a thin wrapper.
6. Add route/nav permissions in `config/routes.ts` and `config/navigation.ts`.
7. Run typecheck and lint for the affected workspace.

Migration status (as of 2026-05-31):

1. Authentication and shell — **done**.
2. Dashboard — **done**.
3. Inventory overview — **done**.
4. Suppliers and SKUs — **done**.
5. Notifications — **done**.
6. Inventory transaction workflows (goods receipts, kitchen dispatch, branch distribution, employee consumption, inventory adjustment, alerts monitoring) — **done**.
7. Documents and finance status — **done**.

All legacy Factory pages are now thin route wrappers over feature modules. Next phase is backend integration via adapter swap-out under each `features/<feature>/infrastructure/`.

---

## How Shared Components Are Consumed

Every app declares `@maharaja/ui` as a workspace dependency. In npm workspaces this resolves to the local `packages/ui` source — no build step required in development.

```json
// apps/factory/package.json
{
  "dependencies": {
    "@maharaja/ui": "*",
    "@maharaja/api": "*",
    "@maharaja/auth": "*",
    "@maharaja/types": "*",
    "@maharaja/utils": "*",
    "@maharaja/design-system": "*"
  }
}
```

**Importing in app code:**

```tsx
// Any file inside apps/factory/, apps/finance/, or apps/pos/
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  Badge,
  Avatar,
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
} from "@maharaja/ui"
```

**Global styles** — each app imports the token layer once in its root layout. Never re-import Tailwind in app files.

```tsx
// apps/factory/app/layout.tsx
import "@maharaja/ui/globals.css"
```

**Theme + direction** — wrap the app tree with the shared providers:

```tsx
import { ThemeProvider, AppPreferencesProvider } from "@maharaja/ui"
import { Direction } from "radix-ui"

export default function RootLayout({ children }) {
  const dir = "ltr" // or "rtl" for Arabic
  return (
    <html lang="en" dir={dir}>
      <body>
        <ThemeProvider>
          <Direction.DirectionProvider dir={dir}>
            <AppPreferencesProvider>
              {children}
            </AppPreferencesProvider>
          </Direction.DirectionProvider>
        </ThemeProvider>
      </body>
    </html>
  )
}
```

---

## The Two-Layer Component Pattern

### Layer 1 — Shared (atoms & molecules) — `packages/ui`

- Built and documented in Storybook
- Tested visually (Chromatic, 4 modes), for accessibility (Axe / WCAG 2.1 AA), and interactively (play functions)
- No business logic, no API calls, no app-specific data
- **Never modified for a single app's need**

### Layer 2 — App-specific (composites / organisms) — `apps/<app>/components/`

- Assembled from shared atoms and molecules
- May contain business logic, role checks, navigation state, API hooks
- Live entirely inside the app that needs them
- Not documented in Storybook (they are integration surfaces, not reusable units)

**Concrete example — Factory Navbar:**

```tsx
// apps/factory/components/Navbar/index.tsx
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbSeparator,
  Avatar,
  AvatarImage,
  AvatarFallback,
  Button,
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  Tooltip,
  TooltipTrigger,
  TooltipContent,
} from "@maharaja/ui"
import { Sun, Moon, Globe } from "lucide-react"
import { useSession } from "@maharaja/auth"
import { useTheme } from "@maharaja/ui"

export function FactoryNavbar() {
  const { user } = useSession()
  const { theme, setTheme } = useTheme()

  return (
    <header className="flex h-14 items-center justify-between border-b px-4">
      {/* Breadcrumb — shared atom */}
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink href="/dashboard">Dashboard</BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbSeparator />
        </BreadcrumbList>
      </Breadcrumb>

      <div className="flex items-center gap-2">
        {/* Theme toggle — shared Button + Tooltip */}
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              variant="ghost"
              size="icon"
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              aria-label="Toggle theme"
            >
              {theme === "dark" ? <Sun className="size-4" /> : <Moon className="size-4" />}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Toggle theme</TooltipContent>
        </Tooltip>

        {/* Language switch — shared Button */}
        <Button variant="ghost" size="sm">EN / AR</Button>

        {/* User avatar + menu — shared Avatar + DropdownMenu */}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Avatar className="cursor-pointer">
              <AvatarImage src={user?.avatar} />
              <AvatarFallback>{user?.name?.[0]}</AvatarFallback>
            </Avatar>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem>Profile</DropdownMenuItem>
            <DropdownMenuItem>Sign out</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>
    </header>
  )
}
```

**Concrete example — Factory Sidebar:**

```tsx
// apps/factory/components/Sidebar/index.tsx
import {
  Sidebar,
  SidebarHeader,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuBadge,
} from "@maharaja/ui"
import { usePathname } from "next/navigation"
import { factoryNavGroups } from "../../config/navigation"  // factory-specific nav config

export function FactorySidebar() {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader>
        {/* Logo */}
      </SidebarHeader>
      <SidebarContent>
        {factoryNavGroups.map((group) => (
          <SidebarGroup key={group.label}>
            <SidebarGroupLabel>{group.label}</SidebarGroupLabel>
            <SidebarGroupContent>
              <SidebarMenu>
                {group.items.map((item) => (
                  <SidebarMenuItem key={item.href}>
                    <SidebarMenuButton asChild isActive={pathname === item.href}>
                      <a href={item.href}>
                        <item.icon />
                        {item.label}
                      </a>
                    </SidebarMenuButton>
                    {item.badge && <SidebarMenuBadge>{item.badge}</SidebarMenuBadge>}
                  </SidebarMenuItem>
                ))}
              </SidebarMenu>
            </SidebarGroupContent>
          </SidebarGroup>
        ))}
      </SidebarContent>
      <SidebarFooter>
        {/* Settings, user info */}
      </SidebarFooter>
    </Sidebar>
  )
}
```

---

## How to Add a New App-Specific Component

Follow these steps every time you need a new composite component inside any app.

### Step 1 — Confirm it belongs in the app, not the shared layer

Ask: "Will more than one app need this exact component?" If no → app layer. If yes → shared layer (and only after explicit agreement).

### Step 2 — Create the folder

```
apps/<app>/components/<ComponentName>/
├── index.tsx        # The component
└── types.ts         # Props types (if non-trivial)
```

Example for a new `InventoryFilters` component in Factory:

```
apps/factory/components/InventoryFilters/
├── index.tsx
└── types.ts
```

### Step 3 — Import only from shared packages

```tsx
// apps/factory/components/InventoryFilters/index.tsx
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
  Button,
  Badge,
  Field,
} from "@maharaja/ui"
import type { InventoryFiltersProps } from "./types"
```

Never import from another app. Never import from `packages/ui/src/components/...` directly — always go through `@maharaja/ui`.

### Step 4 — Wire in the feature data layer

```tsx
import { useInventoryFilters } from "../../features/inventory/application/use-inventory-filters"
import { useInventoryCategories } from "../../features/inventory/application/use-inventory-categories"
```

Hooks that fetch data belong in `apps/<app>/features/<feature>/application/`. `apps/<app>/hooks/` is only for app-wide browser or layout hooks that do not belong to one feature. Keep data loading and business orchestration out of component files.

### Step 5 — Use in a page or layout

```tsx
// apps/factory/app/dashboard/inventory/page.tsx
import { InventoryFilters } from "../../../components/InventoryFilters"
```

### Step 6 — Follow RTL and theming rules

Use Tailwind logical properties — never physical left/right margins or paddings:

| Instead of    | Use           |
| ------------- | ------------- |
| `ml-*` `mr-*` | `ms-*` `me-*` |
| `pl-*` `pr-*` | `ps-*` `pe-*` |
| `text-left`   | `text-start`  |
| `text-right`  | `text-end`    |
| `left-*`      | `start-*`     |
| `border-l`    | `border-s`    |

Use CSS variable tokens (`bg-background`, `text-foreground`, `text-muted-foreground`) — never hardcode colors.

---

## Decision Reference

| Question | Answer |
| --- | --- |
| Where do Button, Card, Badge, Avatar live? | `packages/ui/src/components/` |
| Where does the Factory shell live? | `apps/factory/components/FactoryShell/` |
| Where does a Factory page scaffold (`PageContainer`, `PageHeader`, `PageSection`) live? | `apps/factory/components/layout/` and `apps/factory/components/page-header/` — import from `apps/factory/components` barrel |
| Where do Factory status banners, loaders, and inline errors live? | `apps/factory/components/feedback/` |
| Where do Factory KPI cards and metric grids live? | `apps/factory/components/cards/` and `apps/factory/components/data-display/` |
| Where do Factory filter bars and table scaffolds live? | `apps/factory/components/filters/` and `apps/factory/components/data-table/` |
| Where do approval-status, validation-panel, outcome-list composites live? | `apps/factory/components/workflow/` |
| Where do `formatMoney`, `formatGrams`, tones, and translation helpers live? | `apps/factory/lib/` (import from `apps/factory/lib` barrel) |
| Where is the Factory UI catalogue, accessibility, and pre-merge checklist documented? | `FACTORY_UI_GUIDELINES.md` |
| Where are Factory personas, permissions, and the Factory ↔ Finance boundary documented? | `FACTORY_PERSONAS.md` |
| Where does the POS cart panel live? | `apps/pos/components/CartPanel/` |
| A Finance component also needed by Factory? | Move it to `packages/ui/` (requires explicit agreement) |
| A new icon needed everywhere? | `packages/design-system/src/icons/` |
| A new shared TypeScript type? | `packages/types/src/<domain>/` |
| A reusable API client/service? | `packages/api/src/<domain>/` |
| A feature repository contract or adapter? | `apps/<app>/features/<feature>/application/` for the contract, `infrastructure/` for the implementation |
| App-only data-fetching hook? | `apps/<app>/features/<feature>/application/` by default; `apps/<app>/hooks/` only for app-wide hooks |
| App-only config (nav items, routes)? | `apps/<app>/config/` |
| Storybook story for an app composite? | No — stories are for shared components only |
| Where does login validation live? | `apps/<app>/features/auth/domain/` |
| Where does mock login live? | `packages/auth/src/infrastructure/` behind `AuthRepository` |
| Where does route protection live? | `apps/<app>/proxy.ts` plus `@maharaja/auth` `ProtectedRoute` |
| Where do feature mock datasets live? | `apps/<app>/features/<feature>/infrastructure/` behind repository contracts |
| Where do route permissions live? | `apps/<app>/config/routes.ts` and navigation checks in `apps/<app>/config/navigation.ts` |
