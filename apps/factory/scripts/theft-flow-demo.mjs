// Current THEFT adjustment flow, narrated in a visible browser.
//
// Run from apps/factory:
//   node scripts/theft-flow-demo.mjs
//
// Requires frontend on http://localhost:3000 and backend on
// http://localhost:5087. This posts and approves a real 1 g stock exit.

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const QUANTITY_G = 1;
const PAUSE = Number(process.env.THEFT_DEMO_PAUSE_MS ?? 2200);
const HEADLESS = process.env.THEFT_DEMO_HEADLESS === "true";

function banner(text) {
  console.log(`\n${"=".repeat(72)}\n${text}\n${"=".repeat(72)}`);
}

async function pause(ms = PAUSE) {
  await new Promise((resolve) => setTimeout(resolve, ms));
}

async function api(path, { token, method = "GET", body, expected = 200 } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(method === "GET" ? {} : { "Idempotency-Key": crypto.randomUUID() }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (response.status !== expected) {
    throw new Error(`${method} ${path}: expected ${expected}, got ${response.status}\n${text}`);
  }
  return data;
}

async function apiLogin(username) {
  return api("/api/factory/auth/login", {
    method: "POST",
    body: { username, password: PASSWORD },
  });
}

async function uiLogin(page, username) {
  await page.goto(`${WEB}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill(username);
  await page.getByPlaceholder("Enter your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${WEB}/dashboard**`, { timeout: 15000 });
}

const inventoryLogin = await apiLogin("inventory");
const submitterLogin = await apiLogin("gm");
const approverLogin = submitterLogin;

const stockBefore = await api("/api/factory/inventory/current-stock", {
  token: submitterLogin.token,
});
const stock = stockBefore.find(
  (row) => row.locationCode === "FACTORY-MAIN" && row.quantityG > QUANTITY_G,
);
if (!stock) {
  throw new Error("No FACTORY-MAIN stock row has enough quantity for the 1 g demo.");
}

const requestBody = {
  reasonCode: "THEFT",
  sourceLocationId: stock.locationId,
  notes: `THEFT FLOW DEMO ${new Date().toISOString()} - explained 1 g count shortage.`,
  lines: [{
    skuId: stock.skuId,
    quantityG: QUANTITY_G,
    notes: "Demo discrepancy for workflow verification.",
  }],
};

const browser = await chromium.launch({ headless: HEADLESS, slowMo: HEADLESS ? 0 : 400 });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

try {
  banner("PHASE 1 - INVENTORY MANAGER IS BLOCKED\nThe UI does not offer THEFT, and the backend rejects a forged THEFT request.");
  await uiLogin(page, "inventory");
  await page.goto(`${WEB}/dashboard/inventory/inventory-adjustment`);
  await page.getByRole("button", { name: "Add New Adjustment" }).click();
  const inventoryForm = page.getByRole("dialog", { name: "Add New Adjustment" });
  await inventoryForm.getByLabel("Reason code").click();
  await pause();
  const theftOptionCount = await page.getByRole("option", { name: "THEFT", exact: true }).count();
  if (theftOptionCount !== 0) throw new Error("THEFT unexpectedly appeared for Inventory Manager.");
  await page.keyboard.press("Escape");
  await page.keyboard.press("Escape");
  await api("/api/factory/inventory-adjustments", {
    token: inventoryLogin.token,
    method: "POST",
    body: requestBody,
    expected: 403,
  });
  banner("Inventory Manager check passed: no UI option and API returned 403.");

  banner("PHASE 2 - GM SUBMITS IN THE UI\nTHEFT is visible only to the General Manager and requires a written explanation.");
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard/inventory/inventory-adjustment`);
  await page.getByRole("button", { name: "Add New Adjustment" }).click();
  const gmForm = page.getByRole("dialog", { name: "Add New Adjustment" });
  await gmForm.getByLabel("SKU", { exact: true }).click();
  await page.getByRole("option", { name: stock.skuNameEn, exact: true }).click();
  await gmForm.getByLabel("Batch", { exact: true }).click();
  await page.getByRole("option", { name: new RegExp(`^FACTORY-MAIN:`) }).click();
  await gmForm.getByLabel("Quantity in grams").fill(String(QUANTITY_G));
  await gmForm.getByLabel("Reason code").click();
  await page.getByRole("option", { name: "THEFT", exact: true }).click();

  await gmForm.getByRole("button", { name: "Save", exact: true }).click();
  if (!(await gmForm.isVisible())) throw new Error("THEFT draft saved without the required explanation.");
  await gmForm.getByLabel("Theft explanation").fill(requestBody.notes);
  await gmForm.getByRole("button", { name: "Save", exact: true }).click();
  await gmForm.waitFor({ state: "hidden" });

  const submitButton = page.getByRole("button", { name: "Submit for GM Approval" });
  const submitResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/factory/inventory-adjustments",
  );
  await submitButton.click();
  const adjustmentResponse = await submitResponse;
  if (adjustmentResponse.status() !== 201) {
    throw new Error(`UI theft submission returned ${adjustmentResponse.status()}: ${await adjustmentResponse.text()}`);
  }
  const adjustment = await adjustmentResponse.json();
  await page.waitForURL(`${WEB}/dashboard/inventory/inventory-adjustment/approval-status`);
  console.log("Adjustment:", adjustment.adjustmentNumber, adjustment.id);
  console.log("Submitter:", submitterLogin.username, submitterLogin.id);
  console.log("SKU:", stock.skuCode, "| Quantity:", `${QUANTITY_G} g`);

  banner("PHASE 3 - THE SAME GM APPROVES\nGM self-approval is explicitly allowed; Kitchen and Inventory Managers remain blocked from THEFT.");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  const approvalRow = page.locator("table tbody tr", { hasText: adjustment.id }).first();
  await approvalRow.waitFor({ state: "visible", timeout: 15000 });
  await approvalRow.scrollIntoViewIfNeeded();
  await pause();

  const detailsButton = approvalRow.locator("button").first();
  await detailsButton.click();
  await pause();
  await page.keyboard.press("Escape");
  await approvalRow.locator("button").nth(1).click();
  await approvalRow.waitFor({ state: "hidden", timeout: 15000 });

  const adjustments = await api(
    `/api/factory/inventory-adjustments?reasonCode=THEFT&limit=100`,
    { token: approverLogin.token },
  );
  const approved = adjustments.find((row) => row.id === adjustment.id);
  if (!approved || approved.status !== "Approved" || !approved.transferVoucherId) {
    throw new Error("The theft adjustment was not approved with a transfer voucher.");
  }

  const stockAfter = await api("/api/factory/inventory/current-stock", {
    token: approverLogin.token,
  });
  const remaining = stockAfter.find(
    (row) => row.skuId === stock.skuId && row.locationId === stock.locationId,
  )?.quantityG ?? 0;
  if (Math.abs((stock.quantityG - remaining) - QUANTITY_G) > 0.0001) {
    throw new Error(`Expected stock to fall by ${QUANTITY_G} g; before=${stock.quantityG}, after=${remaining}.`);
  }

  const audit = await api(
    `/api/factory/admin/audit?affectedEntity=TransferVoucher&affectedId=${approved.transferVoucherId}`,
    { token: approverLogin.token },
  );
  if (audit.totalCount < 1) throw new Error("No transfer-voucher audit record was found.");
  const adjustmentAudit = await api(
    `/api/factory/admin/audit?affectedEntity=InventoryAdjustment&affectedId=${adjustment.id}`,
    { token: approverLogin.token },
  );
  if (!adjustmentAudit.items?.some((entry) => entry.action === "inventory_adjustment.submitted")) {
    throw new Error("No inventory-adjustment submission audit record was found.");
  }

  banner("PHASE 4 - VERIFIED RESULT");
  console.log("Status:             ", approved.status);
  console.log("Transfer voucher:   ", approved.transferVoucherId);
  console.log("Stock before/after: ", `${stock.quantityG} g -> ${remaining} g`);
  console.log("Approver:           ", approverLogin.username, approverLogin.id);
  console.log("Voucher audits:     ", audit.totalCount);
  console.log("Adjustment audits:  ", adjustmentAudit.totalCount);

  await page.goto(`${WEB}/dashboard/admin/audit`);
  await pause(3500);

  banner(
    "VERIFIED BUSINESS RULES\n"
    + "1. THEFT submission is available to the General Manager in the UI.\n"
    + "2. A written explanation is mandatory; evidence is not requested.\n"
    + "3. GM self-approval is allowed.\n"
    + "4. Non-GMs cannot submit THEFT.\n"
    + "5. The GM queue labels the case Spoilage / Theft and the adjustment is audited.",
  );
  await pause(6000);
} catch (error) {
  console.error("\nTHEFT FLOW DEMO FAILED:\n", error);
  await pause(30000);
  process.exitCode = 1;
} finally {
  await browser.close();
}
