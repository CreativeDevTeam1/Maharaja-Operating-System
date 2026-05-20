# Maharaja Frontend Architecture

## Purpose

Maharaja is an npm workspace monorepo with three independent Next.js applications and one shared package layer.

The architecture is designed for:

- Three separately deployable products: Factory, POS, and Finance
- Shared UI, design tokens, auth, API clients, types, utilities, and config
- One Shadcn-based component system used by every app
- Clear boundaries between product code and reusable platform code
- Consistent theme, font, RTL/LTR, and light/dark behavior across all apps

## Current Root Structure

```txt
maharaja/
|-- apps/
|   |-- factory/
|   |-- pos/
|   `-- finance/
|
|-- packages/
|   |-- design-system/
|   |-- ui/
|   |-- auth/
|   |-- api/
|   |-- types/
|   |-- utils/
|   `-- config/
|
|-- tooling/
|-- components.json
|-- package.json
|-- package-lock.json
|-- turbo.json
|-- tsconfig.json
|-- tsconfig.base.json
`-- README.md
```

This repo uses `npm`, not `pnpm`.

## Core Boundary Rule

```txt
apps/*      = product-specific code
packages/*  = shared reusable code
```

Allowed:

- Apps can import from packages.
- Packages can import from other packages when needed.
- Apps can own product-specific routes, screens, workflows, and composition.

Not allowed:

- Shared packages must not import from apps.
- Apps must not import from each other.
- Shared Shadcn components must not be duplicated inside app folders.

## Applications

Each app is a standalone Next.js app with its own App Router, build output, and deployment target.

```txt
apps/
|-- factory/
|-- pos/
`-- finance/
```

Each app contains:

```txt
apps/{app}/
|-- app/
|   |-- layout.tsx
|   |-- page.tsx
|   `-- globals.css
|-- components/
|-- config/
|-- features/
|-- lib/
|-- providers/
|-- styles/
|-- components.json
|-- next.config.ts
|-- package.json
|-- postcss.config.mjs
`-- tsconfig.json
```

### App Ownership

- `apps/factory` owns Factory Operating System routes, screens, and workflows.
- `apps/pos` owns point-of-sale routes, screens, and workflows.
- `apps/finance` owns finance routes, screens, and workflows.

App-local `components/` are only for components that are specific to that app. Shared UI belongs in `packages/ui`.

## Shared Packages

```txt
packages/
|-- design-system/
|-- ui/
|-- auth/
|-- api/
|-- types/
|-- utils/
`-- config/
```

Each package exposes its public API through an index file.

## Design System Architecture

Maharaja separates design foundation from UI implementation:

```txt
packages/design-system = design foundation
packages/ui            = reusable React components and app UI providers
```

### `packages/design-system`

This package contains design primitives that are not React components.

Current responsibility:

- Shared token values
- Theme color references
- Radius scale
- Future typography, icon, and token modules

Example:

```ts
import { maharajaTokens } from "@maharaja/design-system";
```

Use this package when code needs design values, not rendered components.

### `packages/ui`

This package contains the shared React UI system for all apps.

Current structure:

```txt
packages/ui/
|-- components.json
|-- package.json
|-- tsconfig.json
`-- src/
    |-- components/
    |   |-- app-navbar.tsx
    |   |-- button.tsx
    |   |-- card.tsx
    |   |-- dialog.tsx
    |   |-- table.tsx
    |   `-- ...
    |
    |-- hooks/
    |   `-- use-mobile.ts
    |
    |-- lib/
    |   `-- utils.ts
    |
    |-- providers/
    |   `-- app-preferences-provider.tsx
    |
    |-- styles/
    |   `-- globals.css
    |
    `-- index.ts
```

This package owns:

- Shadcn generated components
- Shared composed UI components such as `AppNavbar`
- Shared UI providers such as `AppPreferencesProvider`
- Shared Tailwind/Shadcn theme CSS
- Shared UI utilities such as `cn`

## Shadcn Preset and Theme

Maharaja uses Shadcn UI as the component foundation.

Current preset:

```bash
npx shadcn@latest apply --preset b3kcqrN3Q
```

Current Shadcn style:

```txt
radix-vega
```

Current base color:

```txt
taupe
```

The shared theme is stored in:

```txt
packages/ui/src/styles/globals.css
```

All apps import the shared theme in their root layout:

```ts
import "@maharaja/ui/globals.css";
```

Do not create separate app-level theme variables for Factory, POS, or Finance unless there is an intentional product theme decision. App-level `globals.css` should only contain app-specific layout rules.

## Shadcn Component Placement

All generated shared Shadcn components belong here:

```txt
packages/ui/src/components/
```

Examples:

```txt
packages/ui/src/components/button.tsx
packages/ui/src/components/card.tsx
packages/ui/src/components/dialog.tsx
packages/ui/src/components/table.tsx
packages/ui/src/components/tooltip.tsx
```

Apps must import shared components from `@maharaja/ui` or component subpaths.

Preferred:

```ts
import { Button, Card, Badge } from "@maharaja/ui";
```

Also allowed:

```ts
import { Button } from "@maharaja/ui/components/button";
```

Not allowed:

```ts
import { Button } from "../../factory/components/button";
import { Card } from "../pos/components/card";
```

## Shadcn Config Files

There is one root config, one shared UI config, and one app config per app.

```txt
components.json
packages/ui/components.json
apps/factory/components.json
apps/pos/components.json
apps/finance/components.json
```

The app configs route Shadcn output to the shared UI package:

```json
{
  "aliases": {
    "utils": "@maharaja/ui/lib/utils",
    "ui": "@maharaja/ui/components",
    "hooks": "@maharaja/ui/hooks"
  }
}
```

This is why running Shadcn from an app still updates `packages/ui`.

## Adding or Updating Shadcn Components

Run Shadcn from one app workspace, usually Factory:

```bash
npx shadcn@latest add button --cwd apps/factory
```

For all components:

```bash
npx shadcn@latest add --all -y --overwrite --cwd apps/factory
```

To apply a new preset:

```bash
npx shadcn@latest apply --preset <preset-id> -y --cwd apps/factory
npx shadcn@latest apply --preset <preset-id> -y --cwd apps/pos
npx shadcn@latest apply --preset <preset-id> -y --cwd apps/finance
```

After applying a preset:

- Verify `packages/ui/src/styles/globals.css` changed.
- Verify components changed in `packages/ui/src/components`.
- Remove any app-local generated helpers such as `apps/*/lib/utils.ts`.
- Keep shared dependencies on `@maharaja/ui` when the shared package owns the import.
- Run `npm run typecheck`.
- Run `npm run build`.

## Light/Dark and Language Direction

Theme and language direction are shared behavior owned by `packages/ui`.

Shared provider:

```txt
packages/ui/src/providers/app-preferences-provider.tsx
```

Shared navbar:

```txt
packages/ui/src/components/app-navbar.tsx
```

The provider handles:

- Light mode by default
- Dark mode toggle through `next-themes`
- English by default
- `ltr` direction for English
- `rtl` direction for Arabic
- Persistence in `localStorage`

Storage keys:

```txt
maharaja-theme
maharaja-language
```

Each app layout wraps children with the shared provider:

```tsx
import { AppPreferencesProvider } from "@maharaja/ui";

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" dir="ltr" suppressHydrationWarning>
      <body>
        <AppPreferencesProvider>{children}</AppPreferencesProvider>
      </body>
    </html>
  );
}
```

Each app page can render the shared navbar:

```tsx
import { AppNavbar } from "@maharaja/ui";

export default function Page() {
  return (
    <main>
      <AppNavbar appName="Factory Operating System" />
      {/* app content */}
    </main>
  );
}
```

The navbar contains:

- Light/dark icon toggle
- English/Arabic icon toggle

## Font Architecture

The current preset applies `Geist` through `next/font/google`.

Each app layout sets the shared font variable:

```tsx
import { Geist } from "next/font/google";
import { cn } from "@maharaja/ui/lib/utils";

const geist = Geist({ subsets: ["latin"], variable: "--font-sans" });

<html className={cn("font-sans", geist.variable)} />
```

The shared UI theme maps `--font-sans` in:

```txt
packages/ui/src/styles/globals.css
```

Production builds need network access when Next.js fetches Google fonts.

## Import Rules

Use scoped package imports:

```txt
@maharaja/design-system
@maharaja/ui
@maharaja/auth
@maharaja/api
@maharaja/types
@maharaja/utils
@maharaja/config
```

Allowed:

```ts
import { AppNavbar, Button, Card } from "@maharaja/ui";
import { cn } from "@maharaja/ui/lib/utils";
import { maharajaTokens } from "@maharaja/design-system";
import type { AppName } from "@maharaja/types";
```

Not allowed:

```ts
import { CheckoutPage } from "../../pos/features/checkout";
import { FinanceDashboard } from "../finance/components/dashboard";
import { Button } from "../../packages/ui/src/components/button";
```

Use package imports instead of relative imports into another app or package internals.

## Package Responsibilities

### `@maharaja/ui`

Owns reusable React UI:

- Shadcn components
- Shared navbar
- Shared providers
- Shared UI hooks
- Shared UI utility functions
- Shared theme CSS

### `@maharaja/design-system`

Owns design foundation:

- Tokens
- Theme references
- Radius scale
- Future typography and icon foundations

### `@maharaja/auth`

Owns shared authentication and authorization logic.

### `@maharaja/api`

Owns shared API clients, services, DTOs, repositories, queries, interceptors, errors, and realtime code.

### `@maharaja/types`

Owns shared TypeScript models, enums, DTO types, and cross-app type definitions.

### `@maharaja/utils`

Owns shared helpers that are not tied to one app.

### `@maharaja/config`

Owns shared project configuration.

## Commands

Install dependencies:

```bash
npm install
```

Run all apps:

```bash
npm run dev
```

Run one app:

```bash
npm run dev:factory
npm run dev:pos
npm run dev:finance
```

Typecheck all workspaces:

```bash
npm run typecheck
```

Build all workspaces:

```bash
npm run build
```

## Developer Workflow

When building a product feature:

1. Put product-specific screens and workflow code inside the relevant `apps/*` folder.
2. If UI is reusable across apps, put it in `packages/ui`.
3. If a value is a design foundation token, put it in `packages/design-system`.
4. Import shared UI from `@maharaja/ui`.
5. Do not duplicate Shadcn components in app folders.
6. Run `npm run typecheck`.
7. Run `npm run build` before handoff.

## Current Runtime Ports

```txt
Factory  http://localhost:3000
POS      http://localhost:3001
Finance  http://localhost:3002
```

## Summary

Maharaja uses a shared-platform architecture:

```txt
apps/* compose product experiences
packages/ui provides shared UI and app-level UI behavior
packages/design-system provides shared design foundations
other packages provide shared platform logic
```

The result is one frontend system with three independent applications and one consistent design system.
