# Maharaja Operating System — Frontend

A production-grade, bilingual (English / Arabic) enterprise frontend built as a **Turborepo monorepo** with three independent Next.js applications sharing a single design system.

---

## Quick Start — Factory OS

```bash
# From the repo root, install all dependencies
npm install

# Run the Factory OS dev server (port 3000)
npm run dev --workspace=apps/factory

# Or run all apps in parallel via Turborepo
npx turbo dev
```

Open [http://localhost:3000](http://localhost:3000) — the app redirects to `/login`.

**Environment**: the Factory API is expected at `http://localhost:5000`. No `.env` file is needed for the frontend; the base URL is set in `apps/factory/lib/api.ts`.

---

## Table of Contents

1. [Project Overview](#1-project-overview)
2. [Monorepo Architecture](#2-monorepo-architecture)
3. [Technology Stack](#3-technology-stack)
4. [Design System — @maharaja/ui](#4-design-system--maharajaui)
5. [Theme System](#5-theme-system)
6. [Language & RTL System](#6-language--rtl-system)
7. [Layout Architecture — Factory OS](#7-layout-architecture--factory-os)
8. [Pages Built](#8-pages-built)
9. [Component Patterns](#9-component-patterns)
10. [Typography — Geist & Geist Mono](#10-typography--geist--geist-mono)
11. [Responsiveness](#11-responsiveness)
12. [Development Commands](#12-development-commands)
13. [API Contracts](#13-api-contracts)
14. [File Map — Factory OS](#14-file-map--factory-os)

---

## 1. Project Overview

Maharaja OS is an internal operating system for a food & beverage manufacturing company. It covers three operational domains, each as its own app:

| App | Port | Domain |
|-----|------|--------|
| **Factory OS** (`apps/factory`) | 3000 | Inventory, suppliers, SKUs, dispatch, receipts, adjustments |
| **POS** (`apps/pos`) | 3001 | Point of sale |
| **Finance** (`apps/finance`) | 3002 | Invoicing, financial push, AP |

All apps are bilingual (English + Arabic), RTL-aware, dark-mode capable, and share one component library.

---

## 2. Monorepo Architecture

```
maharaja-operating-system/
├── apps/
│   ├── factory/          # Factory OS — Next.js 15, port 3000
│   ├── pos/              # POS — Next.js 15, port 3001
│   ├── finance/          # Finance — Next.js 15, port 3002
│   └── storybook/        # Component documentation
├── packages/
│   ├── ui/               # @maharaja/ui — shared design system & components
│   ├── design-system/    # @maharaja/design-system — tokens & primitives
│   ├── api/              # @maharaja/api — typed API client
│   ├── auth/             # @maharaja/auth — JWT auth helpers
│   ├── types/            # @maharaja/types — shared TypeScript types
│   ├── utils/            # @maharaja/utils — shared utility functions
│   └── config/           # @maharaja/config — shared ESLint/TS config
├── turbo.json            # Turborepo pipeline
├── package.json          # npm workspaces root
└── tsconfig.base.json    # Shared TypeScript base config
```

### Key rules

- Shadcn components are installed **once** in `packages/ui/src/components` and never duplicated per app.
- Apps import from `@maharaja/ui` or a deep path like `@maharaja/ui/components/button` — never from another app.
- All global CSS lives in `packages/ui/src/styles/globals.css`. App-specific overrides go in `apps/<app>/app/globals.css`.

---

## 3. Technology Stack

| Layer | Choice |
|-------|--------|
| Framework | Next.js 15 (App Router) |
| React | React 19 |
| Bundler (dev) | Turbopack |
| Styling | Tailwind CSS v4 (CSS-first, no `tailwind.config.js`) |
| Component base | Shadcn UI (installed into `packages/ui`) |
| Icon set | Lucide React |
| Fonts | Geist (sans) + Geist Mono (numbers & IDs) |
| State | React Context (theme + language) |
| Package manager | npm 11 with workspaces |
| Orchestration | Turborepo |

---

## 4. Design System — @maharaja/ui

Everything shared lives in `packages/ui`. The package re-exports every component from a single barrel:

```ts
// packages/ui/src/index.ts
export * from "./components/accordion"
export * from "./components/alert"
export * from "./components/badge"
export * from "./components/breadcrumb"
export * from "./components/button"
export * from "./components/card"
export * from "./components/empty"
export * from "./components/sidebar"
export * from "./components/skeleton"
export * from "./components/table"
export * from "./components/tabs"
// … and 30+ more
export * from "./providers/app-preferences-provider"
export * from "./providers/theme-provider"
```

### Color tokens (OKLCH, CSS variables)

All colors are defined as OKLCH CSS variables in `packages/ui/src/styles/globals.css`. The theme (`light` / `dark`) is toggled by swapping a CSS class on `<html>`. No inline style overrides — everything references the variables.

```css
:root {
  --background: oklch(1 0 0);
  --foreground: oklch(0.147 0.004 49.3);
  --primary: oklch(0.216 0.006 56.043);
  --muted-foreground: oklch(0.553 0.013 58.071);
  /* … */
}

.dark {
  --background: oklch(0.147 0.004 49.3);
  --foreground: oklch(0.985 0.001 106.424);
  /* … */
}
```

### Maharaja brand color

The brand orange — `rgb(241, 91, 42)` — is used for:
- Sidebar logo ring & icon background
- Avatar initials (KH)
- Navigation active indicator
- Accent highlights

### Tone system

A five-tone system is used across the entire app for consistent colour-coding of status and priority:

| Tone | Meaning | Light text | Dark text |
|------|---------|-----------|----------|
| `default` | Neutral / informational | `foreground` | `foreground` |
| `success` | OK / complete / pushed | `emerald-700` | `emerald-400` |
| `warning` | Pending / partial / low stock | `amber-700` | `amber-400` |
| `danger` | Error / expired / failed | `red-700` | `red-400` |
| `info` | In-progress / branch / sky | `sky-700` | `sky-400` |

Each tone has a badge variant (`border-*/10 bg-*/10 text-*-700`) and an icon variant (`bg-*/10 text-*-600`) used as lookup maps — no ad-hoc colour classes on individual elements.

---

## 5. Theme System

### Architecture

The theme system uses a **custom `ThemeProvider`** built in `packages/ui/src/providers/theme-provider.tsx`.

**Why custom instead of `next-themes`?**
React 19 throws when a `<script>` tag is rendered inside a component tree. `next-themes` relies on an inline script to prevent flash of unstyled content (FOUC). The custom provider eliminates the script entirely by using **cookie-based SSR**.

### How it works

1. On every theme change, the provider writes to both `localStorage` and a cookie:
   ```ts
   document.cookie = `maharaja-theme=${theme}; path=/; max-age=31536000; samesite=lax`
   ```
2. The **root layout** (`apps/factory/app/layout.tsx`) is a Server Component that reads the cookie at request time:
   ```ts
   const store = await cookies()
   const theme = store.get("maharaja-theme")?.value === "dark" ? "dark" : "light"
   ```
3. The correct class is applied to `<html>` before the first byte is sent — zero flash on navigation.
4. The client-side `ThemeProvider` hydrates with the same value via `localStorage` read in a `useEffect`.

### Logo swap on theme change

Two SVG logo variants exist in `apps/factory/public/`:
- `Responsive-logo-light-mode.svg` — dark strokes (`rgb(35,31,32)`) for light backgrounds
- `Responsive-logo-dark-mode.svg` — grey strokes (`rgb(180,180,180)`) for dark backgrounds

The sidebar and login page switch between them using `mounted && theme === "dark"` to avoid hydration mismatch on first render.

---

## 6. Language & RTL System

### Architecture

Language preference is managed by `LanguageProvider` inside `AppPreferencesProvider` (`packages/ui/src/providers/app-preferences-provider.tsx`).

### How it works

1. On every language change, the provider:
   - Updates React state
   - Writes to `localStorage`
   - Writes a cookie: `maharaja-language=ar; path=/; ...`
   - Calls `applyDocumentLanguage(lang)` which sets `document.documentElement.lang` and `document.documentElement.dir`
2. The root layout reads the language cookie at SSR time and applies `lang`, `dir`, and `colorScheme` to `<html>` before paint — no layout shift on load.
3. All client components read from `useLanguagePreference()` — a single React Context — so language changes propagate instantly without page reload and without lag.

### RTL implementation

- Tailwind's **logical property utilities** are used throughout: `ps-*` / `pe-*` (padding-start/end), `ms-*` / `me-*` (margin-start/end).
- Chevrons flip direction using two separate renders: `<ChevronRight className="rtl:hidden" />` + `<ChevronLeft className="ltr:hidden" />`, or by computing `const Chevron = isRtl ? ChevronLeft : ChevronRight`.
- The sidebar `side` prop (`"left"` / `"right"`) dynamically switches based on `isRtl`.
- All bilingual strings use an inline helper: `const t = (en: string, ar: string) => isRtl ? ar : en`.

### Zero-lag language switching

All components subscribe to `useLanguagePreference()` directly. The previous approach read `document.documentElement.dir` once at mount — this caused page content to lag behind the sidebar toggle. Now everything re-renders in the same React cycle as the toggle.

---

## 7. Layout Architecture — Factory OS

### Root layout (`apps/factory/app/layout.tsx`)

```
RootLayout (Server Component)
 ├── reads: maharaja-theme cookie
 ├── reads: maharaja-language cookie
 ├── applies: <html lang dir class colorScheme>
 ├── loads: Geist (--font-sans) + Geist Mono (--font-mono)
 └── renders:
      ThemeProvider (Client)
       └── AppPreferencesProvider (Client)
            └── {children}
```

### Dashboard layout (`apps/factory/app/dashboard/layout.tsx`)

```
TooltipProvider           ← required by SidebarMenuButton tooltip prop
 └── SidebarProvider
      ├── Sidebar (collapsible="icon", side=isRtl?"right":"left")
      │    ├── SidebarHeader
      │    │    └── Logo (theme-aware SVG) + "Maharaja / Factory OS"
      │    ├── SidebarContent
      │    │    ├── SidebarGroup: Navigation
      │    │    │    ├── Dashboard
      │    │    │    ├── Suppliers
      │    │    │    ├── SKUs
      │    │    │    ├── Inventory Workspace
      │    │    │    └── Notifications (badge: 3)
      │    │    ├── SidebarGroup: Quick Actions
      │    │    │    ├── New Goods Receipt
      │    │    │    ├── Open Dispatch Queue
      │    │    │    ├── Record Branch Dispatch
      │    │    │    ├── Record Employee Consumption
      │    │    │    └── Create Adjustment
      │    │    └── SidebarGroup: mt-auto
      │    │         └── Settings
      │    ├── SidebarFooter
      │    │    └── Avatar + "Khalifa / Admin" + ChevronRight
      │    └── SidebarRail
      └── SidebarInset
           ├── <header> sticky, backdrop-blur
           │    ├── SidebarTrigger
           │    ├── Separator (vertical)
           │    ├── Breadcrumb (auto-built from usePathname)
           │    └── Controls: language · theme · bell+badge · avatar
           └── <main className="flex-1 overflow-auto">
                └── {children}
```

**Breadcrumb** is dynamically generated: each pathname segment is matched against the nav item registry to resolve the correct bilingual label. The last segment renders as `BreadcrumbPage`, all prior segments as `BreadcrumbLink`.

**Quick Actions** collapse to icon-only with tooltips in `collapsible="icon"` mode. They display icon + label when the sidebar is expanded.

---

## 8. Pages Built

### Login — `(auth)/login/page.tsx`

- Two-column desktop layout: dark branding panel (left) + clean form panel (right)
- Single-column stacked on mobile
- Logo at 80×80 in branding panel, 48×48 in form card header
- Theme-aware logo SVG (switches on `mounted && theme === "dark"`)
- Language toggle (EN ↔ ع) and theme toggle in top-right corner
- Email + Password fields; password show/hide eye toggle
- Submit with `Spinner` loading state
- Credentials: `admin@maharaja.com` / `Maharaja@2026`
- All UI text bilingual

---

### Inventory Operations Dashboard — `dashboard/page.tsx`

The main operational summary screen.

**Layout — 7 rows:**

```
Row 1  Page header (title + date)
Row 2  Critical alert banner (red — expired batches, aged exceptions, finance failures)
Row 3  Operational Summary KPIs — 4 cards (1→2→4 col)
         Stock Value · Pending Dispatches · Pending Receipts · Low Stock
Row 4  Inventory Alert KPIs — 3 cards (1→2→3 col)
         Expiry Alerts · Price Spike Alerts · Delivery Exceptions
Row 5  Primary Work Queue — full-width card
         Tabs: All · Kitchen · Branch · Partial · Exceptions · Adjustments
         Table: Ref · Description · Lines · Age · Priority · Status
Row 6  Two-column grid (stacks on mobile)
         Inventory Risk Panel | Documents & Finance
Row 7  Recent Activity — full-width card
         Each event: icon · title · ref · timestamp · status badge (own row)
```

**KPI card anatomy:**
- Tone ring (`ring-1`), tone-tinted icon container
- Delta arrow badge (red when rising for alert metrics, green when falling)
- Large value in `font-mono tabular-nums`
- Contextual sub-label

**Work Queue table:**

| Column | Notes |
|--------|-------|
| Reference | Monospace, e.g. `KR-2034` |
| Description | Two-line: title + source |
| Lines | Centered, monospace |
| Age | Red + bold when ≥ 24h; `<Clock>` icon |
| Priority | Badge: High (destructive) · Medium (default) · Low (outline) |
| Status | Dot + label badge colour-coded by tone |

**Status → Tone mapping:**

| Status | Tone |
|--------|------|
| Approved | Success (emerald) |
| Partial | Warning (amber) |
| Exception | Danger (red) |
| Pending Approval | Info (sky) |

---

### Inventory Workspace — `dashboard/inventory/page.tsx`

The operational task hub — the action centre before entering individual flows.

**Layout — 8 independent full-width rows:**

#### Row 1 — Goods Receiving (tabbed card)

| Tab | Content |
|-----|---------|
| New Supplier Receipt | Empty state with CTA |
| Receipt Lines | All open GRNs: supplier, line count, age, partial/complete |
| Invoice Upload | GRNs missing invoice with Upload CTA; danger tone |
| WAC Update | SKUs with price variance; old WAC → new WAC shown |
| Finance Push | PurchaseInvoices with pushed/failed/pending; Retry on failed |

#### Row 2 — Kitchen Dispatch Queue (tabbed card)

| Tab | Content |
|-----|---------|
| Approved Requests | Pending dispatch; age goes red when > 24h |
| Partial Fulfillments | Issued/total ratio + missing SKUs listed |
| Pending Physical Dispatch | Approved but not yet handed over; Record Dispatch CTA |
| DeliveryLedger Balance | Open vs settled per kitchen station |

#### Row 3 — Branch Direct Distribution (tabbed card)

| Tab | Content |
|-----|---------|
| GM-Approved Lines | Ready to dispatch; Dispatch CTA per line |
| Dispatch Quantity | Approved vs dispatched with variance column |
| Branch Confirmation | Confirmed / Unconfirmed per branch |

#### Row 4 — Employee Consumption (tabbed card)

| Tab | Content |
|-----|---------|
| Today's Records | All entries with approval status |
| Pending GM Approval | Submitted records awaiting GM |
| Approved Today | GM-approved entries |
| Total Grams Today | 4 stat tiles: Total / Approved / Pending / Rejected in grams |

#### Row 5 — Inventory Adjustments (tabbed card)

| Tab | Content |
|-----|---------|
| Pending Approvals | Spoilage · Count Variance · Expiry Write-off · Other |
| Approved This Week | Approved adjustments with quantities |
| Rejected This Week | Rejected with reason + Resubmit CTA |

> **Theft adjustments** are not rendered for the Inventory Manager role. The section is intentionally absent — only visible to GM and Finance.

#### Row 6 — Alerts & Monitoring (individual cards, 1→2 col)

Each alert type is a standalone card with icon header, count badge, item list, and action button:

1. Low Stock — items below reorder point
2. Expiry Alerts — expired and near-expiry batches with days remaining
3. WAC Price Spikes — SKUs with weighted average cost variance above threshold
4. Delivery Exceptions >48h — unresolved delivery discrepancies
5. Finance Push Failures — failed PurchaseInvoice pushes with Retry CTA

#### Row 7 — Documents (individual cards, 1→2 col)

Each document type is a standalone card:

1. Purchase Invoices — supplier, amount, finance push status
2. Transfer Vouchers — branch, line count, issued/pending status
3. Stock Movements — summary stats (today / week / by type)
4. Delivery Ledgers — open vs settled per kitchen station
5. Financial Push Log — push history stats + Retry button

---

## 9. Component Patterns

### `ItemRow` — universal list item

```tsx
<ItemRow
  icon={PackageCheck}
  label="Al-Noor Trading"
  meta="GRN-7821 · 18 lines"
  tone="warning"
  right={<Badge variant="outline">Partial</Badge>}
  onClick={() => {}}
/>
```

Renders: `[icon container] [label + meta (truncated)] [right slot (shrink-0)]`

### `AlertCard` — alert section card

```tsx
<AlertCard icon={AlertTriangle} title="Low Stock" count={18} tone="warning"
  actionLabel="View all low-stock items">
  {/* item rows */}
</AlertCard>
```

### `DocCard` — document section card

```tsx
<DocCard icon={ReceiptText} title="Purchase Invoices"
  description="Supplier invoices & finance status"
  actionLabel="View all invoices">
  {/* item rows */}
</DocCard>
```

### `KpiCard` — dashboard stat card

```tsx
<KpiCard k={{ label, labelAr, value, delta, sub, subAr, icon, tone }} isRtl={false} />
```

Includes: tone ring, icon, optional delta badge (ArrowUp/Down), value in `font-mono`, sub-label.

### Status badge pattern

All status/tone badges use `Badge variant="outline"` with the `toneBadge` lookup map:

```ts
const toneBadge: Record<Tone, string> = {
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400",
  warning: "border-amber-500/40  bg-amber-500/10  text-amber-700  dark:text-amber-400",
  danger:  "border-red-500/40    bg-red-500/10    text-red-700    dark:text-red-400",
  info:    "border-sky-500/40    bg-sky-500/10    text-sky-700    dark:text-sky-400",
  muted:   "border-border bg-muted text-muted-foreground",
  default: "border-border bg-muted text-foreground",
}
```

---

## 10. Typography — Geist & Geist Mono

Both fonts are loaded via `next/font/google` in the root layout and registered as CSS variables:

```ts
const geist     = Geist({ subsets: ["latin"], variable: "--font-sans" })
const geistMono = Geist_Mono({ subsets: ["latin"], variable: "--font-mono" })
```

Registered in `@theme inline` in `globals.css`:

```css
@theme inline {
  --font-sans: var(--font-sans);
  --font-mono: var(--font-mono);
}
```

**Usage rules:**

| Class | Used for |
|-------|---------|
| `font-sans` | All UI text (default) |
| `font-mono tabular-nums` | All numbers, IDs, amounts, ages, quantities |

Numbers in `font-mono tabular-nums` never shift width as they update and are visually distinct from surrounding labels — important for dense operational tables.

---

## 11. Responsiveness

Both the Dashboard and Inventory Workspace are fully responsive across all breakpoints.

### Breakpoint strategy

| Breakpoint | Width | Behaviour |
|------------|-------|-----------|
| default | < 640px | Single column, stacked, reduced padding (`p-4`) |
| `sm` | ≥ 640px | 2-column grids begin; tabs scroll horizontally |
| `md` | ≥ 768px | Multi-column bottom grids |
| `lg` | ≥ 1024px | Full 3–4 column KPI grids, side-by-side panels |

### Key responsive patterns

**KPI cards — Operational Summary:**
```
default → grid-cols-1
sm      → grid-cols-2
lg      → grid-cols-4
```

**KPI cards — Alert row:**
```
default → grid-cols-1
sm      → grid-cols-2
lg      → grid-cols-3
```

**Alerts & Documents grids:**
```
default → grid-cols-1  (full width, stacked)
sm+     → grid-cols-2  (2 per row; odd last card spans full width)
```

Full-width last card via CSS selector:
```css
[&>*:last-child:nth-child(odd)]:sm:col-span-2
```

**Tab lists:** `w-max min-w-full` on `TabsList` with parent `overflow-x-auto` — tabs scroll horizontally rather than wrapping or clipping on narrow screens.

**Tables:** Wrapped in `overflow-x-auto` — the Work Queue table scrolls sideways on mobile while preserving all columns.

**Card headers:** All use `flex-wrap` so badge + action button drop below the title on narrow screens.

**`ItemRow`:** `label` and `meta` use `truncate`; right slot uses `shrink-0` — never squeezed.

**Padding:** `p-4 sm:p-6` on all page wrappers.

---

## 12. Development Commands

```bash
# Install all dependencies
npm install

# Run all apps simultaneously
npm run dev

# Run individual apps
npm run dev:factory    # http://localhost:3000
npm run dev:pos        # http://localhost:3001
npm run dev:finance    # http://localhost:3002

# Component documentation
npm run storybook

# Build all apps
npm run build

# Type check all packages
npm run typecheck

# Lint all packages
npm run lint
```

---

## 13. API Contracts

The Factory OS frontend connects to the Factory backend at `http://localhost:5000`.  
All mutating requests require an `Idempotency-Key: <uuid>` header.

### Health

```
GET /healthz
→ { "status": "healthy", "timestamp": "...", "version": "Phase 1 - Factory OS" }
```

### Auth

```
POST /api/factory/auth/login
Body: { "username": "admin", "password": "password" }
→ { "token": "jwt", "username", "role", "expiresAtUtc" }
```

Send `Authorization: Bearer <token>` on all subsequent requests.

### Suppliers

```
GET    /api/factory/suppliers?includeInactive=false
GET    /api/factory/suppliers/{id}
POST   /api/factory/suppliers
PUT    /api/factory/suppliers/{id}
DELETE /api/factory/suppliers/{id}    ← soft deactivate, not hard delete
```

### SKUs

```
GET    /api/factory/skus/classifications   → ["Raw","Packaging","Finished","Consumable"]
GET    /api/factory/skus?includeInactive=false&classification=Raw
GET    /api/factory/skus/{id}
POST   /api/factory/skus
PUT    /api/factory/skus/{id}
DELETE /api/factory/skus/{id}
```

SKU names are bilingual: `nameEn` + `nameAr`.

### Attachments

```
POST /api/factory/attachments    ← multipart/form-data, field name: "file"
GET  /api/factory/attachments/{id}
```

### Notifications

```
GET  /api/factory/notifications/unread-count
GET  /api/factory/notifications/recent?limit=50
POST /api/factory/notifications/{id}/read
POST /api/factory/notifications/mark-all-read
```

### Error handling

| Code | Frontend action |
|------|----------------|
| `401` | Redirect to login / show session expired |
| `400` | Show validation message from response body |
| `404` | Show not-found empty state |
| `409` | Show conflict message |
| Missing `Idempotency-Key` | Response: `{ "error": "missing_idempotency_key" }` |

---

## 14. File Map — Factory OS

```
apps/factory/
├── app/
│   ├── layout.tsx                       # Root layout — SSR theme/lang from cookies, fonts
│   ├── globals.css                      # App-specific CSS overrides
│   ├── (auth)/
│   │   └── login/
│   │       └── page.tsx                # Login — bilingual, theme-aware, RTL-aware
│   └── dashboard/
│       ├── layout.tsx                  # Shell — sidebar + topbar + breadcrumb
│       ├── page.tsx                    # Inventory Operations Dashboard
│       └── inventory/
│           └── page.tsx               # Inventory Workspace — operational task hub
└── public/
    ├── Responsive-logo-light-mode.svg  # Dark strokes — for light backgrounds
    └── Responsive-logo-dark-mode.svg  # Grey strokes (`rgb(180,180,180)`) — for dark backgrounds

packages/ui/src/
├── styles/
│   └── globals.css                     # Tailwind v4 @theme, OKLCH tokens, font registration
├── providers/
│   ├── theme-provider.tsx              # Custom ThemeProvider — cookie + localStorage, no script tag
│   └── app-preferences-provider.tsx   # LanguageProvider + useLanguagePreference hook
└── components/                         # 30+ Shadcn components shared across all apps
    ├── sidebar.tsx
    ├── breadcrumb.tsx
    ├── table.tsx
    ├── tabs.tsx
    ├── badge.tsx
    ├── card.tsx
    ├── empty.tsx
    ├── alert.tsx
    └── …
```
