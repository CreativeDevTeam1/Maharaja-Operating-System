// Branch Direct Distribution flow: GM submits a branch request, approves it,
// Inventory/GM dispatches via FEFO pick-list, branch confirms receipt.
//
// Run from apps/factory:
//   node scripts/branch-dispatch-flow-demo.mjs
//
// Requires frontend on http://localhost:3000 and backend on http://localhost:5087.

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
// Branch-request submission and approval must be different users (same self-approval
// guard as kitchen requests) — "branch-ops" is a second seeded GeneralManager account.
const branchOps = await login("branch-ops");

// ─────────────── SETUP: find a branch location and a well-stocked raw SKU ───────────────
const locations = (await api("/api/factory/locations?limit=50", { token: gm.token })).data;
const branch = locations.find((l) => /^BRANCH-/.test(l.code));
if (!branch) throw new Error("No BRANCH-xx location found in seed data.");

const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > 5000)
  .sort((a, b) => b.quantityG - a.quantityG)[0];
if (!stock) throw new Error("No well-stocked Raw SKU found at FACTORY-MAIN.");

banner(`SETUP — Branch ${branch.code} (${branch.id}) will request ${stock.skuCode} from Factory Main (${stock.quantityG} g on hand).`);

const requestBody = {
  branchLocationId: branch.id,
  externalRequestNumber: `EXT-${Date.now()}`,
  lines: [{ skuId: stock.skuId, requestedQtyG: 3000, needByDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString() }],
};
const created = await api("/api/factory/branch-requests", { token: branchOps.token, method: "POST", body: requestBody, expected: 201 });
const requestId = created.data.id;
banner(`Branch request ${requestId} submitted by branch-ops (SUBMITTED), 3,000 g of ${stock.skuCode} requested by ${branch.code}.`);

const browser = await chromium.launch({ headless: false, slowMo: 200 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  // ─────────────── PHASE 1 — GM approves in the Approval Workspace ───────────────
  banner("PHASE 1 — GM APPROVAL (UI)\nApprove the branch request from the GM approval workspace.");
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  await pause(2000);

  const approveBtn = page.getByRole("button", { name: `Approve ${requestId}`, exact: true });
  await approveBtn.waitFor({ state: "visible", timeout: 15000 });
  const approveResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/branch-requests/${requestId}/approve-full`,
  );
  await approveBtn.click();
  const approved = await approveResponse;
  if (!approved.ok()) throw new Error(`Branch approval failed: ${approved.status()} ${await approved.text()}`);
  await pause(2000);
  banner("Phase 1 done: branch request approved (APPROVED_FULL).");

  // ─────────────── PHASE 2 — Dispatch via FEFO pick-list ───────────────
  banner("PHASE 2 — RECORD DISPATCH (UI)\nLoad the FEFO pick-list and confirm dispatch.");
  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue/record-dispatch?requestId=${requestId}`);
  await pause(2000);

  const loadBtn = page.getByRole("button", { name: /load pick-list/i });
  if (await loadBtn.isVisible().catch(() => false)) {
    await loadBtn.click();
    await pause(2000);
  }

  await page.getByText("FEFO batch breakdown").waitFor({ timeout: 15000 });
  await pause(1000);

  const dispatchBtn = page.getByRole("button", { name: /confirm dispatch/i });
  await dispatchBtn.waitFor({ state: "visible", timeout: 10000 });
  const dispatchResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/branch-requests/${requestId}/dispatch`,
  );
  await dispatchBtn.click();
  const dispatched = await dispatchResponse;
  if (!dispatched.ok()) throw new Error(`Dispatch failed: ${dispatched.status()} ${await dispatched.text()}`);
  await page.waitForURL(/dispatch-result/, { timeout: 15000 });
  await pause(2000);
  banner("Phase 2 done: dispatched via FEFO, transfer voucher generated, status DISPATCHED.");

  // ─────────────── PHASE 3 — Branch confirms receipt ───────────────
  banner("PHASE 3 — CONFIRM RECEIPT (UI)\nConfirm the branch physically received the stock, exact quantity (no discrepancy).");
  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation`);
  await pause(2000);

  const receiptRow = page.locator("table tbody tr", { hasText: requestId.slice(0, 8).toUpperCase() }).first();
  await receiptRow.waitFor({ state: "visible", timeout: 15000 });
  await receiptRow.scrollIntoViewIfNeeded();
  const confirmReceiptResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/branch-requests/${requestId}/confirm-receipt`,
  );
  await receiptRow.getByRole("button", { name: /confirm receipt/i }).click();
  const confirmedReceipt = await confirmReceiptResponse;
  if (!confirmedReceipt.ok()) throw new Error(`Confirm receipt failed: ${confirmedReceipt.status()} ${await confirmedReceipt.text()}`);
  await pause(2000);
  banner("Phase 3 done: receipt confirmed with no variance.");

  // ─────────────── VERIFY ───────────────
  banner("VERIFY — Pull the branch request back via API and confirm its final state.");
  const final = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
  console.log("Final status:", final.data.status);
  console.log("Dispatch voucher:", final.data.dispatchVoucherId);
  if (final.data.status !== "CLOSED") {
    throw new Error(`Expected final status CLOSED (exact receipt), got '${final.data.status}'.`);
  }

  const stockAfter = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN");
  const remaining = stockAfter?.quantityG ?? 0;
  console.log(`Factory Main stock for ${stock.skuCode}: before=${stock.quantityG} g, after=${remaining} g`);
  if (Math.abs((stock.quantityG - remaining) - 3000) > 0.01) {
    throw new Error(`Expected Factory Main stock to drop by 3,000 g; before=${stock.quantityG}, after=${remaining}.`);
  }

  banner(`ALL CHECKS PASSED — branch request closed cleanly, 3,000 g of ${stock.skuCode} moved from Factory Main to ${branch.code}.`);
} catch (error) {
  console.error("\nBRANCH DISPATCH FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/branch-dispatch-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
