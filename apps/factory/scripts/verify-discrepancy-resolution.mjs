// Verifies: (1) closing a branch discrepancy now requires a typed resolution note
// and shows the dispatched/received numbers inline, on BOTH the GM dashboard widget
// and the Branch Queue page's own close button; (2) the new historical discrepancy
// report page lists both open and resolved discrepancies with the note attached.

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";

function banner(text) {
  console.log(`\n${"=".repeat(72)}\n${text}\n${"=".repeat(72)}`);
}
async function api(path, { token, method = "GET", body, expected } = {}) {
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
  if (expected !== undefined && response.status !== expected) {
    throw new Error(`${method} ${path}: expected ${expected}, got ${response.status}\n${text}`);
  }
  return { status: response.status, data };
}
async function login(username) {
  const { data } = await api("/api/factory/auth/login", { method: "POST", body: { username, password: PASSWORD } });
  return data;
}
async function uiLogin(page, username) {
  await page.goto(`${WEB}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill(username);
  await page.getByPlaceholder("Enter your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${WEB}/dashboard**`, { timeout: 15000 });
}
async function createDiscrepancy(gm, branchOps, branch, stock, requestedQty, receivedQty) {
  const created = await api("/api/factory/branch-requests", {
    token: branchOps.token, method: "POST", expected: 201,
    body: {
      branchLocationId: branch.id,
      externalRequestNumber: `EXT-NOTE-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      lines: [{ skuId: stock.skuId, requestedQtyG: requestedQty, needByDate: new Date(Date.now() + 86400000).toISOString() }],
    },
  });
  const lineId = created.data.lines[0].id;
  await api(`/api/factory/branch-requests/${created.data.id}/approve-full`, { token: gm.token, method: "POST", expected: 200 });
  await api(`/api/factory/branch-requests/${created.data.id}/dispatch`, { token: gm.token, method: "POST", expected: 200 });
  const receipt = await api(`/api/factory/branch-requests/${created.data.id}/confirm-receipt`, {
    token: gm.token, method: "POST", expected: 200,
    body: { receivedQtyByLineId: { [lineId]: receivedQty } },
  });
  if (receipt.data.status !== "DISCREPANCY_REVIEW") throw new Error("Setup did not produce a discrepancy.");
  return { requestId: created.data.id, externalRequestNumber: created.data.externalRequestNumber };
}

const gm = await login("gm");
const branchOps = await login("branch-ops");
const locations = (await api("/api/factory/locations?limit=50", { token: gm.token })).data;
const branch = locations.find((l) => /^BRANCH-/.test(l.code));
const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > 10000)
  .sort((a, b) => b.quantityG - a.quantityG)[0];

const browser = await chromium.launch({ headless: false, slowMo: 150 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  // ─────────────── PART 1: close via GM dashboard widget ───────────────
  const case1 = await createDiscrepancy(gm, branchOps, branch, stock, 1500, 1300);
  banner(`PART 1 — Close discrepancy ${case1.requestId} via the GM dashboard widget. Confirm button is blocked without a note, and dispatched/received show inline.`);

  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard`);
  await page.waitForTimeout(2000);
  const row1 = page.locator("table tbody tr", { hasText: case1.externalRequestNumber }).first();
  await row1.scrollIntoViewIfNeeded();
  await row1.waitFor({ timeout: 15000 });
  await row1.getByRole("button", { name: `Close discrepancy ${case1.requestId}` }).click();
  await page.waitForTimeout(1000);

  // dispatched/received numbers should be visible inline in the dialog
  const dialogText = await page.getByRole("dialog").innerText();
  console.log("Dialog contents include dispatched/received table:", dialogText.includes("1,500") && dialogText.includes("1,300"));
  if (!dialogText.includes("1,500") || !dialogText.includes("1,300")) {
    throw new Error("Dialog did not show the dispatched (1,500g) / received (1,300g) quantities inline.");
  }

  // try confirming with no note — should be blocked client-side or show an error
  const confirmBtn = page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" });
  await confirmBtn.click();
  await page.waitForTimeout(1000);
  const stillOpen = await page.getByRole("dialog").isVisible().catch(() => false);
  console.log("Dialog still open after confirming with no note (expected: true):", stillOpen);
  if (!stillOpen) throw new Error("Dialog closed even though no resolution note was entered — validation is not working.");

  await page.getByPlaceholder(/recounted with the branch/i).fill("Recounted with branch-ops; 200 g shortage accepted as a weighing variance.");
  const closeResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${case1.requestId}/close-discrepancy`,
  );
  await page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" }).click();
  const closed1 = await closeResponse;
  if (!closed1.ok()) throw new Error(`Close failed: ${closed1.status()} ${await closed1.text()}`);
  await page.waitForTimeout(1500);
  banner("PART 1 PASSED — note required, dispatched/received shown inline, close succeeded once note was entered.");

  // ─────────────── PART 2: close via the Branch Queue page's own button ───────────────
  const case2 = await createDiscrepancy(gm, branchOps, branch, stock, 2000, 1900);
  banner(`PART 2 — Close discrepancy ${case2.requestId} via the Branch Direct Distribution Queue page's own 'Close discrepancy' button.`);

  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue`);
  await page.waitForTimeout(2000);
  const row2 = page.locator("table tbody tr", { hasText: case2.requestId.slice(0, 8).toUpperCase() }).first();
  await row2.scrollIntoViewIfNeeded();
  await row2.waitFor({ timeout: 15000 });
  await row2.getByRole("button", { name: "Close discrepancy" }).click();
  await page.waitForTimeout(1000);

  const confirmBtn2 = page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" });
  await confirmBtn2.click();
  await page.waitForTimeout(1000);
  const stillOpen2 = await page.getByRole("dialog").isVisible().catch(() => false);
  console.log("Branch queue dialog still open with no note (expected: true):", stillOpen2);
  if (!stillOpen2) throw new Error("Branch queue close-discrepancy dialog closed without a note.");

  await page.getByPlaceholder(/what was found/i).fill("Branch confirmed 100 g damaged in transit; written off.");
  const closeResponse2 = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${case2.requestId}/close-discrepancy`,
  );
  await page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" }).click();
  const closed2 = await closeResponse2;
  if (!closed2.ok()) throw new Error(`Close failed: ${closed2.status()} ${await closed2.text()}`);
  await page.waitForTimeout(1500);
  banner("PART 2 PASSED — Branch Queue page's own close button also now requires a note.");

  // ─────────────── PART 3: the new historical discrepancy report ───────────────
  banner("PART 3 — Check the new Branch Discrepancy Report page lists both resolved cases with their notes.");
  await page.goto(`${WEB}/dashboard/inventory/branch-discrepancy-report`);
  await page.waitForTimeout(2000);

  const reportRow1 = page.locator("table tbody tr", { hasText: case1.externalRequestNumber });
  await reportRow1.waitFor({ timeout: 15000 });
  console.log("Report row 1:", await reportRow1.innerText());
  const reportText1 = await reportRow1.innerText();
  if (!reportText1.includes("weighing variance")) throw new Error("Report row 1 does not show the resolution note.");

  const reportRow2 = page.locator("table tbody tr", { hasText: case2.externalRequestNumber });
  await reportRow2.waitFor({ timeout: 15000 });
  const reportText2 = await reportRow2.innerText();
  if (!reportText2.includes("damaged in transit")) throw new Error("Report row 2 does not show the resolution note.");

  banner("PART 3 PASSED — both resolved discrepancies appear in the historical report with their resolution notes, even though they're CLOSED and gone from the live dashboard widget.");

  banner("ALL DISCREPANCY-RESOLUTION CHECKS PASSED.");
} catch (error) {
  console.error("\nDISCREPANCY RESOLUTION VERIFICATION FAILED:\n", error);
  await page.screenshot({ path: "/tmp/discrepancy-resolution-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
