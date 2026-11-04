import { expect, test, type Page } from "@playwright/test";
import { login, PASSWORD, unique } from "./helpers";

test.describe.configure({ mode: "serial" });

async function ensureDeliveryZone(page: Page) {
  const auth = await page.request.post("/api/real/identity/auth/login", {
    data: { username: "pos.admin", password: PASSWORD },
  });
  expect(auth.ok()).toBeTruthy();
  const { token } = await auth.json();
  const headers = { authorization: `Bearer ${token}` };
  const zones = await page.request.get("/api/real/pos/delivery-zones?isActive=true", { headers });
  expect(zones.ok()).toBeTruthy();
  if ((await zones.json()).length === 0) {
    const name = unique("Test Zone");
    const created = await page.request.post("/api/real/pos/delivery-zones", {
      headers: { ...headers, "idempotency-key": crypto.randomUUID() },
      data: { nameEn: name, nameAr: `${name} ع`, fee: 25, expectedDeliveryMinutes: 30 },
    });
    expect(created.ok(), await created.text()).toBeTruthy();
  }
}

async function adminSession(page: Page) {
  const auth = await page.request.post("/api/real/identity/auth/login", {
    data: { username: "pos.admin", password: PASSWORD },
  });
  expect(auth.ok()).toBeTruthy();
  const { token } = await auth.json();
  return { authorization: `Bearer ${token}` };
}

test("a takeaway order and its customer persist through the real API", async ({ page }) => {
  const customer = unique("E3 Customer");
  const phone = `010${Date.now().toString().slice(-8)}`;
  await login(page, "/preview/order?channel=takeaway", "pos.manager");

  await page.getByLabel("Customer phone").fill(phone);
  await page.getByLabel("Customer name").fill(customer);
  await page.locator('button[aria-label^="Add "]').first().click();
  const sizeDialog = page.getByRole("dialog");
  if (await sizeDialog.isVisible()) await sizeDialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page).toHaveURL(/\/preview\/check-payment$/);

  await page.goto("/preview/order?channel=takeaway");
  await page.getByRole("button", { name: "Find customer" }).click();
  await page.getByRole("dialog").getByLabel("Customer phone").fill(phone.slice(-6));
  await expect(page.getByRole("dialog").getByText(customer, { exact: true })).toBeVisible();
});

test("an offline order is saved locally and sent when the connection returns", async ({ page, context }) => {
  const customer = unique("Offline Customer");
  const phone = `012${Date.now().toString().slice(-8)}`;
  await login(page, "/preview/order?channel=takeaway", "pos.manager");

  await page.getByLabel("Customer phone").fill(phone);
  await page.getByLabel("Customer name").fill(customer);
  await page.locator('button[aria-label^="Add "]').first().click();
  const sizeDialog = page.getByRole("dialog");
  if (await sizeDialog.isVisible()) await sizeDialog.getByRole("button").filter({ hasText: "EGP" }).first().click();

  await context.setOffline(true);
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page.getByText(/saved offline and will send/i)).toBeVisible();
  await expect(page).toHaveURL(/\/preview\/order/);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem("maharaja_pos_offline_orders") ?? "[]").length)).toBe(1);

  await context.setOffline(false);
  await expect.poll(() => page.evaluate(() => localStorage.getItem("maharaja_pos_offline_orders"))).toBeNull();
  await page.goto("/preview/order?channel=takeaway");
  await page.getByRole("button", { name: "Find customer" }).click();
  await page.getByRole("dialog").getByLabel("Customer phone").fill(phone.slice(-6));
  await expect(page.getByRole("dialog").getByText(customer, { exact: true })).toBeVisible();
});

test("a delivery order shows and saves the selected zone fee", async ({ page }) => {
  const phone = `011${Date.now().toString().slice(-8)}`;
  await ensureDeliveryZone(page);
  await login(page, "/preview/order?channel=delivery", "pos.manager");

  await page.getByLabel("Customer phone").fill(phone);
  await page.getByLabel("Customer name").fill(unique("Delivery Customer"));
  await page.getByLabel("Delivery address").fill("12 Test Street");
  await page.getByLabel("Zone").click();
  await page.getByRole("option").first().click();
  await expect(page.getByText(/Delivery fee EGP/)).toBeVisible();

  await page.locator('button[aria-label^="Add "]').first().click();
  const sizeDialog = page.getByRole("dialog");
  if (await sizeDialog.isVisible()) await sizeDialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  await page.getByRole("button", { name: "Send order" }).click();
  await expect(page).toHaveURL(/\/preview\/check-payment$/);
});

test("an inactive item cannot be added to an order", async ({ page }) => {
  const headers = await adminSession(page);
  const categories = await page.request.get("/api/real/pos/menu/categories", { headers });
  expect(categories.ok()).toBeTruthy();
  const categoryId = (await categories.json()).find((category: { isActive: boolean }) => category.isActive).id;
  const name = unique("Sold out item");
  const created = await page.request.post("/api/real/pos/menu/items", {
    headers: { ...headers, "idempotency-key": crypto.randomUUID() },
    data: { categoryId, nameEn: name, nameAr: `${name} ع`, type: "Prepared", station: "Kitchen" },
  });
  expect(created.ok(), created.statusText()).toBeTruthy();
  const item = await created.json();
  const deactivated = await page.request.put(`/api/real/pos/menu/items/${item.id}`, {
    headers: { ...headers, "idempotency-key": crypto.randomUUID() },
    data: { categoryId, nameEn: name, nameAr: `${name} ع`, station: "Kitchen", isActive: false, taxRatePercent: item.taxRatePercent },
  });
  expect(deactivated.ok(), await deactivated.text()).toBeTruthy();

  await login(page, "/preview/order?channel=takeaway", "pos.manager");
  await expect(page.getByRole("button", { name: `Add ${name}` })).toHaveCount(0);
});
