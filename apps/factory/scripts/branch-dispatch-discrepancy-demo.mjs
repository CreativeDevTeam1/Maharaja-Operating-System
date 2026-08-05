// Branch Direct Distribution — the DISCREPANCY path: receipt quantity doesn't match
// what was dispatched, so the request should land in DISCREPANCY_REVIEW instead of
// CLOSED, and only a GM can close it out via /close-discrepancy.
//
// Run from apps/factory:
//   node scripts/branch-dispatch-discrepancy-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.BRANCH_DEMO_PAUSE_MS ?? 1500);

function banner(text) {
  console.log(`\n${"=".repeat(72)}\n${text}\n${"=".repeat(72)}`);
}
async function pause(ms = PAUSE) {
  await new Promise((r) => setTimeout(r, ms));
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

const gm = await login("gm");
const branchOps = await login("branch-ops");

const locations = (await api("/api/factory/locations?limit=50", { token: gm.token })).data;
const branch = locations.find((l) => /^BRANCH-/.test(l.code));
const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > 5000)
  .sort((a, b) => b.quantityG - a.quantityG)[0];

banner(`SETUP — Branch ${branch.code} will request ${stock.skuCode}; this run will under-receive it on purpose.`);

const requestBody = {
  branchLocationId: branch.id,
  externalRequestNumber: `EXT-DISCREPANCY-${Date.now()}`,
  lines: [{ skuId: stock.skuId, requestedQtyG: 2000, needByDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString() }],
};
const created = await api("/api/factory/branch-requests", { token: branchOps.token, method: "POST", body: requestBody, expected: 201 });
const requestId = created.data.id;
banner(`Branch request ${requestId} submitted by branch-ops, 2,000 g of ${stock.skuCode} requested.`);

const browser = await chromium.launch({ headless: false, slowMo: 200 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  banner("PHASE 1 — GM APPROVAL + DISPATCH (UI)\nApprove, then dispatch the full 2,000 g via FEFO.");
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  await pause(2000);
  const approveBtn = page.getByRole("button", { name: `Approve ${requestId}`, exact: true });
  await approveBtn.waitFor({ state: "visible", timeout: 15000 });
  const approveResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/approve-full`,
  );
  await approveBtn.click();
  const approved = await approveResponse;
  if (!approved.ok()) throw new Error(`Approval failed: ${approved.status()} ${await approved.text()}`);
  await pause(2000);

  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue/record-dispatch?requestId=${requestId}`);
  await pause(2000);
  const loadBtn = page.getByRole("button", { name: /load pick-list/i });
  if (await loadBtn.isVisible().catch(() => false)) {
    await loadBtn.click();
    await pause(2000);
  }
  await page.getByText("FEFO batch breakdown").waitFor({ timeout: 15000 });
  const dispatchBtn = page.getByRole("button", { name: /confirm dispatch/i });
  const dispatchResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/dispatch`,
  );
  await dispatchBtn.click();
  const dispatched = await dispatchResponse;
  if (!dispatched.ok()) throw new Error(`Dispatch failed: ${dispatched.status()} ${await dispatched.text()}`);
  await page.waitForURL(/dispatch-result/, { timeout: 15000 });
  await pause(2000);
  banner("Phase 1 done: 2,000 g dispatched to the branch.");

  banner("PHASE 2 — UNDER-RECEIVE ON PURPOSE (UI)\nBranch only physically counts 1,700 g on arrival (300 g short) and confirms that instead of the full amount.");
  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation`);
  await pause(2000);
  const receiptRow = page.locator("table tbody tr", { hasText: requestId.slice(0, 8).toUpperCase() }).first();
  await receiptRow.waitFor({ state: "visible", timeout: 15000 });
  await receiptRow.scrollIntoViewIfNeeded();
  await pause(1000);

  const qtyInput = receiptRow.locator('xpath=following-sibling::tr[1]').getByLabel(/received quantity/i);
  await qtyInput.fill("1700");
  await pause(1000);

  const confirmReceiptResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/confirm-receipt`,
  );
  await receiptRow.getByRole("button", { name: /confirm receipt/i }).click();
  const confirmedReceipt = await confirmReceiptResponse;
  if (!confirmedReceipt.ok()) throw new Error(`Confirm receipt failed: ${confirmedReceipt.status()} ${await confirmedReceipt.text()}`);
  await pause(2000);
  banner("Phase 2 done: receipt confirmed with a 300 g shortfall.");

  banner("VERIFY — Status should be DISCREPANCY_REVIEW, not CLOSED.");
  const afterReceipt = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
  console.log("Status after under-receipt:", afterReceipt.data.status);
  if (afterReceipt.data.status !== "DISCREPANCY_REVIEW") {
    throw new Error(`Expected DISCREPANCY_REVIEW after a quantity mismatch, got '${afterReceipt.data.status}'.`);
  }
  banner("PASS — mismatch correctly routed to DISCREPANCY_REVIEW instead of auto-closing.");

  banner("PHASE 3 — NON-GM CANNOT CLOSE THE DISCREPANCY (API)\nInventory Manager tries to close it directly.");
  const inventoryLogin = await login("inventory");
  const blockedClose = await api(`/api/factory/branch-requests/${requestId}/close-discrepancy`, {
    token: inventoryLogin.token,
    method: "POST",
  });
  if (blockedClose.status !== 403) throw new Error(`Expected 403 for non-GM close-discrepancy, got ${blockedClose.status}`);
  banner("PASS — Inventory Manager blocked (403) from closing a discrepancy.");

  banner("PHASE 4 — GM CLOSES THE DISCREPANCY (UI)\nUse the branch queue's 'Close discrepancy' action.");
  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue`);
  await pause(2000);
  const queueRow = page.locator("table tbody tr", { hasText: requestId.slice(0, 8).toUpperCase() }).first();
  await queueRow.waitFor({ state: "visible", timeout: 15000 });
  await queueRow.scrollIntoViewIfNeeded();
  await pause(1000);
  await queueRow.getByRole("button", { name: /close discrepancy/i }).click();
  await page.getByLabel(/resolution note/i).fill("Confirmed with the branch: 300 g was miscounted at receiving, no further action needed.");
  const closeResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/close-discrepancy`,
  );
  await page.getByRole("dialog").getByRole("button", { name: /close discrepancy/i }).click();
  const closed = await closeResponse;
  if (!closed.ok()) throw new Error(`Close discrepancy failed: ${closed.status()} ${await closed.text()}`);
  await pause(2000);

  const final = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
  console.log("Final status:", final.data.status);
  if (final.data.status !== "CLOSED") throw new Error(`Expected CLOSED after GM resolution, got '${final.data.status}'.`);

  banner("ALL CHECKS PASSED — discrepancy correctly blocked auto-close, non-GM was refused, GM resolution closed it out.");
} catch (error) {
  console.error("\nBRANCH DISCREPANCY FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/branch-discrepancy-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
