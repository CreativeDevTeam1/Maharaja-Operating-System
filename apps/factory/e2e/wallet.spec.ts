import { expect, test, type Route } from "@playwright/test";

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

test("records a partial supplier payment from the factory Safe", async ({ page, baseURL }) => {
  const appUrl = baseURL ?? "http://localhost:3000";
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: { id: "gm-user", name: "General Manager", email: "gm@test.local", role: "general_manager", permissions: [] },
    tokens: { accessToken: "wallet-token", tokenType: "Bearer", expiresAt },
    issuedAt: new Date().toISOString(),
    expiresAt,
  };
  const payableId = "22222222-2222-4222-8222-222222222222";
  let balance = 9_876_543_210.5;
  let outstanding = 8_000;
  let settlementBody: { amount: number; note?: string } | null = null;

  await page.context().addCookies([{ name: "maharaja_auth_session", value: session.tokens.accessToken, url: appUrl }]);
  await page.addInitScript((value) => {
    const serialized = JSON.stringify(value);
    localStorage.setItem("maharaja_auth_session_payload", serialized);
    localStorage.setItem("maharaja_access_token", value.tokens.accessToken);
    sessionStorage.setItem("maharaja_auth_session_payload", serialized);
    sessionStorage.setItem("maharaja_access_token", value.tokens.accessToken);
  }, session);
  await page.route("**/api/identity/auth/me", (route) => json(route, {
    id: "gm-user", username: "gm", roleId: "role-gm", role: "GeneralManager", permissions: [], kitchenLocationId: null,
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => json(route, []));
  await page.route("**/api/factory/wallet**", async (route) => {
    const request = route.request();
    if (request.method() === "POST" && request.url().includes("/settlements")) {
      settlementBody = request.postDataJSON();
      balance -= settlementBody!.amount;
      outstanding -= settlementBody!.amount;
      return json(route, { id: "transaction-2" });
    }
    return json(route, {
      balance,
      totalOutstandingPayables: outstanding,
      overduePayablesCount: 0,
      cashPaidToday: 0,
      expensesToday: 0,
      payables: outstanding > 0 ? [{
        purchaseInvoiceLineId: payableId,
        purchaseInvoiceId: "invoice-1",
        invoiceNumber: "INV-001",
        supplierId: "supplier-1",
        supplierName: "Delta Fresh Poultry",
        skuId: "sku-1",
        skuCode: "001-CHICKEN",
        skuNameEn: "Chicken",
        skuNameAr: "فراخ",
        dueDate: "2026-09-20",
        originalAmount: 8_000,
        paidAmount: 8_000 - outstanding,
        outstandingAmount: outstanding,
        isOverdue: false,
      }] : [],
      transactions: [{
        id: "transaction-1",
        type: "Deposit",
        amount: 50_000,
        balanceEffect: 50_000,
        balanceAfter: 50_000,
        note: "Opening balance",
        createdByName: "General Manager",
        createdAtUtc: "2026-08-23T09:00:00Z",
        purchaseInvoiceLineId: null,
        supplierName: null,
        invoiceNumber: null,
        skuCode: null,
        skuNameEn: null,
        skuNameAr: null,
      }],
    });
  });

  await page.goto("/dashboard/general-manager/wallet");
  await expect(page.getByRole("heading", { name: "Factory Safe" })).toBeVisible();
  await expect(page.getByText("Delta Fresh Poultry")).toBeVisible();

  for (const viewport of [{ width: 360, height: 800 }, { width: 768, height: 900 }, { width: 1024, height: 900 }, { width: 1440, height: 900 }]) {
    await page.setViewportSize(viewport);
    const layout = await page.locator('[data-slot="kpi-card-value"]').evaluateAll((values) => values.map((value) => ({
      cardWidth: value.clientWidth,
      contentWidth: value.scrollWidth,
      lines: Math.round(value.getBoundingClientRect().height / Number.parseFloat(getComputedStyle(value).lineHeight)),
    })));
    expect(layout).toHaveLength(5);
    expect(layout.every(({ cardWidth, contentWidth, lines }) => contentWidth <= cardWidth + 1 && lines === 1)).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth + 1)).toBe(true);
  }

  await page.getByRole("button", { name: "Pay", exact: true }).click();
  await page.getByLabel("Amount").fill("3000");
  await page.getByLabel("Statement / note").fill("First part payment");
  await page.getByRole("button", { name: "Record payment" }).click();

  await expect.poll(() => settlementBody).toEqual({ amount: 3000, note: "First part payment" });
  await expect(page.getByLabel("Outstanding supplier dues").getByText("EGP 5,000", { exact: true })).toBeVisible();
});
