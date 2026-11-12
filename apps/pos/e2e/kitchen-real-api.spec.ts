import { expect, test, type Page } from "@playwright/test";
import { login, PASSWORD, menuItems } from "./helpers";

test.describe.configure({ mode: "serial" });

async function sendOrder(page: Page, itemCount: number) {
  const addButtons = menuItems(page);
  for (let index = 0; index < itemCount; index++) {
    await addButtons.nth(index).click();
    const dialog = page.getByRole("dialog");
    if (await dialog.isVisible()) await dialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  }
  await page.getByRole("button", { name: "Send order" }).click();
  await page.waitForURL("/preview/check-payment");
}

async function adminApi(page: Page) {
  const response = await page.request.post("/api/real/identity/auth/login", {
    data: { username: "pos.admin", password: PASSWORD },
  });
  expect(response.ok()).toBeTruthy();
  const { token } = await response.json();
  return { Authorization: `Bearer ${token}` };
}

const mutationHeaders = (headers: { Authorization: string }) => ({ ...headers, "Idempotency-Key": crypto.randomUUID() });

async function restoreSoldOutItems(page: Page, headers: { Authorization: string }) {
  const response = await page.request.get("/api/real/pos/menu/items", { headers });
  const items = await response.json();
  for (const item of items.filter((row: { isSoldOut: boolean }) => row.isSoldOut)) {
    const restored = await page.request.put(`/api/real/pos/menu/items/${item.id}/sold-out`, {
      headers: mutationHeaders(headers), data: { isSoldOut: false },
    });
    expect(restored.ok(), await restored.text()).toBeTruthy();
  }
}

test("printer setup and test print use the real API", async ({ page }) => {
  await login(page, "/preview/kitchen/printers", "pos.admin");
  await expect(page.getByRole("combobox")).toHaveCount(4);
  const testButtons = page.getByRole("button", { name: "Test print" });
  await expect(testButtons).toHaveCount(4);
  for (let index = 0; index < 4; index++) {
    await testButtons.nth(index).click();
    await expect(page.getByText(/Test page sent/)).toHaveCount(index + 1);
  }
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
});

test("sold-out state is shared by branch terminals", async ({ page, context }) => {
  const headers = await adminApi(page);
  await restoreSoldOutItems(page, headers);
  let soldOutId: string | undefined;
  const secondTerminal = await context.newPage();
  try {
    await login(page, "/preview/order?channel=takeaway", "pos.manager");
    await sendOrder(page, 2);
    await page.goto("/preview/kitchen/unavailable");
    const line = page.getByRole("listitem").filter({ has: page.getByRole("button", { name: "Can't make it" }) }).first();
    const itemName = (await line.locator("span").first().innerText()).replace(/^\d+×\s*/, "").trim();
    const itemsResponse = await page.request.get("/api/real/pos/menu/items", { headers });
    const items = await itemsResponse.json();
    soldOutId = items.find((item: { id: string; nameEn: string }) => item.nameEn === itemName)?.id;
    expect(soldOutId).toBeTruthy();

    await line.getByRole("button", { name: "Can't make it" }).click();
    const dialog = page.getByRole("dialog");
    await dialog.getByRole("button", { name: "Mark sold out" }).click();
    await dialog.getByRole("button", { name: "Confirm" }).click();
    await expect(page.getByText(/Done. Logged/)).toBeVisible();

    await secondTerminal.goto("/preview/kitchen/unavailable");
    await expect(secondTerminal.getByRole("button").filter({ hasText: itemName }).first()).toBeDisabled();
  } finally {
    if (soldOutId) {
      const restored = await page.request.put(`/api/real/pos/menu/items/${soldOutId}/sold-out`, {
        headers: mutationHeaders(headers), data: { isSoldOut: false },
      });
      expect(restored.ok(), await restored.text()).toBeTruthy();
    }
    await secondTerminal.close();
  }
});

test("the real queue, substitution approval and reprint permission flow work", async ({ page }) => {
  await login(page, "/preview/order?channel=takeaway", "pos.cashier");
  await sendOrder(page, 2);

  await page.goto("/preview/kitchen/tickets");
  await expect(page.getByText("Printed", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "Switch to Arabic" }).click();
  await expect(page.locator("html")).toHaveAttribute("dir", "rtl");
  await expect(page.getByText("تمت الطباعة", { exact: true }).first()).toBeVisible();
  await page.getByRole("button", { name: "التبديل إلى الإنجليزية", exact: true }).click();

  await page.goto("/preview/kitchen/unavailable");
  await page.getByRole("button", { name: "Can't make it" }).first().click();
  let dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Offer a substitute" }).click();
  await dialog.getByRole("combobox").click();
  await page.getByRole("option").first().click();
  await dialog.getByLabel("Manager username").fill("pos.manager");
  await dialog.getByLabel("Manager PIN").fill("1234");
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText(/Done. Logged/)).toBeVisible();

  await page.goto("/preview/kitchen/reprint");
  await expect(page.getByText(/can't reprint tickets/i)).toBeVisible();

  await page.getByRole("button", { name: /Sign out/ }).click();
  await login(page, "/preview/kitchen/reprint", "pos.manager");
  await page.getByRole("button", { name: "Reprint" }).first().click();
  await page.getByRole("dialog").getByRole("button", { name: "Reprint" }).click();
  await expect(page.getByText("COPY", { exact: true })).toBeVisible();
});

test("an offline printer queues a ticket and retry prints it after recovery", async ({ page }) => {
  const headers = await adminApi(page);
  await restoreSoldOutItems(page, headers);
  const response = await page.request.get("/api/real/pos/printers", { headers });
  const printers = await response.json();
  const printer = printers.find((row: { name: string }) => row.name === "Development Kitchen Printer");
  expect(printer).toBeTruthy();
  const setOnline = (isOnline: boolean) => page.request.put(`/api/real/pos/printers/${printer.id}`, {
    headers: mutationHeaders(headers),
    data: { name: printer.name, address: printer.address, isOnline, isActive: true },
  });

  try {
    const offline = await setOnline(false);
    expect(offline.ok(), await offline.text()).toBeTruthy();
    await login(page, "/preview/order?channel=takeaway", "pos.cashier");
    await sendOrder(page, 1);
    await page.goto("/preview/kitchen/tickets");
    const waitingRow = page.getByRole("row").filter({ hasText: "Waiting" }).first();
    await expect(waitingRow).toBeVisible();
    const ticket = await waitingRow.getByRole("cell").first().innerText();
    const jobRow = page.getByRole("row").filter({ hasText: ticket }).first();

    const online = await setOnline(true);
    expect(online.ok(), await online.text()).toBeTruthy();
    await jobRow.getByRole("button", { name: "Try again" }).click();
    await expect(jobRow.getByText("Printed", { exact: true })).toBeVisible();
  } finally {
    await setOnline(true);
  }
});

test("a ticket that keeps failing is called out and offers Retry, never Reprint", async ({ page }) => {
  const headers = await adminApi(page);
  await restoreSoldOutItems(page, headers);
  const printers = await (await page.request.get("/api/real/pos/printers", { headers })).json();
  const printer = printers.find((row: { name: string }) => row.name === "Development Kitchen Printer");
  const setOnline = (isOnline: boolean) => page.request.put(`/api/real/pos/printers/${printer.id}`, {
    headers: mutationHeaders(headers),
    data: { name: printer.name, address: printer.address, isOnline, isActive: true },
  });

  try {
    expect((await setOnline(false)).ok()).toBeTruthy();
    await login(page, "/preview/order?channel=takeaway", "pos.manager");
    await sendOrder(page, 1);
    await page.goto("/preview/kitchen/tickets");
    const row = page.getByRole("row").filter({ hasText: "Attempt 1 of 3" }).first();
    const ticket = (await row.getByRole("cell").first().innerText()).split(" Takeaway")[0].trim();
    const jobRow = page.getByRole("row").filter({ hasText: ticket });

    await jobRow.getByRole("button", { name: "Try again" }).click();
    await expect(jobRow.getByText("Attempt 2 of 3")).toBeVisible();
    await jobRow.getByRole("button", { name: "Try again" }).click();
    await expect(jobRow.getByText("Failed to print")).toBeVisible();
    await expect(page.getByText(`Ticket ${ticket} didn't print`)).toBeVisible();

    await page.goto("/preview/kitchen/reprint");
    const sent = page.getByRole("listitem").filter({ hasText: ticket });
    await expect(sent.getByRole("button", { name: "Try again" })).toBeVisible();
    await expect(sent.getByRole("button", { name: "Reprint" })).toHaveCount(0);

    expect((await setOnline(true)).ok()).toBeTruthy();
    await sent.getByRole("button", { name: "Try again" }).click();
    await expect(sent.getByRole("button", { name: "Reprint" })).toBeVisible();
  } finally {
    await setOnline(true);
  }
});

test("part of a line can be cancelled and the bill change is shown first", async ({ page }) => {
  await restoreSoldOutItems(page, await adminApi(page));
  await login(page, "/preview/order?channel=takeaway", "pos.manager");
  const add = menuItems(page).first();
  for (let times = 0; times < 2; times++) {
    await add.click();
    const dialog = page.getByRole("dialog");
    if (await dialog.isVisible()) await dialog.getByRole("button").filter({ hasText: "EGP" }).first().click();
  }
  await page.getByRole("button", { name: "Send order" }).click();
  await page.waitForURL("/preview/check-payment");

  await page.goto("/preview/kitchen/unavailable");
  const line = page.getByRole("listitem").filter({ hasText: "2×" }).first();
  await line.getByRole("button", { name: "Can't make it" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: "Fewer" }).click();
  await expect(dialog.getByText("1 of 2")).toBeVisible();
  await expect(dialog.getByText(/Bill change/)).toContainText("−");
  await dialog.getByRole("button", { name: /^Cancel/ }).first().click();
  await dialog.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText(/Done. Logged/)).toBeVisible();
  await expect(page.getByRole("listitem").filter({ hasText: "1×" }).first()).toBeVisible();
});
