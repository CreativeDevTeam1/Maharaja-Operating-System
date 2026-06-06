# Maharaja Factory OS — Change Log

**Branch:** `Feature/Wallet` (frontend) · `Test-flow-operation` (backend)  
**Date:** 2026-06-06  
**Author:** Abdelrahman Mohamed

---

## Overview

This document covers all changes made during the end-to-end flow testing sprint. Three areas were addressed:

1. **Role-based navigation & page guard** — non-GM users no longer see or can access the GM Dashboard.
2. **Kitchen Manager SKU permission** — KM was receiving 403 on the SKU list API needed for the New Kitchen Request form.
3. **Post-login redirect by role** — each role lands on their own home page automatically after sign-in.

---

## 1. Role-Based Navigation & Page Guard

### Problem
The `Dashboard` nav item was visible in the sidebar for all roles. If a Kitchen Manager or Inventory Manager clicked it, they landed on the GM Operations Dashboard — a page intended exclusively for the General Manager. There was no guard preventing this.

### What Changed

**File:** `apps/factory/config/navigation.ts`

Added a `check: { roles: ["general_manager"] }` constraint to the Dashboard nav item so the sidebar only renders it when the logged-in user is a GM:

```diff
 {
   label: "Dashboard",
   labelKey: "nav.dashboard",
   href: factoryRoutes.dashboard,
   icon: LayoutDashboard,
+  check: { roles: ["general_manager"] },
 },
```

**File:** `apps/factory/features/dashboard/ui/factory-dashboard.tsx`

Wrapped every return path of `FactoryDashboard` in `<ProtectedRoute check={{ roles: ["general_manager"] }}>` so that if a non-GM user navigates to `/dashboard` directly (e.g., via a bookmark or the browser address bar), the `ProtectedRoute` component handles the redirect instead of rendering the page:

```tsx
import { ProtectedRoute } from "@maharaja/auth";

// All return paths:
return (
  <ProtectedRoute check={{ roles: ["general_manager"] }}>
    <PageContainer>...</PageContainer>
  </ProtectedRoute>
);
```

### Why
Defense in depth: the nav hides the link, the `ProtectedRoute` blocks direct URL access. Either change alone could be bypassed.

---

## 2. Post-Login Redirect by Role

### Problem
After a successful login, all users were always redirected to `/dashboard` — the GM home. Inventory Manager and Kitchen Manager were landing on a page they had no access to.

### What Changed

**File:** `apps/factory/features/auth/application/use-login-form.ts`

Changed the `onSuccess` callback signature to pass the logged-in user's role:

```diff
- export function useLoginForm({ onSuccess }: { onSuccess: () => void }) {
+ export function useLoginForm({ onSuccess }: { onSuccess: (role: string) => void }) {
   ...
-  onSuccess();
+  const session = await login(values);
+  onSuccess(session?.user?.role ?? "");
```

**File:** `apps/factory/features/auth/ui/login-page.tsx`

Role-aware redirect in the `onSuccess` handler:

```typescript
const form = useLoginForm({
  onSuccess: (role) => {
    // Honour ?next= param (e.g. session expiry redirect)
    if (nextPath?.startsWith("/")) {
      router.replace(nextPath);
      return;
    }
    const home =
      role === "kitchen_manager"   ? "/dashboard/kitchen"
      : role === "inventory_manager" ? "/dashboard/inventory"
      : "/dashboard";
    router.replace(home);
  },
});
```

### Why
Each role has a dedicated home page with relevant KPIs and queues. Sending everyone to `/dashboard` wasted a redirect and confused non-GM users.

---

## 3. Kitchen Manager SKU Permission

### Problem
The New Kitchen Request form fetches the SKU catalogue (`GET /api/factory/skus`) to populate the SKU dropdown. The entire `SkusController` was protected by a class-level `[Authorize(Policy = "skus.manage")]` attribute. Kitchen Manager only had `inventory.view`, `employee_consumption.*`, and `notifications.view` — no SKU permissions at all — so the request returned `403 Forbidden` and the dropdown was empty.

### Root Cause Analysis

```
KM submits New Kitchen Request
  → frontend calls GET /api/factory/skus
  → SkusController has [Authorize(Policy = "skus.manage")] on class
  → KM has no skus.manage claim
  → 403 → dropdown empty → form unusable
```

### What Changed — Backend

**File:** `Mahraja.Domain/FactoryOS.Domain/Entities/PermissionCatalog.cs`

Added a new `SkusRead` permission distinct from `SkusManage`:

```csharp
public const string SkusRead = "skus.read";

// In GetAll():
new(SkusRead, "View SKUs", "View SKU catalogue entries."),
```

**File:** `Mahraja.API/Controllers/FactoryOS/SkusController.cs`

Removed the class-level `[Authorize(Policy = SkusManage)]` and replaced with per-method attributes:

```csharp
// Before: class-level [Authorize(Policy = PermissionCatalog.SkusManage)]

// GET endpoints → skus.read
[HttpGet]
[Authorize(Policy = PermissionCatalog.SkusRead)]
public async Task<IActionResult> GetAll(...) { ... }

// Write endpoints → skus.manage (unchanged)
[HttpPost]
[Authorize(Policy = PermissionCatalog.SkusManage)]
public async Task<IActionResult> Create(...) { ... }
```

**File:** `Mahraja.API/Shared/PermissionAuthorization.cs`

Added an `ImpliedBy` dictionary so that `skus.manage` automatically satisfies the `skus.read` policy — preserving full access for Inventory Manager (who has `skus.manage`) without needing to grant them a second explicit permission:

```csharp
private static readonly Dictionary<string, string> ImpliedBy = new(StringComparer.OrdinalIgnoreCase)
{
    [PermissionCatalog.SkusRead] = PermissionCatalog.SkusManage,
};

public static bool HasPermissionOrGeneralManager(ClaimsPrincipal user, string permission)
{
    if (user.IsInRole(Role.GeneralManager.Name)) return true;
    if (user.Claims.Any(c => c.Type == "permission" && c.Value.Equals(permission, ...))) return true;
    if (ImpliedBy.TryGetValue(permission, out var implier))
        return user.Claims.Any(c => c.Type == "permission" && c.Value.Equals(implier, ...));
    return false;
}
```

**File:** `mahraja.Infrastructure/FactoryOS.Infrastructure/Data/FactoryDatabaseSeeder.cs`

Added `PermissionCatalog.SkusRead` to KitchenManager's seeded permission list for fresh environments:

```csharp
roles[Role.KitchenManager.Name],
[
    PermissionCatalog.InventoryView,
    PermissionCatalog.SkusRead,           // ← added
    PermissionCatalog.EmployeeConsumptionRead,
    PermissionCatalog.EmployeeConsumptionSubmit,
    PermissionCatalog.NotificationsView
],
```

**Direct DB insert (existing environments)**

The seeder has a guard `if (role.Permissions.Count > 0) return;` that prevents re-seeding roles that already have permissions. For existing databases, the permission was inserted directly:

```sql
INSERT INTO "RolePermissions" ("Id", "RoleId", "PermissionCode", "GrantedByUserId", "GrantedAtUtc")
SELECT gen_random_uuid(), r."Id", 'skus.read', (SELECT "Id" FROM "Users" LIMIT 1), NOW()
FROM "Roles" r
WHERE r."Name" = 'KitchenManager'
AND NOT EXISTS (
  SELECT 1 FROM "RolePermissions" rp
  WHERE rp."RoleId" = r."Id" AND rp."PermissionCode" = 'skus.read'
);
```

### Why
KM needs to read the SKU list to fill their ingredient request form. Giving them `skus.manage` would also grant create/update/deactivate access — a principle-of-least-privilege violation. A dedicated `skus.read` permission is the minimum necessary grant.

---

## 4. Minor Fix — `production.finalizeHint` Translation Key

### Problem
The finalize confirmation dialog was displaying the raw key `production.finalizeHint` instead of the translated string.

### Cause
The `t()` call had a second string argument which the `useFactoryTranslation` hook was treating as an Arabic inline pair (not a fallback), causing the lookup to fail silently.

### Fix

**File:** `apps/factory/features/production-batches/ui/production-batches-page.tsx`

```diff
- description={t(
-   "production.finalizeHint",
-   "Finalizing will record the finished goods into kitchen stock..."
- )}
+ description={t("production.finalizeHint")}
```

The key already existed in `en.json` and `ar.json`.

---

## Test Matrix — All Flows Verified

| Persona | Flow | Result |
|---------|------|--------|
| GM (`gm`) | Login → redirected to `/dashboard` | ✅ |
| GM | Operations Dashboard KPIs visible | ✅ |
| GM | Production batch finalize (3f9a65a4, 50,000 g) | ✅ |
| GM | GM Approval Queue — approve KM kitchen request | ✅ |
| IM (`inventory`) | Login → redirected to `/dashboard/inventory` | ✅ |
| IM | New Goods Receipt with WAC preview | ✅ |
| IM | Kitchen Dispatch Queue — dispatch approved request | ✅ |
| IM | Inventory Adjustment (THEFT blocked, SPOILAGE allowed) | ✅ |
| IM | Suppliers page | ✅ |
| IM | SKUs page | ✅ |
| KM (`kitchen`) | Login → redirected to `/dashboard/kitchen` | ✅ |
| KM | Dashboard — no Dashboard nav item in sidebar | ✅ |
| KM | New Kitchen Request submitted (29357ad4, 24,000 g, High) | ✅ |
| KM | Kitchen Stock page | ✅ |
| KM | Production Batches (read) | ✅ |
| KM | Recipes page | ✅ |
| KM | Alerts & Monitoring | ✅ |
| KM | Notifications (production.finalized event visible) | ✅ |

---

## Credential Reference (Development Only)

| Role | Username | Password |
|------|----------|----------|
| General Manager | `gm` | `P@ssw0rd!2026` |
| Inventory Manager | `inventory` | `P@ssw0rd!2026` |
| Kitchen Manager | `kitchen` | `P@ssw0rd!2026` |
