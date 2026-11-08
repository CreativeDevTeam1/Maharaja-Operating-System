import { expect, request, test, type APIRequestContext, type Page } from "@playwright/test";
import { login, menuItems, PASSWORD, unique } from "./helpers";

// MOS-47 / MOS-51: the dine-in floor against the real API. Each test builds its own section and
// tables, and switches the section off afterwards, so the demo floor of the branch stays clean.

type Api = { get: (path: string) => Promise<any>; post: (path: string, data?: unknown) => Promise<any>; put: (path: string, data: unknown) => Promise<any> };

async function api(username: string): Promise<Api> {
  const ctx: APIRequestContext = await request.newContext({ baseURL: process.env.POS_E2E_BASE_URL ?? "http://localhost:3001" });
  const auth = await ctx.post("/api/real/identity/auth/login", { data: { username, password: PASSWORD } });
  expect(auth.ok()).toBeTruthy();
  const headers = { authorization: `Bearer ${(await auth.json()).token}` };
  const send = async (method: string, path: string, data?: unknown) => {
    const res = await ctx.fetch(`/api/real${path}`, { method, data, headers: method === "GET" ? headers : { ...headers, "idempotency-key": crypto.randomUUID() } });
    expect(res.ok(), `${method} ${path}: ${await res.text()}`).toBeTruthy();
    return res.json();
  };
  return { get: (p) => send("GET", p), post: (p, d = {}) => send("POST", p, d), put: (p, d) => send("PUT", p, d) };
}

let admin: Api;
let section: { id: string; nameEn: string };
let tables: Record<string, { id: string; number: string }>;

/** A free section with tables A (4 seats), B (2) and C (6), numbered uniquely for this test. */
test.beforeEach(async () => {
  admin = await api("pos.admin");
  const name = unique("E2E");
  section = await admin.post("/pos/table-sections", { nameEn: name, nameAr: `${name} ع`, sortOrder: 0 });
  const tag = name.split(" ")[1];
  tables = {};
  for (const [key, seats, x] of [["A", 4, 0], ["B", 2, 4], ["C", 6, 7]] as const) {
    tables[key] = await admin.post("/pos/tables", { sectionId: section.id, number: `${key}-${tag}`, seats, positionX: x, positionY: 2 });
  }
});

test.afterEach(async () => {
  await admin.put(`/pos/table-sections/${section.id}`, { nameEn: section.nameEn, nameAr: `${section.nameEn} ع`, sortOrder: 0, isActive: false });
});

const tableButton = (page: Page, key: string) => page.getByRole("button", { name: new RegExp(`^Table ${tables[key].number},`) });

async function openFloor(page: Page, user = "pos.cashier") {
  await login(page, "/preview/tables", user);
}

/** Opens a table through the API and sends items to it, as another terminal would. */
async function checkWithItems(key: string, user = admin) {
  const check = await user.post(`/pos/tables/${tables[key].id}/open`);
  const menu = await user.get("/pos/menu/items");
  for (const item of menu.filter((i: any) => i.isActive)) {
    for (const size of item.sizes.filter((s: any) => s.isActive)) {
      const added = await user.post(`/pos/orders/${check.id}/lines`, { lines: [{ itemId: item.id, sizeId: size.id, quantity: 3 }] }).catch(() => null);
      if (added) return added;
    }
  }
  throw new Error("no dine-in priced item on the menu");
}

test("T-E5-FE-01: open a table, send, then add more; new items show apart from sent ones", async ({ page }) => {
  await openFloor(page);
  await tableButton(page, "A").click();
  await page.getByRole("button", { name: `Open New Order — Table ${tables.A.number}` }).click();
  await expect(page).toHaveURL(/\/preview\/order\?order=/);

  await menuItems(page).first().click();
  const sizes = page.getByRole("dialog");
  if (await sizes.isVisible()) await sizes.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page).toHaveURL(/\/preview\/tables$/);

  await expect(tableButton(page, "A")).toHaveAttribute("data-status", "Open");
  await tableButton(page, "A").click();
  await page.getByRole("link", { name: "Open Check →" }).click();
  const sent = page.getByTestId("sent-lines").first();
  await expect(sent).toContainText("Already sent to the kitchen");
  await expect(sent).toContainText("Sent");
  await menuItems(page).first().click();
  if (await sizes.isVisible()) await sizes.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await expect(sent).toContainText("New items");
  await expect(page.getByText("Already on the check").first()).toBeVisible();
});

test("T-E5-FE-02: the map changes colour on its own when another terminal opens and prints a table", async ({ page }) => {
  await openFloor(page);
  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Free");
  const check = await checkWithItems("B");
  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Open", { timeout: 12_000 });
  await admin.post(`/pos/orders/${check.id}/print-check`);
  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Printed", { timeout: 12_000 });
});

test("T-E5-FE-05 and UX-02: transfer lists only free tables and takes 3 taps", async ({ page }) => {
  await checkWithItems("A");
  await checkWithItems("C");
  await openFloor(page);
  await tableButton(page, "A").click();

  await page.getByRole("button", { name: "Transfer Table" }).click(); // tap 1
  // only free tables can be picked: not the one with a check, not the one the check is on
  await expect(tableButton(page, "B")).toBeEnabled();
  await expect(tableButton(page, "C")).toBeDisabled();
  await expect(tableButton(page, "A")).toBeDisabled();

  await tableButton(page, "B").click(); // tap 2
  await page.getByRole("button", { name: "Move here" }).click(); // tap 3
  await expect(page.getByText(new RegExp(`moved to table ${tables.B.number}`))).toBeVisible();
  await expect(tableButton(page, "A")).toHaveAttribute("data-status", "Free");
  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Open");
});

test("T-E5-FE-04: a waiter has no handover; a manager sees both waiters before confirming", async ({ page }) => {
  await checkWithItems("A", await api("pos.cashier"));
  await openFloor(page, "pos.cashier");
  await tableButton(page, "A").click();
  await expect(page.locator("[data-check]")).toBeVisible();
  await expect(page.getByRole("button", { name: "Hand over to another waiter" })).toHaveCount(0);

  await page.getByRole("button", { name: "Sign out" }).click();
  await openFloor(page, "pos.manager");
  await tableButton(page, "A").click();
  await page.getByRole("button", { name: "Hand over to another waiter" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Current waiter")).toBeVisible();
  const before = await dialog.locator("p.font-semibold").first().textContent();
  await dialog.getByRole("button", { name: "Mona Kamal" }).click();
  await expect(dialog.getByText("Mona Kamal").last()).toBeVisible();
  await dialog.getByRole("button", { name: "Hand over", exact: true }).click();
  await expect(page.locator("#table-panel [data-check]").getByText("Mona Kamal", { exact: true })).toBeVisible();
  expect(before).not.toBe("Mona Kamal");
});

test("T-E5-FE-03: dragging an item to a new check updates both totals at once, and Save splits on the server", async ({ page }) => {
  const check = await checkWithItems("C");
  await openFloor(page);
  await tableButton(page, "C").click();
  await page.getByRole("button", { name: "Split or merge checks" }).click();
  const dialog = page.getByRole("dialog");
  const original = dialog.getByRole("region", { name: `Check #${check.number}` });
  const before = await original.getByTestId("items-total").textContent();

  const item = original.getByRole("button", { name: /3×/ });
  const from = (await item.boundingBox())!;
  const to = (await dialog.locator('[data-drop="new"]').boundingBox())!;
  await page.mouse.move(from.x + 20, from.y + from.height / 2);
  await page.mouse.down();
  await page.mouse.move(to.x + to.width / 2, to.y + to.height / 2, { steps: 8 });
  await page.mouse.up();

  const added = dialog.getByRole("region", { name: "New check 1" });
  await expect(original.getByRole("button", { name: /2×/ })).toBeVisible();
  await expect(added.getByRole("button", { name: /1×/ })).toBeVisible();
  await expect(original.getByTestId("items-total")).not.toHaveText(before!);
  await dialog.getByRole("button", { name: "Save 2 checks" }).click();

  await expect(page.locator("[data-check]")).toHaveCount(2);
  const map = await admin.get("/pos/tables");
  const row = map.tables.find((x: any) => x.id === tables.C.id);
  expect(row.checks).toHaveLength(2);
  expect(row.checks.reduce((s: number, c: any) => s + Math.round(c.total * 100), 0)).toBe(Math.round(check.total * 100));
});

test("split by amount: the parts add up to the check total", async ({ page }) => {
  const check = await checkWithItems("A");
  await openFloor(page);
  await tableButton(page, "A").click();
  await page.getByRole("button", { name: "Split or merge checks" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "3 ways" }).click();
  await expect(page.getByText(/^Bill split:/)).toBeVisible();
  const saved = await admin.get(`/pos/orders/${check.id}`);
  expect(saved.checkParts).toHaveLength(3);
  expect(saved.checkParts.reduce((s: number, p: any) => s + Math.round(p.amount * 100), 0)).toBe(Math.round(saved.total * 100));
});

test("merge another table's check: totals add up and the other table is freed", async ({ page }) => {
  const a = await checkWithItems("A");
  const b = await checkWithItems("B");
  await openFloor(page);
  await tableButton(page, "A").click();
  await page.getByRole("button", { name: "Split or merge checks" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: new RegExp(`Table ${tables.B.number} · #${b.number}`) }).click();
  await dialog.getByRole("region", { name: `Check #${b.number}` }).getByRole("button", { name: `Merge into Check #${a.number}` }).click();
  await dialog.getByRole("button", { name: "Save 1 checks" }).click();

  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Free");
  const merged = await admin.get(`/pos/orders/${a.id}`);
  expect(merged.lines.reduce((s: number, l: any) => s + l.quantity, 0)).toBe(6);
});

test("T-E5-UX-03 and lock: printing locks the check, the order screen refuses items, a manager reprints a copy", async ({ page }) => {
  const check = await checkWithItems("A");
  await openFloor(page, "pos.manager");
  await tableButton(page, "A").click();
  await page.getByRole("button", { name: "Print check" }).click();
  await page.getByRole("button", { name: "Print and lock" }).click();

  const card = page.locator(`[data-check="${check.number}"]`);
  await expect(card.getByText("Guest check printed. Order locked.")).toBeVisible();
  await expect(card.getByLabel("Locked")).toBeVisible();
  await expect(card.getByRole("link", { name: "Open Check →" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Split or merge checks" })).toBeDisabled();
  await expect(card.getByRole("button", { name: "Transfer Table" })).toBeVisible(); // a printed check may still move

  await card.getByRole("button", { name: "Reprint" }).click();
  await expect(page.getByText(/copy 1 sent to the printer, marked COPY/)).toBeVisible();

  await page.goto(`/preview/order?order=${check.id}`);
  await expect(page.getByText(`Check #${check.number} is printed, so it takes no new items.`)).toBeVisible();
});

test("a waiter cannot reprint the guest check", async ({ page }) => {
  const check = await checkWithItems("A");
  await admin.post(`/pos/orders/${check.id}/print-check`);
  await openFloor(page, "pos.cashier");
  await tableButton(page, "A").click();
  await expect(page.locator(`[data-check="${check.number}"]`).getByText("Guest check printed. Order locked.")).toBeVisible();
  await expect(page.getByRole("button", { name: "Reprint" })).toHaveCount(0);
});

test("Arabic is right to left", async ({ page }) => {
  await openFloor(page);
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByRole("heading", { name: "اختر طاولة" })).toBeVisible();
  await expect(page.getByRole("button", { name: new RegExp(`^طاولة ${tables.A.number}،`) })).toHaveAttribute("data-status", "Free");
});

test("merging ticked tables combines their checks and frees the others", async ({ page }) => {
  const a = await checkWithItems("A");
  await checkWithItems("B");
  await openFloor(page);
  await page.getByRole("checkbox", { name: `Select table ${tables.A.number} for merge` }).click();
  await page.getByRole("checkbox", { name: `Select table ${tables.B.number} for merge` }).click();
  await page.getByRole("button", { name: "Merge Tables" }).click();
  await expect(tableButton(page, "B")).toHaveAttribute("data-status", "Free");
  const merged = await admin.get(`/pos/orders/${a.id}`);
  expect(merged.lines.reduce((s: number, l: any) => s + l.quantity, 0)).toBe(6);
});

test("states: loading, error, offline and the manager's empty floor", async ({ page }) => {
  await login(page, "/preview", "pos.admin");
  // a slow server: the skeleton shows until the floor arrives
  await page.route("**/api/real/pos/tables", (route) => setTimeout(() => route.continue().catch(() => undefined), 3_000));
  await page.goto("/preview/tables");
  await expect(page.locator('[aria-busy="true"]')).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.route("**/api/real/pos/tables", (route) => route.fulfill({ status: 500, json: { message: "boom", code: "SERVER_ERROR" } }));
  await page.reload();
  await expect(page.getByText("We couldn't load the tables")).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.route("**/api/real/pos/tables", (route) => route.abort("internetdisconnected"));
  await page.reload();
  await expect(page.getByText("No connection to the branch server")).toBeVisible();

  await page.unrouteAll({ behavior: "ignoreErrors" });
  await page.route("**/api/real/pos/tables", (route) => route.fulfill({ json: { sections: [], tables: [] } }));
  await page.reload();
  await expect(page.getByText("No tables set up yet")).toBeVisible();
  await page.getByRole("button", { name: "Table setup" }).click();
  await expect(page.getByRole("heading", { name: "Table setup" })).toBeVisible();
});

test("no permission: a user without dine-in access gets the no-access state", async ({ page }) => {
  await login(page, "/preview", "pos.cashier");
  // the session's permissions come from sign-in; drop order creation to see the guard
  await page.evaluate(() => {
    for (const store of [sessionStorage, localStorage]) {
      for (const key of Object.keys(store)) {
        const raw = store.getItem(key);
        if (raw?.includes("order.create")) store.setItem(key, raw.replaceAll('"order.create"', '"order.none"'));
      }
    }
  });
  await page.goto("/preview/tables");
  await expect(page.getByText("You don't have access to this screen")).toBeVisible();
});

test("transfer warns that the checks split from this one move with it", async ({ page }) => {
  const check = await checkWithItems("A");
  await admin.post(`/pos/orders/${check.id}/split`, { lines: [{ lineId: check.lines[0].id, quantity: 1 }] });
  await openFloor(page);
  await tableButton(page, "A").click();
  await page.locator(`[data-check="${check.number}"]`).getByRole("button", { name: "Transfer Table" }).click();
  await expect(page.getByText("Its 1 split checks move with it.")).toBeVisible();
});
