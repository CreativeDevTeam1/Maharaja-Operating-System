# Maharaja Frontend

Maharaja is structured as an npm workspace monorepo with three independent Next.js applications and shared `@maharaja/*` packages.

## Apps

- `apps/factory` - Factory Operating System
- `apps/pos` - Point of Sale
- `apps/finance` - Finance

## Packages

- `@maharaja/design-system`
- `@maharaja/ui` - shared Shadcn UI components for all apps
- `@maharaja/auth`
- `@maharaja/api`
- `@maharaja/types`
- `@maharaja/utils`
- `@maharaja/config`

Shadcn components are installed once in `packages/ui/src/components` and shared across Factory, POS, and Finance. Apps should import shared UI from `@maharaja/ui` or from component paths such as `@maharaja/ui/components/button`, not from another app.

## Commands

```bash
npm install
npm run dev:factory
npm run dev:pos
npm run dev:finance
```
