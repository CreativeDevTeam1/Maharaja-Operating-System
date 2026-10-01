import { expect, test, type Page, type Route } from "@playwright/test";
import { checkA11y, injectAxe } from "axe-playwright";
import enCatalog from "../localization/en.json";
import arCatalog from "../localization/ar.json";

const initialEmployees = [
  {
    id: "employee-1",
    code: "EMP-001",
    nameEn: "Ahmed Hassan",
    nameAr: "أحمد حسن",
    phone: "+20 100 000 0000",
    email: "ahmed@maharaja.test",
    department: "inventory",
    jobTitle: "Inventory Supervisor",
    userId: null,
    status: "ACTIVE",
    hireDate: "2025-01-15",
  },
];

const initialShifts = [
  {
    id: "shift-day",
    code: "DAY",
    nameEn: "Day Shift",
    nameAr: "الوردية النهارية",
    startsAt: "09:00:00",
    endsAt: "17:00:00",
    graceMinutes: 10,
    lateAfterMinutes: 15,
    isActive: true,
  },
];

const initialAssignments = [
  {
    id: "assignment-1",
    employeeId: "employee-1",
    shiftId: "shift-day",
    effectiveFrom: "2025-01-15",
    effectiveTo: null,
  },
];

type EmployeePayload = Omit<typeof initialEmployees[number], "id" | "status" | "code"> & {
  code?: string | null;
};
type ShiftPayload = Omit<typeof initialShifts[number], "id" | "isActive">;
type AssignmentFixture = { id: string; employeeId: string; shiftId: string; effectiveFrom: string; effectiveTo?: string | null };

type HrStubState = {
  employeePosts: EmployeePayload[];
  shiftPosts: ShiftPayload[];
  assignmentPosts: Array<{ employeeId: string; shiftId: string; effectiveFrom: string; effectiveTo?: string | null }>;
  deactivationCalls: string[];
  employeeListRequests: number;
};

async function fulfill(route: Route, json: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(json) });
}

async function stubAuthenticatedSession(page: Page, baseURL: string) {
  const issuedAt = new Date().toISOString();
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: {
      id: "e2e-hr-admin",
      name: "HR Administrator",
      email: "hr.admin@maharaja.test",
      role: "factory_admin",
      permissions: ["users.read", "users.manage"],
    },
    tokens: { accessToken: "e2e_hr_token", tokenType: "Bearer", expiresAt },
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
  await page.route("**/api/identity/auth/me", (route) => fulfill(route, {
    id: session.user.id,
    username: session.user.name,
    roleId: "role-factory-admin",
    role: "FactoryAdmin",
    permissions: session.user.permissions,
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => fulfill(route, []));
}

async function stubHrApi(page: Page): Promise<HrStubState> {
  const state: HrStubState = {
    employeePosts: [],
    shiftPosts: [],
    assignmentPosts: [],
    deactivationCalls: [],
    employeeListRequests: 0,
  };
  let employees = [...initialEmployees];
  let shifts = [...initialShifts];
  let assignments: AssignmentFixture[] = [...initialAssignments];

  await page.route("**/api/factory/admin/**", async (route) => {
    const request = route.request();
    const { pathname } = new URL(request.url());
    const method = request.method();

    if (method === "GET" && pathname.endsWith("/employees")) {
      state.employeeListRequests += 1;
      return fulfill(route, employees);
    }
    if (method === "GET" && pathname.endsWith("/shifts")) return fulfill(route, shifts);
    if (method === "GET" && pathname.endsWith("/shift-assignments")) return fulfill(route, assignments);

    if (method === "POST" && pathname.endsWith("/shifts")) {
      const body = request.postDataJSON() as ShiftPayload;
      state.shiftPosts.push(body);
      const created = { ...body, id: `shift-created-${state.shiftPosts.length}`, isActive: true };
      shifts = [...shifts, created];
      return fulfill(route, created, 201);
    }

    if (method === "POST" && pathname.endsWith("/employees")) {
      const body = request.postDataJSON() as EmployeePayload;
      state.employeePosts.push(body);
      const created = {
        ...body,
        code: body.code ?? `EMP-${String(state.employeePosts.length + 1).padStart(3, "0")}`,
        id: `employee-created-${state.employeePosts.length}`,
        status: "ACTIVE",
      };
      employees = [...employees, created];
      return fulfill(route, created, 201);
    }

    if (method === "POST" && pathname.endsWith("/shift-assignments")) {
      const body = request.postDataJSON() as HrStubState["assignmentPosts"][number];
      state.assignmentPosts.push(body);
      const created = {
        ...body,
        id: `assignment-created-${state.assignmentPosts.length}`,
        effectiveTo: body.effectiveTo ?? null,
      };
      assignments = [...assignments, created];
      return fulfill(route, created, 201);
    }

    const deactivateMatch = pathname.match(/\/employees\/([^/]+)\/deactivate$/);
    if (method === "POST" && deactivateMatch) {
      const id = deactivateMatch[1] ?? "";
      state.deactivationCalls.push(id);
      employees = employees.map((employee) => employee.id === id ? { ...employee, status: "INACTIVE" } : employee);
      await new Promise((resolve) => setTimeout(resolve, 700));
      return fulfill(route, employees.find((employee) => employee.id === id));
    }

    return fulfill(route, { message: `Unhandled test route: ${method} ${pathname}` }, 500);
  });

  return state;
}

async function openHrAdministration(page: Page) {
  await page.goto("/dashboard/admin/hr");
  await expect(page.getByRole("heading", { name: enCatalog["admin.hrTitle"] })).toBeVisible();
}

async function preferArabic(page: Page, baseURL: string) {
  await page.context().addCookies([{ name: "maharaja-language", value: "ar", url: baseURL }]);
  await page.addInitScript(() => window.localStorage.setItem("maharaja-language", "ar"));
}

async function expectNoPageHorizontalOverflow(page: Page) {
  await expect.poll(() => page.evaluate(() => (
    Math.max(document.documentElement.scrollWidth, document.body.scrollWidth) - document.documentElement.clientWidth
  ))).toBeLessThanOrEqual(1);
}

test.describe("HR Administration", () => {
  test.describe.configure({ mode: "serial" });

  test.beforeEach(async ({ page, baseURL }) => {
    await stubAuthenticatedSession(page, baseURL ?? "http://localhost:3000");
  });

  test("places employee creation in the page header and no search in the Employees header", async ({ page }) => {
    await stubHrApi(page);
    await openHrAdministration(page);

    const pageHeader = page.locator('[data-slot="page-header"]');
    const managementCards = page.locator('[data-slot="card"][role="region"]');
    await expect(managementCards).toHaveCount(1);
    const employeesCard = managementCards.first();
    const employeesHeader = employeesCard.locator('[data-slot="card-header"]');
    await expect(employeesCard.getByRole("heading", { name: enCatalog["admin.employees"] })).toBeVisible();
    await expect(pageHeader.getByRole("button", { name: enCatalog["admin.createNewEmployee"] })).toBeVisible();
    // Table search bars were retired; the card header carries no searchbox.
    await expect(employeesHeader.getByRole("searchbox")).toHaveCount(0);
    await expect(employeesCard.getByRole("searchbox")).toHaveCount(0);
    await expect(employeesHeader.getByRole("button", { name: enCatalog["admin.createNewEmployee"] })).toHaveCount(0);
    await expect(employeesCard.getByRole("columnheader", { name: enCatalog["admin.status"] })).toHaveCount(0);
    await expect(page.getByText(enCatalog["admin.employeeCount"].replace("{count}", String(initialEmployees.length)), { exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: enCatalog["admin.createShift"] })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: enCatalog["admin.hrReferences"] })).toHaveCount(0);

    await page.setViewportSize({ width: 1440, height: 900 });
    const [titleBox, ctaBox] = await Promise.all([
      pageHeader.getByRole("heading", { name: enCatalog["admin.hrTitle"] }).boundingBox(),
      pageHeader.getByRole("button", { name: enCatalog["admin.createNewEmployee"] }).boundingBox(),
    ]);
    expect(titleBox).not.toBeNull();
    expect(ctaBox).not.toBeNull();
    expect(Math.abs(titleBox!.y - ctaBox!.y)).toBeLessThan(16);
    expect(ctaBox!.x).toBeGreaterThan(titleBox!.x);

    const columnWidths = await employeesCard.getByRole("columnheader").evaluateAll((headers) => (
      headers.map((header) => header.getBoundingClientRect().width)
    ));
    expect(columnWidths).toHaveLength(5);
    for (const width of columnWidths.slice(0, 4)) expect(width).toBeGreaterThan(175);
    expect(columnWidths[4]).toBeGreaterThanOrEqual(80);
  });

  test("creates an employee and new shift in one focus-managed Calendar workflow", async ({ page }) => {
    const state = await stubHrApi(page);
    await openHrAdministration(page);
    const employeeListRequestsBeforeCreate = state.employeeListRequests;

    const trigger = page.getByRole("button", { name: enCatalog["admin.createNewEmployee"] }).first();
    await trigger.focus();
    await trigger.press("Enter");
    let creation = page.getByRole("dialog", { name: enCatalog["admin.createNewEmployee"] });
    await expect(creation).toBeVisible();
    await expect(creation.getByRole("textbox", { name: enCatalog["admin.nameEn"] })).toBeFocused();
    await expect(creation.locator('input[type="date"]')).toHaveCount(0);
    const creationScroll = creation.locator('[data-slot="employee-creation-scroll"]');
    const scrollMetrics = await creationScroll.evaluate((element) => ({
      clientHeight: element.clientHeight,
      scrollHeight: element.scrollHeight,
      overflowY: getComputedStyle(element).overflowY,
    }));
    expect(scrollMetrics.overflowY).toBe("auto");
    expect(scrollMetrics.scrollHeight).toBeGreaterThan(scrollMetrics.clientHeight);
    await creationScroll.focus();
    await page.keyboard.press("End");
    await expect.poll(() => creationScroll.evaluate((element) => element.scrollTop)).toBeGreaterThan(0);
    await expect(creation.getByRole("button", { name: enCatalog["admin.createNewEmployee"] })).toBeInViewport();
    await page.keyboard.press("Escape");
    await expect(creation).toHaveCount(0);
    await expect(trigger).toBeFocused();

    await trigger.click();
    creation = page.getByRole("dialog", { name: enCatalog["admin.createNewEmployee"] });
    await creation.getByRole("textbox", { name: enCatalog["admin.nameEn"] }).fill("Mona Adel");
    await creation.getByRole("textbox", { name: enCatalog["admin.nameAr"] }).fill("منى عادل");
    await creation.getByRole("textbox", { name: enCatalog["admin.phone"] }).fill("+20 111 222 3333");
    await creation.getByRole("textbox", { name: enCatalog["admin.email"] }).fill("mona@maharaja.test");
    await creation.getByRole("combobox", { name: enCatalog["admin.department"] }).click();
    await page.getByRole("option", { name: enCatalog["admin.department.production"] }).click();
    await creation.getByRole("textbox", { name: enCatalog["admin.jobTitle"] }).fill("Production Planner");
    await expect(creation.getByText(enCatalog["admin.employmentStatus"], { exact: true })).toHaveCount(0);
    await expect(creation.getByText(enCatalog["admin.active"], { exact: true })).toHaveCount(0);

    const hireDate = creation.getByRole("button", { name: enCatalog["admin.hireDate"] });
    await hireDate.click();
    const calendar = page.getByRole("dialog", { name: enCatalog["admin.chooseHireDate"] });
    await expect(calendar.locator('[data-slot="calendar"]')).toBeVisible();
    const selectableDay = calendar.locator('button[data-day]:not([disabled])').first();
    await selectableDay.click();
    const selectedHireDate = (await hireDate.textContent())?.trim() ?? "";
    expect(selectedHireDate).toMatch(/^\d{4}-\d{2}-\d{2}$/);

    await creation.getByRole("radio", { name: new RegExp(enCatalog["admin.createNewShift"]) }).click();
    await creation.getByRole("textbox", { name: enCatalog["admin.shiftCode"] }).fill("EVE");
    await creation.getByRole("textbox", { name: enCatalog["admin.shiftNameEn"] }).fill("Evening Shift");
    await creation.getByRole("textbox", { name: enCatalog["admin.shiftNameAr"] }).fill("الوردية المسائية");
    await creation.getByLabel(enCatalog["admin.startsAt"]).fill("14:00");
    await creation.getByLabel(enCatalog["admin.endsAt"]).fill("22:00");
    await creation.getByRole("button", { name: enCatalog["admin.createNewEmployee"] }).click();

    await expect(creation).toHaveCount(0);
    await expect.poll(() => state.employeePosts.length).toBe(1);
    await expect.poll(() => state.shiftPosts.length).toBe(1);
    await expect.poll(() => state.assignmentPosts.length).toBe(1);
    expect(state.employeePosts[0]).toMatchObject({
      code: null,
      nameEn: "Mona Adel",
      nameAr: "منى عادل",
      email: "mona@maharaja.test",
      department: "production",
      jobTitle: "Production Planner",
      hireDate: selectedHireDate,
    });
    expect(state.employeePosts[0]).not.toHaveProperty("status");
    expect(state.shiftPosts[0]).toMatchObject({ code: "EVE", startsAt: "14:00:00", endsAt: "22:00:00" });
    expect(state.assignmentPosts[0]).toMatchObject({
      employeeId: "employee-created-1",
      shiftId: "shift-created-1",
      effectiveFrom: selectedHireDate,
      effectiveTo: null,
    });
    expect(state.employeeListRequests).toBe(employeeListRequestsBeforeCreate);
    const createdRow = page.getByRole("row").filter({ hasText: "Mona Adel" });
    await expect(createdRow).toContainText("Evening Shift");
  });

  test("requires confirmation and updates deactivation optimistically", async ({ page }) => {
    const state = await stubHrApi(page);
    await openHrAdministration(page);
    const listRequestsBeforeDeactivate = state.employeeListRequests;
    const employeeRow = page.locator('tbody [data-slot="table-row"]').filter({ hasText: "Ahmed Hassan" });
    const deactivate = employeeRow.getByRole("button", { name: enCatalog["admin.deactivateEmployee"].replace("{name}", "Ahmed Hassan") });

    await deactivate.click();
    let confirmation = page.getByRole("alertdialog");
    await expect(confirmation.getByRole("heading", { name: enCatalog["admin.deactivateEmployeeTitle"] })).toBeVisible();
    await expect(confirmation).toContainText(enCatalog["admin.deactivateEmployeeConsequence"]);
    await confirmation.getByRole("button", { name: enCatalog["admin.cancel"] }).click();
    await expect(confirmation).toHaveCount(0);
    await expect(deactivate).toBeFocused();
    expect(state.deactivationCalls).toEqual([]);

    await deactivate.click();
    confirmation = page.getByRole("alertdialog");
    await confirmation.getByRole("button", { name: enCatalog["admin.confirmDeactivate"] }).click();
    await expect(employeeRow.getByRole("button", { name: /Deactivate/ })).toHaveCount(0, { timeout: 500 });
    await expect(confirmation.getByRole("button", { name: enCatalog["admin.deactivatingEmployee"] })).toBeDisabled();
    await expect.poll(() => state.deactivationCalls).toEqual(["employee-1"]);
    await expect(confirmation).toHaveCount(0);
    expect(state.employeeListRequests).toBe(listRequestsBeforeDeactivate);
  });

  test("keeps the workflow responsive, localized, and accessible in RTL", async ({ page, baseURL }) => {
    await preferArabic(page, baseURL ?? "http://localhost:3000");
    await stubHrApi(page);
    await page.goto("/dashboard/admin/hr");
    await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
    await expect(page.getByRole("heading", { name: arCatalog["admin.hrTitle"] })).toBeVisible();
    await expect(page.locator('[data-slot="card"][role="region"]')).toHaveCount(1);

    for (const viewport of [
      { width: 360, height: 800 },
      { width: 768, height: 1024 },
      { width: 1440, height: 900 },
    ]) {
      await page.setViewportSize(viewport);
      await expectNoPageHorizontalOverflow(page);
    }

    const createTrigger = page.locator('[data-slot="page-header"]').getByRole("button", { name: arCatalog["admin.createNewEmployee"] });
    await createTrigger.click();
    const creation = page.getByRole("dialog", { name: arCatalog["admin.createNewEmployee"] });
    await expect(creation).toHaveAttribute("dir", "rtl");
    await expect(creation.getByRole("textbox", { name: arCatalog["admin.nameEn"] })).toBeFocused();
    await creation.getByRole("button", { name: arCatalog["admin.hireDate"] }).click();
    const calendar = page.getByRole("dialog", { name: arCatalog["admin.chooseHireDate"] });
    await expect(calendar).toHaveAttribute("dir", "rtl");
    await expect(calendar.locator('[data-slot="calendar"]')).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(calendar).toHaveCount(0);
    await page.keyboard.press("Escape");
    await expect(creation).toHaveCount(0);
    await expect(createTrigger).toBeFocused();

    const employeeRow = page.locator('tbody [data-slot="table-row"]').filter({ hasText: "أحمد حسن" });
    await employeeRow.getByRole("button", { name: arCatalog["admin.deactivateEmployee"].replace("{name}", "أحمد حسن") }).click();
    const confirmation = page.getByRole("alertdialog");
    await expect(confirmation).toHaveAttribute("dir", "rtl");
    await expect(confirmation.getByRole("button", { name: arCatalog["admin.cancel"], exact: true })).toBeVisible();
    await expect(confirmation.getByRole("button", { name: arCatalog["admin.confirmDeactivate"] })).toBeVisible();
    await confirmation.getByRole("button", { name: arCatalog["admin.cancel"], exact: true }).click();

    await injectAxe(page);
    await checkA11y(page, undefined, {
      axeOptions: {
        runOnly: { type: "tag", values: ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"] },
      },
      includedImpacts: ["serious", "critical"],
      detailedReport: true,
      detailedReportOptions: { html: false },
    });
  });
});
