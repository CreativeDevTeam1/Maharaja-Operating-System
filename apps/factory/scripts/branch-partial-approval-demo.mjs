// Branch Direct Distribution — PARTIAL approval path: GM approves less than
// requested (e.g. insufficient stock), with a mandatory reason, then only the
// approved (reduced) quantity should ever be dispatchable.
//
// Run from apps/factory:
//   node scripts/branch-partial-approval-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.BRANCH_DEMO_PAUSE_MS ?? 1500);
const REQUESTED_QTY = 5000;
const APPROVED_QTY = 3000; // deliberately reduced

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
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > REQUESTED_QTY * 2)
  .sort((a, b) => b.quantityG - a.quantityG)[0];

banner(`SETUP — Branch ${branch.code} requests ${REQUESTED_QTY} g of ${stock.skuCode}; GM will only approve ${APPROVED_QTY} g.`);

const requestBody = {
  branchLocationId: branch.id,
  externalRequestNumber: `EXT-PARTIAL-${Date.now()}`,
  lines: [{ skuId: stock.skuId, requestedQtyG: REQUESTED_QTY, needByDate: new Date(Date.now() + 2 * 24 * 3600 * 1000).toISOString() }],
};
const created = await api("/api/factory/branch-requests", { token: branchOps.token, method: "POST", body: requestBody, expected: 201 });
const requestId = created.data.id;
const lineId = created.data.lines[0].id;
banner(`Branch request ${requestId} submitted by branch-ops.`);

const browser = await chromium.launch({ headless: false, slowMo: 250 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  banner("PHASE 1 — GM PARTIAL APPROVAL (UI)\nOpen the request in the Approval Workspace, reduce the approved quantity, and confirm with a reason.");
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  await pause(2000);

  const partialBtn = page.getByRole("button", { name: `Partially approve ${requestId}` });
  await partialBtn.waitFor({ state: "visible", timeout: 15000 });
  await partialBtn.click();
  await pause(1500);

  const qtyInput = page.getByLabel(`Approved quantity for ${stock.skuCode}`);
  await qtyInput.waitFor({ state: "visible", timeout: 10000 });
  await qtyInput.fill(String(APPROVED_QTY));
  await pause(800);

  await page.getByRole("button", { name: "Confirm partial approval" }).click();
  await pause(1000);

  await page.getByLabel(/partial approval reason/i).fill(
    `Reduced from ${REQUESTED_QTY} g to ${APPROVED_QTY} g — reserving remaining stock for other pending kitchen demand.`,
  );
  await pause(800);

  const partialApproveResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/approve-partial`,
  );
  await page.getByRole("dialog").getByRole("button", { name: "Confirm", exact: true }).click();
  const partialApproved = await partialApproveResponse;
  if (!partialApproved.ok()) throw new Error(`Partial approval failed: ${partialApproved.status()} ${await partialApproved.text()}`);
  await pause(2000);
  banner(`Phase 1 done: request partially approved (APPROVED_PARTIAL), ${APPROVED_QTY} g of the ${REQUESTED_QTY} g requested.`);

  banner("VERIFY — Approved quantity reflects the reduction, not the original request.");
  const afterApproval = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
  console.log("Status:", afterApproval.data.status);
  const line = afterApproval.data.lines.find((l) => l.id === lineId);
  console.log("Requested:", line.requestedQtyG, "| Approved:", line.approvedQtyG);
  if (afterApproval.data.status !== "APPROVED_PARTIAL") throw new Error(`Expected APPROVED_PARTIAL, got '${afterApproval.data.status}'.`);
  if (line.approvedQtyG !== APPROVED_QTY) throw new Error(`Expected approvedQtyG=${APPROVED_QTY}, got ${line.approvedQtyG}.`);
  banner("PASS — approved quantity correctly reduced and recorded on the line.");

  banner("PHASE 2 — DISPATCH THE APPROVED (REDUCED) AMOUNT (UI)\nConfirm the pick-list only offers the approved 3,000 g, not the original 5,000 g request.");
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
  const dispatchResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/dispatch`,
  );
  await dispatchBtn.click();
  const dispatched = await dispatchResponse;
  if (!dispatched.ok()) throw new Error(`Dispatch failed: ${dispatched.status()} ${await dispatched.text()}`);
  await page.waitForURL(/dispatch-result/, { timeout: 15000 });
  await pause(2000);
  banner("Phase 2 done: dispatched.");

  banner("PHASE 3 — CONFIRM RECEIPT (UI)");
  await page.goto(`${WEB}/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation`);
  await pause(2000);
  const receiptRow = page.locator("table tbody tr", { hasText: requestId.slice(0, 8).toUpperCase() }).first();
  await receiptRow.waitFor({ state: "visible", timeout: 15000 });
  await receiptRow.scrollIntoViewIfNeeded();
  const confirmReceiptResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/confirm-receipt`,
  );
  await receiptRow.getByRole("button", { name: /confirm receipt/i }).click();
  const confirmedReceipt = await confirmReceiptResponse;
  if (!confirmedReceipt.ok()) throw new Error(`Confirm receipt failed: ${confirmedReceipt.status()} ${await confirmedReceipt.text()}`);
  await pause(2000);

  banner("VERIFY — Final state.");
  const final = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
  const finalLine = final.data.lines.find((l) => l.id === lineId);
  console.log("Final status:", final.data.status);
  console.log("Requested:", finalLine.requestedQtyG, "| Approved:", finalLine.approvedQtyG, "| Dispatched:", finalLine.dispatchedQtyG);
  if (final.data.status !== "CLOSED") throw new Error(`Expected CLOSED, got '${final.data.status}'.`);
  if (finalLine.dispatchedQtyG !== APPROVED_QTY) {
    throw new Error(`Expected dispatched quantity to be capped at the approved ${APPROVED_QTY} g, got ${finalLine.dispatchedQtyG}.`);
  }

  banner(`ALL CHECKS PASSED — partial approval correctly capped the entire downstream flow at ${APPROVED_QTY} g, never the original ${REQUESTED_QTY} g request.`);
} catch (error) {
  console.error("\nBRANCH PARTIAL APPROVAL FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/branch-partial-approval-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
