import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import enCatalog from "../localization/en.json";
import arCatalog from "../localization/ar.json";
import { FACTORY_PERMISSION_CODES, permissionTranslationKey } from "../lib/permission-localization";

const enMessages: Record<string, string> = enCatalog;
const arMessages: Record<string, string> = arCatalog;

const roles = [
  { id: "role-gm", name: "General Manager", permissions: ["users.read", "users.manage", "roles.manage"] },
  { id: "role-inventory", name: "Inventory Manager", permissions: ["users.read", "inventory.read"] },
];

const permissions = [
  { code: "users.read", name: "View users", description: "View accounts and assigned roles." },
  { code: "users.manage", name: "Manage users", description: "Create accounts and edit direct access." },
  { code: "roles.manage", name: "Manage role permissions", description: "Change permissions inherited through roles." },
  { code: "inventory.read", name: "View inventory", description: "View inventory across assigned locations." },
];

const initialUsers = [
  {
    id: "user-1",
    username: "factory-admin",
    email: "admin@maharaja.test",
    fullName: "Factory Administrator",
    isActive: true,
    roleId: "role-gm",
    role: "General Manager",
    permissions: ["users.read", "users.manage", "roles.manage"],
  },
  {
    id: "user-2",
    username: "inactive-operator",
    email: "inactive.operator@maharaja.test",
    fullName: "Inactive Operator",
    isActive: false,
    roleId: "role-inventory",
    role: "Inventory Manager",
    permissions: ["users.read", "inventory.read"],
  },
];

type StubState = {
  createdUser: Record<string, unknown> | null;
  rolePermissionUpdates: Array<{ id: string; permissions: string[] }>;
  userPermissionUpdates: Array<{ id: string; permissions: string[] }>;
  statusUpdates: Array<{ id: string; isActive: boolean }>;
  deletedUsers: string[];
  usersListRequests: number;
};

type CreateUserPayload = {
  username: string;
  email: string;
  fullName: string;
  password: string;
  roleId: string;
  permissions?: string[];
};

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubAuthenticatedSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const permissions = ["users.read", "users.manage", "roles.manage"];
  const session = {
    user: {
      id: "e2e-role-admin",
      name: "Role Administrator",
      email: "role.admin@maharaja.test",
      role: "factory_admin",
      permissions,
    },
    tokens: {
      accessToken: "e2e_role_management_token",
      tokenType: "Bearer",
      expiresAt,
    },
    issuedAt,
    expiresAt,
  };

  await page.context().addCookies([{
    name: "maharaja_auth_session",
    value: session.tokens.accessToken,
    url: baseURL,
  }]);
  await page.addInitScript((authSession) => {
    const serialized = JSON.stringify(authSession);
    window.localStorage.setItem("maharaja_auth_session_payload", serialized);
    window.localStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
    window.sessionStorage.setItem("maharaja_auth_session_payload", serialized);
    window.sessionStorage.setItem("maharaja_access_token", authSession.tokens.accessToken);
  }, session);
  await page.route("**/api/factory/auth/me", (route) => fulfill(route, {
    id: session.user.id,
    username: session.user.name,
    roleId: "role-factory-admin",
    role: "FactoryAdmin",
    permissions,
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
}

async function stubRoleManagementApi(page: Page): Promise<StubState> {
  const state: StubState = {
    createdUser: null,
    rolePermissionUpdates: [],
    userPermissionUpdates: [],
    statusUpdates: [],
    deletedUsers: [],
    usersListRequests: 0,
  };
  let users = [...initialUsers];
  let currentRoles = roles.map((role) => ({ ...role, permissions: [...role.permissions] }));

  await page.route("**/api/factory/users**", async (route) => {
    const request = route.request();
    const url = new URL(request.url());
    const path = url.pathname;
    const method = request.method();

    if (method === "GET" && path.endsWith("/roles")) return fulfill(route, currentRoles);
    if (method === "GET" && path.endsWith("/permissions")) return fulfill(route, permissions);
    if (method === "GET" && path.endsWith("/users")) {
      state.usersListRequests += 1;
      return fulfill(route, users);
    }

    if (method === "POST" && path.endsWith("/users")) {
      const body = request.postDataJSON() as CreateUserPayload;
      state.createdUser = body;
      const role = currentRoles.find((candidate) => candidate.id === body.roleId) ?? currentRoles[0];
      const created: typeof initialUsers[number] = {
        id: "user-created",
        username: body.username,
        email: body.email,
        fullName: body.fullName,
        roleId: body.roleId,
        isActive: true,
        role: role.name,
        permissions: body.permissions ?? [],
      };
      users = [...users, created];
      return fulfill(route, created, 201);
    }

    const rolePermissionMatch = path.match(/\/roles\/([^/]+)\/permissions$/);
    if (method === "PUT" && rolePermissionMatch) {
      const body = request.postDataJSON() as { permissions: string[] };
      state.rolePermissionUpdates.push({ id: rolePermissionMatch[1] ?? "", permissions: body.permissions });
      currentRoles = currentRoles.map((role) => role.id === rolePermissionMatch[1]
        ? { ...role, permissions: body.permissions }
        : role);
      return fulfill(route, currentRoles.find((role) => role.id === rolePermissionMatch[1]));
    }

    const userPermissionMatch = path.match(/\/users\/([^/]+)\/permissions$/);
    if (method === "PUT" && userPermissionMatch) {
      const body = request.postDataJSON() as { permissions: string[] };
      state.userPermissionUpdates.push({ id: userPermissionMatch[1] ?? "", permissions: body.permissions });
      users = users.map((user) => user.id === userPermissionMatch[1] ? { ...user, permissions: body.permissions } : user);
      return fulfill(route, users.find((user) => user.id === userPermissionMatch[1]));
    }

    const userRoleMatch = path.match(/\/users\/([^/]+)\/role$/);
    if (method === "PUT" && userRoleMatch) {
      const body = request.postDataJSON() as { roleId: string };
      const role = currentRoles.find((candidate) => candidate.id === body.roleId) ?? currentRoles[0];
      users = users.map((user) => user.id === userRoleMatch[1] ? { ...user, roleId: role.id, role: role.name } : user);
      return fulfill(route, users.find((user) => user.id === userRoleMatch[1]));
    }

    const userStatusMatch = path.match(/\/users\/([^/]+)\/status$/);
    if (method === "PUT" && userStatusMatch) {
      const body = request.postDataJSON() as { isActive: boolean };
      state.statusUpdates.push({ id: userStatusMatch[1] ?? "", isActive: body.isActive });
      users = users.map((user) => user.id === userStatusMatch[1] ? { ...user, isActive: body.isActive } : user);
      await new Promise((resolve) => setTimeout(resolve, 1_000));
      return fulfill(route, users.find((user) => user.id === userStatusMatch[1]));
    }

    const userDeleteMatch = path.match(/\/users\/([^/]+)$/);
    if (method === "DELETE" && userDeleteMatch) {
      const userId = userDeleteMatch[1] ?? "";
      state.deletedUsers.push(userId);
      users = users.filter((user) => user.id !== userId);
      return route.fulfill({ status: 204 });
    }

    return fulfill(route, { message: `Unhandled test route: ${method} ${path}` }, 500);
  });

  return state;
}

async function openRoleManagement(page: Page) {
  await page.goto("/dashboard/admin/roles");
  await expect(page.getByRole("heading", { name: "Role Management" })).toBeVisible();
}

async function preferArabic(page: Page, baseURL: string) {
  await page.context().addCookies([{
    name: "maharaja-language",
    value: "ar",
    url: baseURL,
  }]);
  await page.addInitScript(() => {
    window.localStorage.setItem("maharaja-language", "ar");
  });
}

async function expectNoPageHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("Role Management", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page, baseURL }) => {
    await stubAuthenticatedSession(page, baseURL ?? "http://localhost:3000");
  });

  test("keeps the English and Arabic permission catalogues complete", () => {
    const catalogs: Array<[string, Record<string, string>]> = [
      ["English", enCatalog],
      ["Arabic", arCatalog],
    ];

    for (const code of FACTORY_PERMISSION_CODES) {
      for (const field of ["name", "description"] as const) {
        const key = permissionTranslationKey(code, field);
        for (const [locale, catalog] of catalogs) {
          expect(catalog[key], `${locale} is missing ${key}`).toBeTruthy();
        }
        expect(arMessages[key]).not.toBe(enMessages[key]);
        expect(arMessages[key]).toMatch(/[\u0600-\u06ff]/);
      }
    }
  });

  test("renames navigation, breadcrumbs, title, and preserves the legacy route", async ({ page }) => {
    await stubRoleManagementApi(page);
    await page.goto("/dashboard/admin/users");
    await expect(page).toHaveURL(/\/dashboard\/admin\/roles$/);
    await expect(page.getByRole("heading", { name: "Role Management" })).toBeVisible();
    await expect(page.getByRole("navigation", { name: "Primary navigation" }).getByRole("link", { name: "Role Management" })).toBeVisible();
    await expect(page.getByText("Users Management", { exact: true })).toHaveCount(0);
    await expect(page.locator('[data-slot="breadcrumb-page"]')).toHaveText("Role Management");
    await expect(page.locator('[data-slot="breadcrumb-page"]')).toHaveAttribute("aria-current", "page");
    await expect(page).toHaveTitle("Role Management — Maharaja Factory OS");
  });

  test("creates a user from the focus-managed Popover", async ({ page }) => {
    const state = await stubRoleManagementApi(page);
    await openRoleManagement(page);

    const pageHeader = page.locator('[data-slot="page-header"]');
    const trigger = pageHeader.getByRole("button", { name: "Create New User" });
    await trigger.focus();
    await trigger.press("Enter");
    let popover = page.getByRole("dialog", { name: "Create New User" });
    await expect(popover).toBeVisible();
    await expect(popover.getByRole("textbox", { name: "Full name" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(popover).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    popover = page.getByRole("dialog", { name: "Create New User" });
    await expect(popover.getByRole("textbox", { name: "Email" })).toHaveCount(0);
    const [fullNameBox, roleBox] = await Promise.all([
      popover.getByRole("textbox", { name: "Full name" }).boundingBox(),
      popover.getByRole("combobox", { name: "Role" }).boundingBox(),
    ]);
    expect(roleBox?.width).toBeCloseTo(fullNameBox?.width ?? 0, 0);
    expect(roleBox?.height).toBeCloseTo(fullNameBox?.height ?? 0, 0);
    await popover.getByRole("textbox", { name: "Full name" }).fill("New Operator");
    await popover.getByRole("textbox", { name: "Username" }).fill("new.operator");
    await popover.getByLabel("Password").fill("Test-password-123!");
    await popover.getByRole("combobox", { name: "Role" }).click();
    await page.getByRole("option", { name: "Inventory Manager" }).click();
    await popover.getByRole("button", { name: "Create New User" }).click();

    await expect(popover).toHaveCount(0);
    await expect.poll(() => state.createdUser).toMatchObject({
      username: "new.operator",
      email: "new.operator@maharaja.local",
      fullName: "New Operator",
      roleId: "role-inventory",
    });
    await expect(page.getByText("New Operator", { exact: true })).toBeVisible();
  });

  test("aggregates permission drafts into one persistent, accessible toast", async ({ page }) => {
    const state = await stubRoleManagementApi(page);
    await page.setViewportSize({ width: 360, height: 800 });
    await openRoleManagement(page);

    const rolesCard = page.getByRole("region", { name: "Roles & Permissions" });
    const resetRoles = rolesCard.getByRole("button", { name: "Reset changes" });
    const saveRoles = rolesCard.getByRole("button", { name: "Save role changes" });
    const inventoryManageRoles = rolesCard.getByRole("checkbox", {
      name: "Inventory Manager: Manage role permissions",
    });
    const inventoryManageUsers = rolesCard.getByRole("checkbox", {
      name: "Inventory Manager: Manage users",
    });
    const generalManagerInventory = rolesCard.getByRole("checkbox", {
      name: "General Manager: View inventory",
    });
    const toast = page.getByTestId("role-permission-pending-changes");
    const alertToasts = page.locator(
      ".maharaja-notification-alert-toaster [data-sonner-toast]",
    );
    const toggleWithKeyboard = async (checkbox: typeof inventoryManageRoles) => {
      await checkbox.focus();
      await page.keyboard.press("Space");
    };

    await expect(toast).toHaveCount(0);
    await expect(resetRoles).toBeDisabled();
    await expect(saveRoles).toBeDisabled();
    await expect(rolesCard.getByText(/unsaved role changes/i)).toHaveCount(0);

    await toggleWithKeyboard(inventoryManageRoles);
    await expect(inventoryManageRoles).toBeChecked();
    await expect(inventoryManageRoles).toBeFocused();
    await expect(toast).toContainText("1 pending change");
    await expect(alertToasts).toHaveCount(1);
    await expect(
      toast.locator("xpath=ancestor::section[@aria-live='polite']"),
    ).toHaveCount(1);
    await toast.evaluate((element) => {
      element.dataset.pendingToastInstance = "stable";
    });

    await toggleWithKeyboard(inventoryManageUsers);
    await expect(toast).toContainText("2 pending changes");
    await expect(toast).toHaveAttribute("data-pending-toast-instance", "stable");
    await expect(alertToasts).toHaveCount(1);

    await toggleWithKeyboard(inventoryManageRoles);
    await expect(toast).toContainText("1 pending change");
    await expect(alertToasts).toHaveCount(1);

    await expect.poll(async () => {
      const bounds = await toast.boundingBox();
      if (!bounds) return Number.POSITIVE_INFINITY;
      return Math.max(0, -bounds.x, bounds.x + bounds.width - 360);
    }).toBeLessThanOrEqual(1);

    await injectAxe(page);
    await checkA11y(page, '[data-testid="role-permission-pending-changes"]', {
      axeOptions: {
        runOnly: {
          type: "tag",
          values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"],
        },
      },
      includedImpacts: ["serious", "critical"],
    });

    await toast.getByRole("button", { name: "Dismiss" }).click();
    await expect(toast).toHaveCount(0);
    await expect(inventoryManageUsers).not.toBeChecked();
    await expect(inventoryManageRoles).not.toBeChecked();
    await expect(saveRoles).toBeDisabled();
    expect(state.rolePermissionUpdates).toEqual([]);

    await toggleWithKeyboard(inventoryManageRoles);
    await toggleWithKeyboard(inventoryManageUsers);
    await toggleWithKeyboard(generalManagerInventory);
    await expect(toast).toContainText("3 pending changes");
    await expect(alertToasts).toHaveCount(1);

    await toast.getByRole("button", { name: "Save changes" }).click();
    await expect.poll(() => state.rolePermissionUpdates).toHaveLength(2);
    await expect(toast).toHaveCount(0);
    await expect(saveRoles).toBeDisabled();
    await expect(inventoryManageRoles).toBeChecked();
    await expect(inventoryManageUsers).toBeChecked();
    await expect(generalManagerInventory).toBeChecked();

    await toggleWithKeyboard(inventoryManageRoles);
    await expect(toast).toContainText("1 pending change");
    await toast.getByRole("button", { name: "Dismiss" }).click();
    await expect(toast).toHaveCount(0);
    await expect(inventoryManageRoles).toBeChecked();
  });

  test("keeps the same pending toast actionable when saving fails", async ({ page }) => {
    const state = await stubRoleManagementApi(page);
    let failNextSave = true;
    await page.route("**/api/factory/users/roles/*/permissions", async (route) => {
      if (route.request().method() !== "PUT" || !failNextSave) {
        await route.fallback();
        return;
      }
      failNextSave = false;
      await new Promise((resolve) => setTimeout(resolve, 1_500));
      await fulfill(route, { message: "Permission changes could not be saved." }, 500);
    });
    await openRoleManagement(page);

    const rolePermission = page.getByRole("checkbox", {
      name: "Inventory Manager: Manage role permissions",
    });
    await rolePermission.check();
    const toast = page.getByTestId("role-permission-pending-changes");
    await expect(toast).toContainText("1 pending change");
    await toast.evaluate((element) => {
      element.dataset.pendingToastInstance = "stable";
    });

    const save = toast.getByRole("button", { name: "Save changes" });
    const dismiss = toast.getByRole("button", { name: "Dismiss" });
    await save.click();
    const saving = toast.getByRole("button", { name: "Saving changes\u2026" });
    await expect(saving).toBeDisabled({ timeout: 1_000 });
    await expect(saving).toHaveAttribute("aria-busy", "true");
    await expect(dismiss).toBeDisabled({ timeout: 1_000 });

    await expect(toast).toContainText("Permission changes could not be saved.");
    await expect(toast).toHaveAttribute("data-type", "error");
    await expect(toast).toHaveAttribute("data-pending-toast-instance", "stable");
    await expect(
      page.locator(".maharaja-notification-alert-toaster [data-sonner-toast]"),
    ).toHaveCount(1);
    await expect(rolePermission).toBeChecked();
    await expect(save).toBeEnabled();
    expect(state.rolePermissionUpdates).toEqual([]);

    await save.click();
    await expect.poll(() => state.rolePermissionUpdates).toHaveLength(1);
    await expect(toast).toHaveCount(0);
    await expect(rolePermission).toBeChecked();
  });

  test("updates role inheritance and direct user permissions", async ({ page }) => {
    const state = await stubRoleManagementApi(page);
    await openRoleManagement(page);

    const rolePermission = page.getByRole("checkbox", { name: "Inventory Manager: Manage role permissions" });
    await expect(rolePermission).not.toBeChecked();
    await rolePermission.click();
    const saveRoles = page.getByRole("button", { name: "Save role changes" });
    await expect(saveRoles).toBeEnabled();
    await saveRoles.click();
    await expect.poll(() => state.rolePermissionUpdates.length).toBe(1);
    expect(state.rolePermissionUpdates[0]).toMatchObject({ id: "role-inventory" });
    expect(state.rolePermissionUpdates[0]?.permissions).toContain("roles.manage");

    await page.getByRole("button", { name: "Edit permissions" }).first().click();
    const permissionPopover = page.getByRole("dialog", { name: "Permissions for Factory Administrator" });
    await expect(permissionPopover).toBeVisible();
    const inventoryPermission = permissionPopover.getByRole("checkbox", { name: /View inventory/ });
    await inventoryPermission.check();
    await permissionPopover.getByRole("button", { name: "Save permissions" }).click();
    await expect.poll(() => state.userPermissionUpdates.length).toBe(1);
    expect(state.userPermissionUpdates[0]?.permissions).toContain("inventory.read");
  });

  test("keeps all lifecycle actions visible and applies state-based enablement", async ({ page }) => {
    const state = await stubRoleManagementApi(page);
    await openRoleManagement(page);

    const activeRow = page.locator("tbody tr").filter({ hasText: "Factory Administrator" });
    const activeActions = activeRow.getByRole("group", { name: "Lifecycle actions for Factory Administrator" });
    const activate = activeActions.getByRole("button", { name: "Activate Factory Administrator", exact: true });
    const deactivate = activeActions.getByRole("button", { name: "Deactivate Factory Administrator", exact: true });
    const removeActive = activeActions.getByRole("button", { name: "Delete Factory Administrator", exact: true });
    const statusSwitch = page.getByTestId("user-status-user-1");

    await expect(activeActions.getByRole("button")).toHaveCount(4);
    await expect(activate).toBeDisabled();
    await expect(deactivate).toBeEnabled();
    await expect(removeActive).toBeDisabled();
    await expect(statusSwitch).toBeChecked();
    const listRequestsBeforeToggle = state.usersListRequests;

    await deactivate.click();
    let deactivateDialog = page.getByRole("alertdialog", { name: "Deactivate Factory Administrator?" });
    await expect(deactivateDialog).toBeVisible();
    await expect(statusSwitch).toBeChecked();
    expect(state.statusUpdates).toEqual([]);
    const deactivateCancel = deactivateDialog.getByRole("button", { name: "Cancel" });
    await expect(deactivateCancel).toBeFocused();
    await deactivateCancel.click();
    await expect(deactivateDialog).toHaveCount(0);
    await expect(deactivate).toBeFocused();
    await expect(statusSwitch).toBeChecked();
    expect(state.statusUpdates).toEqual([]);

    await deactivate.click();
    deactivateDialog = page.getByRole("alertdialog", { name: "Deactivate Factory Administrator?" });
    await expect(deactivateDialog).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(deactivateDialog).toHaveCount(0);
    await expect(deactivate).toBeFocused();
    expect(state.statusUpdates).toEqual([]);

    await deactivate.click();
    deactivateDialog = page.getByRole("alertdialog", { name: "Deactivate Factory Administrator?" });
    const confirmDeactivate = deactivateDialog.getByRole("button", { name: "Deactivate User" });
    await expect(deactivateDialog.getByText(/lose access to the Factory App immediately/)).toBeVisible();
    await confirmDeactivate.focus();
    await page.keyboard.press("Enter");
    const pendingDeactivate = deactivateDialog.getByRole("button", { name: "Deactivating user…" });
    await expect(pendingDeactivate).toHaveAttribute("aria-busy", "true");
    await expect(statusSwitch).not.toBeChecked({ timeout: 200 });
    await expect.poll(() => state.statusUpdates).toEqual([{ id: "user-1", isActive: false }]);
    await expect(deactivateDialog).toHaveCount(0);
    await expect(page.getByText("Factory Administrator was deactivated.", { exact: true })).toBeVisible();
    await expect(activate).toBeEnabled();

    await activate.click();
    await expect(statusSwitch).toBeChecked({ timeout: 200 });
    await expect.poll(() => state.statusUpdates).toEqual([
      { id: "user-1", isActive: false },
      { id: "user-1", isActive: true },
    ]);
    await expect(deactivate).toBeEnabled();

    const inactiveRow = page.locator("tbody tr").filter({ hasText: "Inactive Operator" });
    const inactiveActions = inactiveRow.getByRole("group", { name: "Lifecycle actions for Inactive Operator" });
    const activateInactive = inactiveActions.getByRole("button", { name: "Activate Inactive Operator", exact: true });
    const deactivateInactive = inactiveActions.getByRole("button", { name: "Deactivate Inactive Operator", exact: true });
    const deleteInactive = inactiveActions.getByRole("button", { name: "Delete Inactive Operator", exact: true });

    await expect(inactiveActions.getByRole("button")).toHaveCount(4);
    await expect(activateInactive).toBeEnabled();
    await expect(deactivateInactive).toBeDisabled();
    await expect(deleteInactive).toBeEnabled();
    await deleteInactive.click();
    let deleteDialog = page.getByRole("alertdialog", { name: "Delete Inactive Operator?" });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog.getByText(/cannot be undone/)).toBeVisible();
    expect(state.deletedUsers).toEqual([]);
    await expect(inactiveRow).toBeVisible();
    await deleteDialog.getByRole("button", { name: "Cancel" }).click();
    await expect(deleteDialog).toHaveCount(0);
    await expect(deleteInactive).toBeFocused();
    expect(state.deletedUsers).toEqual([]);
    await expect(inactiveRow).toBeVisible();

    await deleteInactive.click();
    deleteDialog = page.getByRole("alertdialog", { name: "Delete Inactive Operator?" });
    await deleteDialog.getByRole("button", { name: "Delete User" }).click();
    await expect(inactiveRow).toHaveCount(0);
    await expect.poll(() => state.deletedUsers).toEqual(["user-2"]);
    await expect(deleteDialog).toHaveCount(0);
    await expect(page.getByText("Inactive Operator was deleted.", { exact: true })).toBeVisible();
    expect(state.usersListRequests).toBe(listRequestsBeforeToggle);
  });

  test("places page and directory actions in their owning headers", async ({ page }) => {
    await stubRoleManagementApi(page);
    await openRoleManagement(page);

    const pageHeader = page.locator('[data-slot="page-header"]');
    await expect(pageHeader.getByRole("heading", { name: "Role Management" })).toBeVisible();
    await expect(pageHeader.getByRole("button", { name: "Create New User" })).toBeVisible();

    const directory = page.getByRole("region", { name: "User Directory" });
    const headerActions = directory.locator('[data-slot="card-header-controls"]');
    const search = headerActions.getByRole("searchbox", { name: "Search users by name, username, email, or role" });
    await expect(search).toBeVisible();
    await search.fill("Inactive Operator");
    await expect(directory.getByText("Inactive Operator", { exact: true })).toBeVisible();
    await expect(directory.getByText("Factory Administrator", { exact: true })).toHaveCount(0);
    await search.clear();
    await expect(directory.getByText("Factory Administrator", { exact: true })).toBeVisible();
  });

  test("localizes every permission and mirrors the permission editor in RTL", async ({ page, baseURL }) => {
    await preferArabic(page, baseURL ?? "http://localhost:3000");
    await stubRoleManagementApi(page);
    await page.goto("/dashboard/admin/roles");

    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: arCatalog["admin.roleManagementTitle"] })).toBeVisible();
    for (const permission of permissions) {
      const localizedName = arMessages[permissionTranslationKey(permission.code, "name")];
      const localizedDescription = arMessages[permissionTranslationKey(permission.code, "description")];
      await expect(page.getByText(localizedName, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(localizedDescription, { exact: true }).first()).toBeVisible();
      await expect(page.getByText(permission.name, { exact: true })).toHaveCount(0);
      await expect(page.getByText(permission.description, { exact: true })).toHaveCount(0);
    }
    await expect(page.locator("code")).toHaveCount(0);

    const rolePermissionName = arMessages[permissionTranslationKey("roles.manage", "name")];
    const rolePermission = page.getByRole("checkbox", {
      name: `Inventory Manager: ${rolePermissionName}`,
    });
    await rolePermission.focus();
    await page.keyboard.press("Space");
    const pendingToast = page.getByTestId("role-permission-pending-changes");
    await expect(pendingToast).toContainText(arCatalog["admin.pendingPermissionChange"]);
    await expect(pendingToast).toHaveAttribute("data-x-position", "left");
    await expect(pendingToast).toHaveCSS("direction", "rtl");
    await expect(pendingToast.locator('[data-slot="notification-actions"]')).toContainText(
      arCatalog["admin.saveChanges"],
    );
    await expect(
      pendingToast.locator("xpath=ancestor::section[@aria-live='polite']"),
    ).toHaveCount(1);
    await pendingToast.getByRole("button", { name: arCatalog["admin.dismiss"] }).click();
    await expect(pendingToast).toHaveCount(0);
    await expect(rolePermission).not.toBeChecked();

    const editorTrigger = page.getByRole("button", { name: arCatalog["admin.editPermissions"] }).first();
    await editorTrigger.click();
    const dialogName = arCatalog["admin.permissionsForUser"].replace("{name}", initialUsers[0].fullName);
    const editor = page.getByRole("dialog", { name: dialogName });
    await expect(editor).toBeVisible();
    await expect(editor).toHaveAttribute("dir", "rtl");
    await expect(editor.locator("code")).toHaveCount(0);

    const firstItem = editor.locator('[data-slot="permission-checklist-item"]').first();
    const checkbox = firstItem.getByRole("checkbox");
    const label = firstItem.locator('[data-slot="permission-checklist-label"]');
    const [checkboxBox, labelBox] = await Promise.all([checkbox.boundingBox(), label.boundingBox()]);
    expect(checkboxBox).not.toBeNull();
    expect(labelBox).not.toBeNull();
    expect(checkboxBox!.x).toBeGreaterThan(labelBox!.x);

    await checkbox.focus();
    await page.keyboard.press("Space");
    await expect(checkbox).not.toBeChecked();
    await page.keyboard.press("Escape");
    await expect(editor).toHaveCount(0);
    await expect(editorTrigger).toBeFocused();
  });

  test("keeps the Users column fixed while directory data scrolls in LTR and RTL", async ({ page }) => {
    await stubRoleManagementApi(page);
    await page.setViewportSize({ width: 768, height: 900 });
    await openRoleManagement(page);

    async function verifyStickyColumn(direction: "ltr" | "rtl") {
      const directory = page.locator('[data-slot="table-container"]')
        .filter({ has: page.getByText(initialUsers[0].fullName, { exact: true }) });
      await expect(directory).toHaveAttribute(
        "aria-label",
        direction === "rtl" ? arCatalog["admin.userDirectory"] : enCatalog["admin.userDirectory"],
      );
      const stickyHeader = directory.locator('th[data-sticky="start"]');
      const firstRow = directory.locator("tbody tr").first();
      const stickyCell = firstRow.locator('td[data-sticky="start"]');
      const roleCell = firstRow.locator("td").nth(1);
      await expect(stickyHeader).toBeVisible();
      await expect(stickyCell).toBeVisible();

      const [headerBefore, stickyBefore, roleBefore] = await Promise.all([
        stickyHeader.boundingBox(),
        stickyCell.boundingBox(),
        roleCell.boundingBox(),
      ]);
      await directory.evaluate((element, dir) => {
        const distance = Math.min(180, element.scrollWidth - element.clientWidth);
        element.scrollLeft = dir === "rtl" ? -distance : distance;
      }, direction);
      const [headerAfter, stickyAfter, roleAfter] = await Promise.all([
        stickyHeader.boundingBox(),
        stickyCell.boundingBox(),
        roleCell.boundingBox(),
      ]);

      for (const box of [headerBefore, stickyBefore, roleBefore, headerAfter, stickyAfter, roleAfter]) expect(box).not.toBeNull();
      expect(Math.abs(stickyAfter!.x - stickyBefore!.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(headerAfter!.x - headerBefore!.x)).toBeLessThanOrEqual(2);
      expect(Math.abs(roleAfter!.x - roleBefore!.x)).toBeGreaterThan(80);
      expect(Math.abs(stickyAfter!.x - headerAfter!.x)).toBeLessThanOrEqual(2);
    }

    await verifyStickyColumn("ltr");
    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "ar");
      document.cookie = "maharaja-language=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await verifyStickyColumn("rtl");
  });

  test("stays responsive and accessible in LTR and RTL", async ({ page }) => {
    await stubRoleManagementApi(page);
    await openRoleManagement(page);

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expectNoPageHorizontalOverflow(page);
    }

    await page.evaluate(() => {
      window.localStorage.setItem("maharaja-language", "ar");
      document.cookie = "maharaja-language=ar; path=/; max-age=31536000; samesite=lax";
    });
    await page.reload();
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: "إدارة الأدوار" })).toBeVisible();
    await expectNoPageHorizontalOverflow(page);

    await page.getByRole("button", { name: arCatalog["admin.createNewUser"] }).first().click();
    await expect(page.getByRole("dialog", { name: arCatalog["admin.createNewUser"] })).toBeVisible();
    await expectNoPageHorizontalOverflow(page);
    await page.keyboard.press("Escape");

    const inactiveRow = page.getByRole("row").filter({ hasText: initialUsers[1].fullName });
    const deleteLabel = arCatalog["admin.deleteUser"].replace("{name}", initialUsers[1].fullName);
    const deleteTrigger = inactiveRow.getByRole("button", { name: deleteLabel, exact: true });
    await deleteTrigger.click();
    const deleteTitle = arCatalog["admin.deleteUserDialogTitle"].replace("{name}", initialUsers[1].fullName);
    const deleteDialog = page.getByRole("alertdialog", { name: deleteTitle });
    await expect(deleteDialog).toBeVisible();
    await expect(deleteDialog).toHaveAttribute("dir", "rtl");
    await expect(deleteDialog.getByRole("button", { name: arCatalog["admin.cancel"] })).toBeFocused();
    await expect(deleteDialog.getByRole("button", { name: arCatalog["admin.confirmDeleteUser"] })).toBeVisible();
    await expectNoPageHorizontalOverflow(page);

    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
      includedImpacts: ["serious", "critical"],
      detailedReport: true,
      detailedReportOptions: { html: false },
    });
    await page.keyboard.press("Escape");
    await expect(deleteDialog).toHaveCount(0);
    await expect(deleteTrigger).toBeFocused();
  });
});
