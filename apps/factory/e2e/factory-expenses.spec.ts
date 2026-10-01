import { expect, test, type Route } from "@playwright/test";

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

test("GM records and cancels a factory expense", async ({ page, baseURL }) => {
  const appUrl = baseURL ?? "http://localhost:3000";
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const session = {
    user: { id: "gm-user", name: "General Manager", email: "gm@test.local", role: "general_manager", permissions: [] },
    tokens: { accessToken: "expense-token", tokenType: "Bearer", expiresAt },
    issuedAt: new Date().toISOString(), expiresAt,
  };
  let rows: Record<string, unknown>[] = [];
  let createBody: Record<string, unknown> | null = null;
  let cancelBody: Record<string, unknown> | null = null;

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
  await page.route("**/api/factory/factory-expenses**", async (route) => {
    const request = route.request();
    const path = new URL(request.url()).pathname;
    if (request.method() === "POST" && path.endsWith("/cancel")) {
      cancelBody = request.postDataJSON();
      rows = rows.map((row) => row.id === "expense-1" ? {
        ...row, status: "Cancelled", cancellationReason: cancelBody!.reason,
      } : row);
      return json(route, rows[0]);
    }
    if (request.method() === "POST") {
      createBody = request.postDataJSON();
      rows = [{
        id: "expense-1", expenseNumber: "EXP-20260823-001", ...createBody,
        status: "Recorded", cancellationReason: null, createdByUserId: "gm-user",
        createdByName: "General Manager", createdAtUtc: "2026-08-23T10:00:00Z",
        cancelledByUserId: null, cancelledAtUtc: null,
      }];
      return json(route, rows[0]);
    }
    return json(route, rows);
  });

  await page.goto("/dashboard/general-manager/expenses");
  await expect(page.getByRole("heading", { name: "Factory Expenses" })).toBeVisible();
  await page.getByRole("button", { name: "Record expense" }).click();
  await page.getByLabel("Amount").fill("3500");
  await page.getByLabel("Payee").fill("Nile Maintenance");
  await page.getByLabel("Description").fill("Repair cutting machine");
  await page.getByRole("button", { name: "Record and pay" }).click();

  await expect.poll(() => createBody).toMatchObject({
    category: "Maintenance", description: "Repair cutting machine", payee: "Nile Maintenance", amount: 3500,
  });
  await expect(page.getByText("EXP-20260823-001")).toBeVisible();
  await page.getByRole("button", { name: "Cancel", exact: true }).click();
  await page.getByLabel("Cancellation reason").fill("Entered twice by mistake");
  await page.getByRole("button", { name: "Cancel and reverse" }).click();
  await expect.poll(() => cancelBody).toEqual({ reason: "Entered twice by mistake" });

  await page.getByLabel("Status").click();
  await page.getByRole("option", { name: "All statuses" }).click();
  await expect(page.getByText("Entered twice by mistake")).toBeVisible();
});
