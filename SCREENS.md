# Building Screens in the Maharaja Monorepo

A field guide for adding a new dashboard screen end-to-end without missing
anything. Every section maps to a concrete decision you have to make. Read it
once; come back to the checklist at the bottom every time you ship a page.

---

## Table of contents

1. [Where screens live](#1-where-screens-live)
2. [The file you create](#2-the-file-you-create)
3. [Page anatomy — the standard layout](#3-page-anatomy)
4. [Bilingual content (EN / AR)](#4-bilingual-content)
5. [RTL safety rules](#5-rtl-safety-rules)
6. [Responsive layout grids](#6-responsive-layout-grids)
7. [Design-system components catalogue](#7-design-system-components-catalogue)
8. [Tone & semantic colour](#8-tone--semantic-colour)
9. [Loading, empty, and error states](#9-loading-empty-and-error-states)
10. [Toast / notification feedback](#10-toast--notification-feedback)
11. [Filtering, search & date ranges](#11-filtering-search--date-ranges)
12. [Tables with sticky actions](#12-tables-with-sticky-actions)
13. [Detail panels and cross-page state](#13-detail-panels-and-cross-page-state)
14. [Forms](#14-forms)
15. [Talking to the API](#15-talking-to-the-api)
16. [Wiring the page into the shell](#16-wiring-the-page-into-the-shell)
17. [Validation gate — before you ship](#17-validation-gate)
18. [Common pitfalls](#18-common-pitfalls)
19. [Full annotated template](#19-full-annotated-template)
20. [Quick checklist](#20-quick-checklist)

---

## 1. Where screens live

The repo is a Turbo monorepo. The Inventory Manager workflow lives in
`apps/factory`. POS and Finance get their own apps when those workflows land.

```
apps/
  factory/             ← Next 16 App Router, port 3000
    app/
      layout.tsx       ← root layout: cookies → SSR providers, fonts, Toaster
      dashboard/
        layout.tsx     ← sidebar shell, top bar, breadcrumb resolver
        page.tsx       ← Inventory Operations dashboard
        inventory/
          page.tsx     ← Inventory Workspace landing
          alerts-monitoring/
            page.tsx               ← list page
            alert-detail/page.tsx  ← detail page
          documents-finance-status/page.tsx
          new-goods-receipt/page.tsx
          …
        notifications/page.tsx
        skus/page.tsx
        suppliers/page.tsx
    lib/api.ts         ← Factory API singleton (shim → @maharaja/api/factory)
  pos/                 ← Point of sale (skeleton)
  finance/             ← Finance app (skeleton)
  storybook/           ← Component playground

packages/
  api/                 ← Typed API clients, errors, DTOs, idempotency
    src/
      clients/         ← ApiClient class
      errors/          ← ApiError, UnauthorizedError, ValidationError, …
      factory/         ← suppliersApi, skusApi, createFactoryApi
      dto/             ← Bilingual, TimestampedEntity, …
  ui/                  ← Design system (@maharaja/ui)
    src/
      components/      ← All shared UI primitives + cards + loaders
      providers/       ← ThemeProvider, AppPreferencesProvider
      lib/             ← cn(), tone.ts (Tone/KpiTone/toneIcon/toneBadge/toneStyles)
      styles/          ← globals.css (exported as @maharaja/ui/globals.css)
  config/              ← Shared ESLint, Prettier, TypeScript, Tailwind
  auth/, types/, utils/, design-system/, resources/
```

**Rule of thumb**: a new Inventory Manager screen is a single `page.tsx` under
`apps/factory/app/dashboard/inventory/<feature-slug>/`. A new top-level page
goes under `apps/factory/app/dashboard/<feature-slug>/`.

---

## 2. The file you create

Every dashboard page is:

- A **client component** (`"use client"` at the top) because every screen uses
  `useLanguagePreference`, `useState`, and click handlers.
- A default-exported React function whose name matches the route concept.
- Wrapped in a single root `<div dir={isRtl ? "rtl" : "ltr"}>` so RTL flips
  apply consistently.

Minimum skeleton:

```tsx
"use client"

import * as React from "react"
import { useLanguagePreference } from "@maharaja/ui"

export default function MyFeaturePage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* page content */}
    </div>
  )
}
```

The dashboard layout already provides the sidebar, top bar, theme, font, and
toaster. Don't duplicate any of that on the page itself.

---

## 3. Page anatomy

Every operational screen in this app follows the same backbone. Copy this
order whenever it applies — users have learned to scan from the top.

```
1. Header              ← title + status badge + back button + page actions
2. Status banner       ← Critical/Snoozed/Resolved alerts (conditional)
3. Summary cards       ← 4 small KPI tiles  (use grid sm:grid-cols-2 lg:grid-cols-4)
4. Filters card        ← search + date + selects + switches
5. Tabs (optional)     ← Tabs primitive when you have parallel views
6. Main content grid   ← xl:grid-cols-[minmax(0,1fr)_380px]
     ├ List/table       (left, scrollable)
     └ Detail panel     (right, xl:sticky xl:top-20 — only ONE per column)
```

Exact widths and offsets matter:
- Container padding: `p-3 sm:p-4 lg:p-6`
- Outer vertical rhythm: `space-y-4 sm:space-y-5`
- Detail-panel rail: `xl:grid-cols-[minmax(0,1fr)_380px]` (or `_360px` on
  shorter detail panels)
- Sticky panel offset: `xl:sticky xl:top-20` — there must be **only one**
  sticky element per right rail or they collide.

---

## 4. Bilingual content

Every string the user sees must exist in both English and Arabic.

### Inline labels — use the `t` helper

```tsx
const t = (en: string, ar: string) => (isRtl ? ar : en)

<Button>{t("Acknowledge", "اعتماد")}</Button>
```

### Data rows — pair `xEn` / `xAr` fields

```tsx
type Row = {
  id: string
  title: string
  titleAr: string
  message: string
  messageAr: string
  // …
}

<p>{isRtl ? row.titleAr : row.title}</p>
```

### Date formatting

Use `Intl.DateTimeFormat` with the right locale:

```tsx
new Intl.DateTimeFormat(isRtl ? "ar-EG" : "en-GB", {
  day: "2-digit", month: "short", year: "numeric",
}).format(date)
```

Numbers/IDs/currencies should stay LTR even in RTL. `font-mono tabular-nums`
keeps them aligned and unambiguous.

```tsx
new Intl.NumberFormat("en-US", { style: "currency", currency: "SAR" })
  .format(value)
```

---

## 5. RTL safety rules

These rules keep the page legible in Arabic without exceptions.

### Always set `dir` on the root container

```tsx
<div dir={isRtl ? "rtl" : "ltr"}>…</div>
```

The HTML root already gets `dir` from the layout cookie, but each page
re-asserting it makes nested `dir` swaps safe.

### Use logical CSS, not physical

| Don't use | Use instead |
|-----------|-------------|
| `ml-2`, `mr-2` | `ms-2`, `me-2` |
| `pl-2`, `pr-2` | `ps-2`, `pe-2` |
| `left-0`, `right-0` | `start-0`, `end-0` |
| `text-left`, `text-right` | `text-start`, `text-end` |
| `border-l-*`, `border-r-*` | `border-s-*`, `border-e-*` |
| `rounded-l-*`, `rounded-r-*` | `rounded-s-*`, `rounded-e-*` |
| `space-x-*` | `gap-*` on the flex container |

### Flip direction-implying icons

Back arrows, chevrons that point "forward", and breadcrumb separators must
flip in RTL:

```tsx
<ArrowLeft className="size-3.5 rtl:rotate-180" />
<ChevronRight className="size-3.5 rtl:hidden" />
<ChevronLeft  className="size-3.5 ltr:hidden" />
```

Sticky table-action shadows ship two variants:

```tsx
className="sticky end-0 z-20 bg-card shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
```

Symbolic icons (`ArrowUpRight` meaning "open external") don't flip — match
the project convention.

### Calendar mode collapses on RTL

```tsx
<Calendar mode="range" numberOfMonths={isRtl ? 1 : 2} ... />
```

---

## 6. Responsive layout grids

The breakpoint discipline across the app:

- **Below `sm`**: every grid collapses to one column. Headers wrap. Tabs use
  `flex-wrap`.
- **`sm` (640px)**: 2-up cards.
- **`md` (768px)**: 2-up filters.
- **`lg` (1024px)**: 4-up summary cards.
- **`xl` (1280px)**: detail-panel rail appears (`xl:grid-cols-[...]`).

Common patterns:

```tsx
{/* Summary tiles */}
<div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">…</div>

{/* Filter rows */}
<div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">…</div>

{/* List + detail */}
<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">…</div>

{/* Header — title left, actions right, wrap on small */}
<div className="flex flex-wrap items-start justify-between gap-3">…</div>

{/* Tab strips that wrap on phones */}
<TabsList className="flex h-auto w-full flex-wrap gap-1 bg-muted/40 p-1">…</TabsList>
```

Wide tables go inside `<div className="overflow-x-auto">…<Table>…</Table>`
with `min-w-*` on header cells so columns don't compress.

---

## 7. Design-system components catalogue

Import everything from `@maharaja/ui` — never reach into `apps/factory`-local
duplicates.

### Layout primitives
`Card`, `CardHeader`, `CardTitle`, `CardDescription`, `CardContent`,
`Separator`, `Tabs`, `TabsList`, `TabsTrigger`, `TabsContent`,
`ResponsiveTabsList`

### Forms
`Input`, `Label`, `Select` + `SelectTrigger` + `SelectContent` + `SelectItem`,
`Switch`, `Checkbox`, `RadioGroup`, `Textarea`, `Calendar`, `Popover`

### Feedback
`Alert`, `AlertTitle`, `AlertDescription`, `Badge`, `Button`, `Dialog`,
`Sheet`, `Tooltip`, `Skeleton`, `Spinner`

### Operational cards (built for this app)
`KpiCard` — KPI tile with delta chip
`AlertCard` — categorised signal tile with bottom action
`DocCard` — module-shortcut card
`ItemRow` — clickable list row inside cards
`EmptyState`, `ErrorState` — full-card empty / error displays
`PageLoading`, `TableSkeleton`, `CardSkeleton`, `InlineLoading`,
`ButtonLoading` — loading states

### Notifications & toasts
`NotificationBell`, `NotificationDropdown`, `UnreadBadge`
`notify.success / error / warning / info / urgent / loading / dismiss`
`AppToaster` is mounted once in the root layout; you only call `notify.*`.

### i18n + direction
`useLanguagePreference()`, `useTheme()`, `DirectionToggle`

### Tone helpers
`type Tone`, `type KpiTone`, `toneIcon`, `toneBadge`, `toneStyles`

### Tables
`Table`, `TableHeader`, `TableBody`, `TableRow`, `TableHead`, `TableCell`

A typical import block looks like this:

```tsx
import {
  Alert, AlertTitle, AlertDescription,
  Badge, Button,
  Card, CardContent, CardDescription, CardHeader, CardTitle,
  EmptyState,
  Input, Label,
  Select, SelectContent, SelectItem, SelectTrigger, SelectValue,
  Separator, Switch,
  Table, TableBody, TableCell, TableHead, TableHeader, TableRow,
  Tabs, TabsContent, TabsList, TabsTrigger,
  notify,
  toneBadge, toneIcon, type Tone,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"
```

---

## 8. Tone & semantic colour

Semantic intent has a single source of truth at
`packages/ui/src/lib/tone.ts`. **Never** hard-code red/yellow/green tailwind
classes for a status — use the tone maps so dark mode, ring, badge, and chip
all stay in sync.

```ts
type Tone   = "default" | "warning" | "danger" | "success" | "info" | "muted"
type KpiTone = "default" | "warning" | "danger" | "success"
```

| Map | Surface |
|-----|---------|
| `toneIcon[tone]`   | Icon chip background + foreground (e.g. `<div className={toneIcon["warning"]}>`) |
| `toneBadge[tone]`  | Outlined pill (border + bg + text) |
| `toneStyles[tone]` | Full surface variants — `bg / text / ring / header` |

Pick by the **meaning**, not the colour:

```tsx
{row.status === "Failed" && (
  <Badge variant="outline" className={cn("h-5 text-[10px]", toneBadge.danger)}>
    {t("Failed", "فشل")}
  </Badge>
)}
```

---

## 9. Loading, empty, and error states

Every async surface gets all three.

```tsx
import { PageLoading, TableSkeleton, EmptyState, ErrorState } from "@maharaja/ui"

if (status === "loading") return <PageLoading label={t("Loading dashboard…", "جاري التحميل…")} fullscreen={false} />
if (status === "error")   return <ErrorState error={err} onRetry={reload} />
if (rows.length === 0)    return <EmptyState title={t("Nothing yet", "لا يوجد")} icon={Inbox} />
```

For in-place loading inside a card, use `<TableSkeleton rows={5} columns={6} />`
or `<CardSkeleton lines={3} />`.

For an inline spinner inside a form field: `<InlineLoading label="…"/>`.

For a button in flight:

```tsx
import { ButtonLoading } from "@maharaja/ui"

<ButtonLoading loading={submitting} loadingText={t("Saving…", "حفظ…")}>
  {t("Save", "حفظ")}
</ButtonLoading>
```

---

## 10. Toast / notification feedback

The `AppToaster` is mounted globally in `apps/factory/app/layout.tsx`. You
just call the typed `notify` helpers — they're RTL-aware (toasts appear
bottom-left in `ar`, bottom-right in `en`).

```tsx
import { notify } from "@maharaja/ui"

notify.success(t("Receipt saved", "تم حفظ الاستلام"))
notify.warning(t("Low stock alert", "تنبيه مخزون منخفض"))
notify.error(t("Finance push failed", "فشل الدفع المالي"))     // stays until dismissed
notify.urgent(t("Critical: …", "حرج: …"), {
  description: …,
  action: { label: t("Retry", "إعادة"), onClick: () => retry() },
})
notify.info(t("Snoozed", "تم التأجيل"))

// Loading toast → resolve later
const id = notify.loading("Uploading…")
await upload(); notify.dismiss(id); notify.success("Uploaded")
```

**Don't** roll your own toast — the variants and durations are calibrated:
errors and urgent stay until dismissed; success/info auto-dismiss.

---

## 11. Filtering, search & date ranges

Standard filter card pattern:

```tsx
<Card>
  <CardHeader className="pb-3">
    <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
      <Filter className="size-4 text-muted-foreground" />
      {t("Filters", "الفلاتر")}
    </CardTitle>
    <CardDescription className="text-xs">…</CardDescription>
  </CardHeader>
  <CardContent className="space-y-3">
    <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
      {/* Search */}
      <div className="space-y-1.5">
        <Label className="text-xs">{t("Search", "بحث")}</Label>
        <div className="relative">
          <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={search} onChange={(e) => setSearch(e.target.value)} className="ps-8" />
        </div>
      </div>
      {/* Selects … */}
    </div>
  </CardContent>
</Card>
```

Date range uses the `Calendar` + `Popover` combo:

```tsx
import type { DateRange } from "react-day-picker"
const [dateRange, setDateRange] = React.useState<DateRange | undefined>()

<Popover>
  <PopoverTrigger asChild>
    <Button variant="outline" className="w-full justify-start font-normal">
      <Clock className="size-3.5" />
      <span className="truncate">{dateLabel()}</span>
    </Button>
  </PopoverTrigger>
  <PopoverContent align="start" className="w-auto p-0">
    <Calendar mode="range" selected={dateRange} onSelect={setDateRange}
              numberOfMonths={isRtl ? 1 : 2} />
  </PopoverContent>
</Popover>
```

Always derive filtered rows in a `useMemo` keyed on every filter so the table
doesn't recompute on unrelated state changes.

---

## 12. Tables with sticky actions

Every data table follows this shape:

```tsx
<Card>
  <CardHeader className="pb-3">
    <CardTitle>{t("Rows", "الصفوف")}</CardTitle>
    <CardDescription className="text-xs">
      {t(`Showing ${filtered.length} of ${rows.length}`, `عرض ${filtered.length} من ${rows.length}`)}
    </CardDescription>
  </CardHeader>
  <CardContent className="p-0">
    <div className="overflow-x-auto">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="min-w-28 ps-4">{t("ID", "الرقم")}</TableHead>
            <TableHead className="min-w-40">{t("Name", "الاسم")}</TableHead>
            {/* … */}
            <TableHead className="sticky end-0 z-20 min-w-60 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
              {t("Actions", "الإجراءات")}
            </TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {filtered.length === 0 && (
            <TableRow>
              <TableCell colSpan={N} className="py-10 text-center text-xs text-muted-foreground">
                {t("No rows match the filters", "لا توجد نتائج مطابقة")}
              </TableCell>
            </TableRow>
          )}
          {filtered.map((row) => (
            <TableRow key={row.id} onClick={() => select(row.id)} className={cn("cursor-pointer", row.unread && "bg-blue-500/[0.04]")}>
              <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.id}</TableCell>
              {/* … */}
              <TableCell
                className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                onClick={(event) => event.stopPropagation()}
              >
                <div className="flex min-w-max items-center gap-1.5">
                  <Button size="xs" variant="outline" onClick={() => acknowledge(row.id)}>…</Button>
                </div>
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </div>
  </CardContent>
</Card>
```

Rules:
- `min-w-*` on every `TableHead` keeps columns from collapsing.
- Sticky actions ALWAYS use `sticky end-0` + dual shadows (LTR + RTL variants).
- `event.stopPropagation()` on the action cell so row-click doesn't fire when
  you click an action button.
- Empty state goes inside a single `<TableRow>` with `colSpan`.

---

## 13. Detail panels and cross-page state

When the detail view is large enough to deserve its own URL, build a
**second** page and stash the selected record in `sessionStorage`:

```tsx
// list page
function openAlertDetail(row: AlertRow) {
  if (typeof window !== "undefined") {
    sessionStorage.setItem("maharaja_selected_alert", JSON.stringify(row))
  }
  window.location.href = "/dashboard/inventory/alerts-monitoring/alert-detail"
}
```

```tsx
// detail page
const [alertItem, setAlertItem] = React.useState<AlertRow>(fallbackAlert)

React.useEffect(() => {
  if (typeof window === "undefined") return
  const stored = sessionStorage.getItem("maharaja_selected_alert")
  if (!stored) return
  try { setAlertItem(JSON.parse(stored) as AlertRow) } catch { /* fallback */ }
}, [])
```

When the detail can live next to the list (most cases), put it in the right
rail and keep it sticky:

```tsx
<div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
  <Card>{/* list/table */}</Card>
  <div className="space-y-4">
    <Card className="xl:sticky xl:top-20">{/* detail */}</Card>
    {/* additional non-sticky cards if any */}
  </div>
</div>
```

**Only the topmost card in the right column can be sticky.** Multiple sticky
elements at different offsets collide while scrolling.

---

## 14. Forms

Forms use plain controlled state — no form library yet.

```tsx
const [supplier, setSupplier] = React.useState("")
const [submitting, setSubmitting] = React.useState(false)

async function submit() {
  setSubmitting(true)
  try {
    await suppliersApi.create({ code: supplier, … })
    notify.success(t("Saved", "تم الحفظ"))
    router.push("/dashboard/suppliers")
  } catch (err) {
    if (isValidation(err)) {
      // err.fieldErrors is Record<string, string[]>
      notify.warning(t("Validation failed", "فشل التحقق"))
    } else {
      notify.error((err as Error).message)
    }
  } finally {
    setSubmitting(false)
  }
}
```

For file uploads, pass a `FormData` to the API client — it sets the
multipart boundary automatically:

```tsx
const form = new FormData()
form.append("file", file)
form.append("invoiceNumber", "INV-1")
await apiClient.post("/api/factory/attachments", form)
```

---

## 15. Talking to the API

The Factory API client is a singleton at `apps/factory/lib/api.ts`. It
re-exports from `@maharaja/api/factory`. For a brand-new domain (e.g. POS,
Finance), add a new module under `packages/api/src/<domain>/` mirroring the
factory layout (`dto.ts`, `services.ts`, `index.ts` with `create<Domain>Api`).

### Reading

```ts
import { suppliersApi, type Supplier } from "@/lib/api"

const [rows, setRows] = React.useState<Supplier[]>([])

React.useEffect(() => {
  suppliersApi.list({ includeInactive: false })
    .then(setRows)
    .catch((err) => notify.error((err as Error).message))
}, [])
```

### Mutating with idempotency

Every non-GET request stamps an `Idempotency-Key` automatically. If you need
to retry a specific call deterministically, pin the key:

```ts
await suppliersApi.create(body, { idempotencyKey: `create-supplier-${draftId}` })
```

### Typed error handling

```ts
import { isUnauthorized, isConflict, isValidation } from "@maharaja/api/errors"

try {
  await suppliersApi.update(id, body)
} catch (err) {
  if (isUnauthorized(err)) return // ApiClient already redirects to /login
  if (isConflict(err))     return notify.warning("Already exists")
  if (isValidation(err))   return notify.warning(err.message)
  notify.error((err as Error).message)
}
```

### Backend error shape

The client understands both `{ message: "..." }` and `{ error: "..." }`
shapes — backends can use either.

### Configuring the base URL

The factory shim reads `process.env.NEXT_PUBLIC_FACTORY_API_URL` and falls
back to `http://localhost:5000` for local dev. Add other env vars (POS,
Finance) the same way once those modules exist.

---

## 16. Wiring the page into the shell

After `page.tsx` exists, three more touchpoints make it a first-class screen.

### 16.1 Breadcrumb labels

`apps/factory/app/dashboard/layout.tsx` has a `routeItems` array used to
resolve breadcrumb labels in EN + AR. Add your entry **and** any sub-route:

```tsx
const routeItems = [
  // …
  { label: "My Feature", labelAr: "ميزتي", href: "/dashboard/inventory/my-feature" },
  { label: "My Feature Detail", labelAr: "تفاصيل الميزة", href: "/dashboard/inventory/my-feature/detail" },
]
```

### 16.2 Sidebar navigation

If your screen deserves a sidebar entry (most workflows do), add to
`navItems` in the same file:

```tsx
const navItems = [
  // …
  { icon: BadgeAlert, label: "My Feature", labelAr: "ميزتي",
    href: "/dashboard/inventory/my-feature", badge: 7 },
]
```

Less-used screens can stay reachable only via in-page buttons; only the
heavy-traffic ones get sidebar slots.

### 16.3 Quick action (optional)

If the screen is a *creator* (new receipt, new dispatch), wire it into
`quickActions` for the Quick Actions group.

### 16.4 Inventory Workspace AlertCards

If your screen is a follow-up for one of the alert categories on the
Inventory Workspace, add `actionHref="/dashboard/inventory/my-feature"` to
the relevant `AlertCard` in `apps/factory/app/dashboard/inventory/page.tsx`.

---

## 17. Validation gate

Before opening a PR, run all four:

```bash
npm run typecheck     # 11/11 expected
npm run lint          # 10/10, 0 errors (warnings OK)
npm run test          # vitest in @maharaja/api
npm run build         # full production build of every app
```

`turbo` caches everything — repeated runs are nearly instant when nothing
changed.

For the Storybook build (when you add stories):

```bash
npm run storybook:build
```

---

## 18. Common pitfalls

- **Two sticky cards in one column** — only the first stays put; the second
  shoves into it on scroll. Make all but the topmost non-sticky.
- **Hardcoded `bg-red-500/10`** — use `toneIcon.danger` / `toneBadge.danger`
  instead so dark mode stays consistent.
- **`text-left` / `text-right`** — these don't flip. Use `text-start` /
  `text-end`.
- **`ml-*` / `mr-*`** — use `ms-*` / `me-*`. Same for `pl/pr`, `border-l/r`,
  `rounded-l/r`.
- **Forgetting `dir` on the page root** — the layout sets `<html dir>`, but a
  page that doesn't set its own `dir` won't re-evaluate when language toggles
  inside the SPA.
- **`<ArrowLeft />` without `rtl:rotate-180`** — back buttons must mirror.
- **Mounting your own `<Toaster />`** — `AppToaster` is already mounted in
  the root layout. Mount a second one and toasts duplicate.
- **Setting `Content-Type` on `FormData`** — never. `ApiClient` strips it on
  purpose so the runtime sets the boundary.
- **`useEffect` reading localStorage to override the SSR seed** — the
  providers do this correctly. Don't add your own localStorage-reads inside
  pages; trust the providers.
- **Passing event handlers from a Server Component** — every screen here is
  already `"use client"`, but if you split a sub-component out, mark it
  `"use client"` if it has an `onClick` or any hook.
- **Importing from `apps/factory/components/`** — that directory was cleaned
  out. Reach for the shared primitive in `@maharaja/ui` instead.
- **Internal `@maharaja/ui/...` imports inside `packages/ui/src`** — use the
  `#components/*`, `#lib/*`, `#providers/*` subpath imports defined in the
  package's own `imports` map.

---

## 19. Full annotated template

Save time on every new screen by starting from this scaffold. It includes
every piece you'll likely need.

```tsx
"use client"

import * as React from "react"
import {
  ArrowLeft,
  BadgeAlert,
  CheckCircle2,
  Clock,
  ExternalLink,
  Filter,
  Search,
  ShieldAlert,
} from "lucide-react"
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  EmptyState,
  Input,
  Label,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Separator,
  Switch,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
  notify,
  toneBadge,
  type Tone,
  useLanguagePreference,
} from "@maharaja/ui"
import { cn } from "@maharaja/ui/lib/utils"

// ─── Types & seed data ───────────────────────────────────────────────────────
type Row = {
  id: string
  title: string
  titleAr: string
  status: "active" | "resolved"
  priority: "Critical" | "High" | "Normal" | "Low"
  tone: Tone
  createdAt: string
  href: string
}

const seedRows: Row[] = [
  // …
]

// ─── Page ────────────────────────────────────────────────────────────────────
export default function MyFeaturePage() {
  const { language } = useLanguagePreference()
  const isRtl = language === "ar"
  const t = (en: string, ar: string) => (isRtl ? ar : en)

  const [rows, setRows] = React.useState<Row[]>(seedRows)
  const [search, setSearch] = React.useState("")
  const [statusFilter, setStatusFilter] = React.useState<"all" | Row["status"]>("all")
  const [unreadOnly, setUnreadOnly] = React.useState(false)
  const [selectedId, setSelectedId] = React.useState<string>(seedRows[0]?.id ?? "")

  const filtered = React.useMemo(() => {
    return rows.filter((row) => {
      if (statusFilter !== "all" && row.status !== statusFilter) return false
      if (unreadOnly && row.status === "resolved") return false
      if (search.trim()) {
        const q = search.trim().toLowerCase()
        if (!`${row.id} ${row.title} ${row.titleAr}`.toLowerCase().includes(q)) return false
      }
      return true
    })
  }, [rows, statusFilter, unreadOnly, search])

  const selected = filtered.find((r) => r.id === selectedId) ?? filtered[0] ?? rows[0]
  const criticalCount = rows.filter((r) => r.priority === "Critical" && r.status !== "resolved").length

  function acknowledge(id: string) {
    setRows((prev) => prev.map((r) => (r.id === id ? { ...r, status: "resolved" } : r)))
    notify.success(t("Acknowledged", "تم الاعتماد"))
  }

  return (
    <div className="p-3 sm:p-4 lg:p-6 space-y-4 sm:space-y-5" dir={isRtl ? "rtl" : "ltr"}>
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-start gap-2.5">
          <div className="flex size-9 shrink-0 items-center justify-center rounded-lg bg-blue-500/10 ring-1 ring-blue-500/20 text-blue-700 dark:text-blue-400">
            <BadgeAlert className="size-5" />
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-semibold tracking-tight sm:text-xl">
                {t("My Feature", "ميزتي")}
              </h1>
              <Badge variant="outline" className="border-blue-500/30 bg-blue-500/10 text-blue-700 dark:text-blue-400">
                {t("Inventory Manager", "مدير المخزون")}
              </Badge>
            </div>
            <p className="mt-0.5 text-xs text-muted-foreground">
              {t("Brief description of the screen.", "وصف موجز للشاشة.")}
            </p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button variant="outline" size="sm" asChild>
            <a href="/dashboard/inventory">
              <ArrowLeft className="size-3.5 rtl:rotate-180" />
              {t("Back to Inventory", "العودة إلى المخزون")}
            </a>
          </Button>
          <Button size="sm" onClick={() => notify.info(t("Action ran", "تم التنفيذ"))}>
            <CheckCircle2 className="size-3.5" />
            {t("Primary action", "الإجراء الأساسي")}
          </Button>
        </div>
      </div>

      {/* Critical banner */}
      {criticalCount > 0 && (
        <Alert className="border-red-500/30 bg-red-500/[0.06] text-red-800 dark:text-red-300">
          <ShieldAlert className="size-4" />
          <AlertTitle>{t("Needs attention", "يتطلب اهتماما")}</AlertTitle>
          <AlertDescription>
            {t(`${criticalCount} critical open`, `${criticalCount} حرج مفتوح`)}
          </AlertDescription>
        </Alert>
      )}

      {/* Summary cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Card><CardContent className="p-3">
          <p className="text-xs text-muted-foreground">{t("Total", "الإجمالي")}</p>
          <p className="mt-2 font-mono text-xl font-semibold tabular-nums">{rows.length}</p>
        </CardContent></Card>
        {/* …three more */}
      </div>

      {/* Filters */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
            <Filter className="size-4 text-muted-foreground" />
            {t("Filters", "الفلاتر")}
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-3">
          <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-4">
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Search", "بحث")}</Label>
              <div className="relative">
                <Search className="absolute start-2.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input value={search} onChange={(e) => setSearch(e.target.value)} className="ps-8" />
              </div>
            </div>
            <div className="space-y-1.5">
              <Label className="text-xs">{t("Status", "الحالة")}</Label>
              <Select value={statusFilter} onValueChange={(v) => setStatusFilter(v as typeof statusFilter)}>
                <SelectTrigger className="w-full"><SelectValue /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">{t("All", "الكل")}</SelectItem>
                  <SelectItem value="active">{t("Active", "نشط")}</SelectItem>
                  <SelectItem value="resolved">{t("Resolved", "تم الحل")}</SelectItem>
                </SelectContent>
              </Select>
            </div>
          </div>
          <Separator />
          <label className="flex cursor-pointer items-center gap-2 text-sm text-muted-foreground">
            <Switch checked={unreadOnly} onCheckedChange={setUnreadOnly} />
            {t("Active only", "النشط فقط")}
          </label>
        </CardContent>
      </Card>

      {/* List + detail */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-[minmax(0,1fr)_380px]">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
              <BadgeAlert className="size-4 text-muted-foreground" />
              {t("Rows", "السجلات")}
            </CardTitle>
            <CardDescription className="text-xs">
              {t(`Showing ${filtered.length} of ${rows.length}`, `عرض ${filtered.length} من ${rows.length}`)}
            </CardDescription>
          </CardHeader>
          <CardContent className="p-0">
            {filtered.length === 0 ? (
              <div className="p-6"><EmptyState title={t("Nothing to show", "لا يوجد")} icon={BadgeAlert} /></div>
            ) : (
              <div className="overflow-x-auto">
                <Table>
                  <TableHeader>
                    <TableRow className="hover:bg-transparent">
                      <TableHead className="min-w-28 ps-4">{t("ID", "الرقم")}</TableHead>
                      <TableHead className="min-w-44">{t("Title", "العنوان")}</TableHead>
                      <TableHead className="min-w-28">{t("Status", "الحالة")}</TableHead>
                      <TableHead className="min-w-32">{t("Created", "تاريخ الإنشاء")}</TableHead>
                      <TableHead className="sticky end-0 z-20 min-w-44 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]">
                        {t("Actions", "الإجراءات")}
                      </TableHead>
                    </TableRow>
                  </TableHeader>
                  <TableBody>
                    {filtered.map((row) => (
                      <TableRow
                        key={row.id}
                        onClick={() => setSelectedId(row.id)}
                        className={cn("cursor-pointer", selected?.id === row.id && "ring-1 ring-inset ring-blue-500/40")}
                      >
                        <TableCell className="ps-4 font-mono text-xs font-semibold tabular-nums">{row.id}</TableCell>
                        <TableCell className="text-xs">{isRtl ? row.titleAr : row.title}</TableCell>
                        <TableCell>
                          <Badge variant="outline" className={cn("h-5 text-[10px]", toneBadge[row.tone])}>
                            {row.status}
                          </Badge>
                        </TableCell>
                        <TableCell className="font-mono text-[11px] text-muted-foreground">{row.createdAt}</TableCell>
                        <TableCell
                          className="sticky end-0 z-10 bg-card pe-4 shadow-[-8px_0_12px_-12px_rgb(0_0_0_/_0.35)] rtl:shadow-[8px_0_12px_-12px_rgb(0_0_0_/_0.35)]"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center gap-1.5">
                            <Button size="xs" onClick={() => acknowledge(row.id)} disabled={row.status === "resolved"}>
                              <CheckCircle2 className="size-3" />
                              {t("Acknowledge", "اعتماد")}
                            </Button>
                            <Button size="icon-xs" variant="outline" aria-label={t("Open", "فتح")} asChild>
                              <a href={row.href}><ExternalLink className="size-3" /></a>
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    ))}
                  </TableBody>
                </Table>
              </div>
            )}
          </CardContent>
        </Card>

        {/* Detail panel */}
        <div className="space-y-4">
          {selected ? (
            <Card className="xl:sticky xl:top-20">
              <CardHeader className="pb-3">
                <CardTitle className="flex items-center gap-2 text-sm sm:text-base">
                  <Clock className="size-4 text-muted-foreground" />
                  {isRtl ? selected.titleAr : selected.title}
                </CardTitle>
                <CardDescription className="text-xs">
                  <span className="font-mono font-semibold">{selected.id}</span> · {selected.createdAt}
                </CardDescription>
              </CardHeader>
              <CardContent className="space-y-3">
                {/* metric tiles, actions, etc. */}
              </CardContent>
            </Card>
          ) : (
            <Card><CardContent className="p-6 text-center text-xs text-muted-foreground">
              {t("Select a row", "اختر سجلا")}
            </CardContent></Card>
          )}
        </div>
      </div>
    </div>
  )
}
```

---

## 20. Quick checklist

Run through this every time you ship a screen:

- [ ] File lives under the right route folder (`apps/factory/app/dashboard/...`).
- [ ] Top of file: `"use client"`.
- [ ] Root container has `dir={isRtl ? "rtl" : "ltr"}` and standard padding.
- [ ] Every visible string goes through `t(en, ar)`; data rows have
      `xEn` / `xAr` siblings.
- [ ] No `ml-*` / `mr-*` / `pl-*` / `pr-*` / `text-left` / `text-right` /
      `left-*` / `right-*` / `border-l-*` / `border-r-*` / `rounded-l-*` /
      `rounded-r-*` / `space-x-*`. All logical.
- [ ] Back arrows and forward chevrons carry `rtl:rotate-180` (or
      `rtl:hidden` / `ltr:hidden` pair).
- [ ] Sticky table action columns use `sticky end-0` with both LTR and RTL
      shadow variants.
- [ ] At most one `xl:sticky xl:top-20` card per right rail.
- [ ] Summary cards use `sm:grid-cols-2 lg:grid-cols-4`.
- [ ] Filter rows use `md:grid-cols-2 xl:grid-cols-4`.
- [ ] Tables wrapped in `overflow-x-auto` with `min-w-*` on each header.
- [ ] Tones come from `@maharaja/ui` — no hard-coded red/yellow/green.
- [ ] Loading uses `PageLoading` / `TableSkeleton` / `CardSkeleton` /
      `InlineLoading` / `ButtonLoading`. Empty uses `EmptyState`. Errors
      use `ErrorState`.
- [ ] User feedback goes through `notify.*` — no custom toasts.
- [ ] Async work goes through `@maharaja/api/factory` (or the new domain
      module). Idempotency keys for retries. Backend error shape supported
      (`{ message }` or `{ error }`).
- [ ] FormData uploads pass the `FormData` directly to `apiClient.post(…)` —
      no manual `Content-Type`.
- [ ] Breadcrumb label added to `routeItems` in `dashboard/layout.tsx`.
- [ ] Sidebar entry added to `navItems` if user-facing top-level.
- [ ] `npm run typecheck` green.
- [ ] `npm run lint` green (warnings allowed; errors not).
- [ ] `npm run test` green.
- [ ] `npm run build` green.
- [ ] Manually scrolled the page in both LTR and RTL, light and dark, at
      mobile (`< sm`), tablet (`md`), and desktop (`xl`).

If every box is checked, the screen is ready to ship.
