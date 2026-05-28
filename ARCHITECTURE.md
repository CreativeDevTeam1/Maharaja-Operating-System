# Maharaja Operating System — Architecture

## Overview

This is a **npm workspaces + Turborepo monorepo** containing three production Next.js apps and a shared packages layer. All atomic and molecule UI components live outside the apps and are imported into each one. App-specific composite components (Navbar, Sidebar, feature layouts) live inside their respective app and are assembled from shared pieces — they never move to the shared layer unless they are needed by more than one app.

---

## Directory Tree

```
Maharaja-Operating-System/
│
├── apps/
│   ├── factory/                     # Inventory & operations management app (port 3000)
│   │   ├── app/                     # Next.js App Router pages
│   │   │   ├── (auth)/login/
│   │   │   └── dashboard/
│   │   │       ├── layout.tsx       # App shell: Sidebar + Navbar composite
│   │   │       ├── inventory/
│   │   │       ├── notifications/
│   │   │       ├── skus/
│   │   │       └── suppliers/
│   │   ├── components/              # Factory-only composite components
│   │   ├── features/                # Feature-scoped logic and UI
│   │   ├── hooks/                   # Factory-only React hooks
│   │   ├── lib/
│   │   │   └── api.ts               # Typed API client for this app
│   │   ├── providers/               # Factory-only context providers
│   │   ├── config/                  # App-level config (nav items, routes)
│   │   └── styles/
│   │
│   ├── finance/                     # Finance & reporting app
│   │   ├── app/
│   │   ├── components/              # Finance-only composite components
│   │   ├── features/
│   │   ├── lib/
│   │   ├── providers/
│   │   └── styles/
│   │
│   ├── pos/                         # Point-of-sale app
│   │   ├── app/
│   │   ├── components/              # POS-only composite components
│   │   ├── features/
│   │   ├── lib/
│   │   ├── providers/
│   │   └── styles/
│   │
│   └── storybook/                   # Component development & documentation
│       ├── .storybook/
│       │   ├── main.cjs             # Storybook config, Vite, story globs
│       │   ├── preview.tsx          # Global decorators, a11y config, Chromatic modes
│       │   └── test-runner.ts       # axe-playwright a11y test runner
│       └── docs/                    # MDX guidance docs
│           ├── 1-introduction.mdx
│           ├── 2-theming-and-rtl.mdx
│           ├── 3-accessibility.mdx
│           └── 4-testing.mdx
│
├── packages/
│   ├── ui/                          # @maharaja/ui — shared atomic & molecule components
│   │   └── src/
│   │       ├── components/          # 59 components + .stories.tsx files
│   │       ├── styles/
│   │       │   └── globals.css      # Design tokens (CSS variables) + Tailwind v4 layers
│   │       ├── lib/                 # cn(), tone(), shared utilities
│   │       └── providers/           # ThemeProvider, AppPreferencesProvider
│   │
│   ├── design-system/               # @maharaja/design-system — raw tokens, icons, typography
│   │   └── src/
│   │       ├── icons/
│   │       ├── styles/
│   │       ├── themes/
│   │       ├── tokens/
│   │       └── typography/
│   │
│   ├── api/                         # @maharaja/api — typed API clients and DTOs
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
│   ├── auth/                        # @maharaja/auth — session, guards, role permissions
│   │   └── src/
│   │       ├── guards/
│   │       ├── middleware/
│   │       ├── permissions/
│   │       ├── protected-routes/
│   │       ├── roles/
│   │       └── session/
│   │
│   ├── types/                       # @maharaja/types — shared TypeScript types
│   │   └── src/
│   │       ├── common/
│   │       ├── factory/
│   │       ├── finance/
│   │       └── pos/
│   │
│   ├── utils/                       # @maharaja/utils — pure utility functions
│   │   └── src/
│   │       ├── currency/
│   │       ├── date/
│   │       ├── formatters/
│   │       ├── guards/
│   │       └── validation/
│   │
│   ├── config/                      # @maharaja/config — shared ESLint, Prettier, TS, Tailwind configs
│   └── resources/                   # @maharaja/resources — shared images, fonts
│
├── tooling/
├── scripts/
├── turbo.json
└── package.json                     # Root workspace config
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
import { factoryNavItems } from "../../config/nav"  // factory-specific nav config

export function FactorySidebar() {
  const pathname = usePathname()

  return (
    <Sidebar>
      <SidebarHeader>
        {/* Logo */}
      </SidebarHeader>
      <SidebarContent>
        {factoryNavItems.map((group) => (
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

### Step 4 — Wire in the app's data layer

```tsx
import { useInventoryFilters } from "../../hooks/useInventoryFilters"
import { useFactoryCategories } from "@maharaja/api/factory"
```

Hooks that fetch data belong in `apps/<app>/hooks/` or inside a `features/` subfolder. Keep them out of the component file itself whenever possible.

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
| Where does the Factory Navbar live? | `apps/factory/components/Navbar/` |
| Where does the POS cart panel live? | `apps/pos/components/CartPanel/` |
| A Finance component also needed by Factory? | Move it to `packages/ui/` (requires explicit agreement) |
| A new icon needed everywhere? | `packages/design-system/src/icons/` |
| A new shared TypeScript type? | `packages/types/src/<domain>/` |
| A new API repository? | `packages/api/src/repositories/` |
| App-only data-fetching hook? | `apps/<app>/hooks/` |
| App-only config (nav items, routes)? | `apps/<app>/config/` |
| Storybook story for an app composite? | No — stories are for shared components only |
