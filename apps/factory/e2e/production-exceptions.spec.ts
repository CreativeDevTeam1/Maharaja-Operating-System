import { expect, test, type Route } from "@playwright/test";

async function json(route: Route, body: unknown, status = 200) {
  await route.fulfill({ status, contentType: "application/json", body: JSON.stringify(body) });
}

test("lets the GM inspect and resolve a documented production exception", async ({ page, baseURL }) => {
  const appUrl = baseURL ?? "http://localhost:3000";
  const now = "2026-07-29T12:00:00.000Z";
  const expiresAt = new Date(Date.now() + 60 * 60 * 1000).toISOString();
  const batchId = "22222222-2222-4222-8222-222222222222";
  const session = {
    user: {
      id: "gm-user",
      name: "General Manager",
      email: "gm@maharaja.test",
      role: "general_manager",
      permissions: [],
    },
    tokens: { accessToken: "production_exception_token", tokenType: "Bearer", expiresAt },
    issuedAt: now,
    expiresAt,
  };
  let status = "AWAITING_GM_REVIEW";
  let reviewNotes: string | null = null;
  let reviewBody: unknown = null;

  await page.context().addCookies([{ name: "maharaja_auth_session", value: session.tokens.accessToken, url: appUrl }]);
  await page.addInitScript((value) => {
    const serialized = JSON.stringify(value);
    localStorage.setItem("maharaja_auth_session_payload", serialized);
    localStorage.setItem("maharaja_access_token", value.tokens.accessToken);
    sessionStorage.setItem("maharaja_auth_session_payload", serialized);
    sessionStorage.setItem("maharaja_access_token", value.tokens.accessToken);
  }, session);
  await page.route("**/api/factory/auth/me", (route) => json(route, {
    id: session.user.id,
    username: session.user.name,
    roleId: "role-gm",
    role: "GeneralManager",
    permissions: [],
    kitchenLocationId: null,
  }));
  await page.route("**/api/factory/notifications/recent**", (route) => json(route, []));
  await page.route("**/api/factory/users/directory**", (route) => json(route, []));
  await page.route("**/api/factory/production-batches/**", async (route) => {
    const request = route.request();
    const pathname = new URL(request.url()).pathname;

    if (pathname.endsWith("/exceptions")) {
      return json(route, [{
        batchId,
        recipeVersionId: "recipe-version-biryani",
        outputLocationId: "kitchen-main",
        startedAt: now,
        batchStatus: "FINALIZED",
        exceptionStatus: status,
        ingredientDeviationCount: 1,
        yieldDeviationCount: 1,
        explainedAt: now,
        explainedByUserId: "kitchen-manager",
        explanation: "Scale ticket confirms the measured shortfall.",
        evidenceAttachmentIds: ["evidence-1"],
        reviewedAt: status === "RESOLVED" ? now : null,
        reviewedByUserId: status === "RESOLVED" ? "gm-user" : null,
        reviewNotes,
      }]);
    }
    if (pathname.endsWith(`/${batchId}/deviations`)) {
      return json(route, [{
        id: "deviation-1",
        ingredientSkuId: "sku-chicken",
        ingredientSkuCode: "RAW-CHICKEN-001",
        ingredientNameEn: "Chicken Breast",
        ingredientNameAr: "صدور دجاج",
        expectedQtyG: 3000,
        actualQtyG: 2850,
        tolerancePercent: 3,
        variancePercent: 5,
        createdAt: now,
      }]);
    }
    if (pathname.endsWith(`/${batchId}/yield`)) {
      return json(route, [{
        stageName: "FREEZING",
        inputWeightG: 9200,
        outputWeightG: 8000,
        actualLossFactor: 0.1304,
        expectedLossFactor: 0.08,
        varianceFactor: 0.0504,
        isOutsideStandard: true,
      }]);
    }
    if (request.method() === "POST" && pathname.endsWith(`/${batchId}/review-deviations`)) {
      reviewBody = request.postDataJSON();
      status = "RESOLVED";
      reviewNotes = (reviewBody as { notes: string }).notes;
      return json(route, {});
    }
    return json(route, { message: `Unhandled route: ${request.method()} ${pathname}` }, 500);
  });

  await page.goto("/dashboard/production/exceptions");
  await expect(page.getByRole("heading", { name: "Yield & Discrepancy Exceptions" })).toBeVisible();
  await page.getByRole("button", { name: "Review exception" }).click();
  await expect(page.getByText("Chicken Breast")).toBeVisible();
  await expect(page.getByText("FREEZING", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Evidence 1" })).toBeVisible();

  const resolve = page.getByRole("button", { name: "Resolve", exact: true });
  await expect(resolve).toBeDisabled();
  await page.getByLabel("GM review note").fill("Evidence reviewed and discrepancy accepted.");
  await resolve.click();

  await expect.poll(() => reviewBody).toEqual({
    decision: "RESOLVE",
    notes: "Evidence reviewed and discrepancy accepted.",
  });
  await expect(page.getByText("Evidence reviewed and discrepancy accepted.")).toBeVisible();
});
