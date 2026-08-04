// Kitchen request discrepancy flow — mirrors the branch discrepancy testing:
// under-deliver past the 5% auto-close tolerance, confirm it lands in
// DISCREPANCY_REVIEW, confirm a non-GM can't close it, confirm the GM dashboard
// widget now requires a resolution note before closing it (same fix as branch),
// and confirm the audit log keeps a permanent trace since there's no dedicated
// historical report page for kitchen discrepancies (only branch got one).

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const APPROVED_QTY = 10000;
const RECEIVED_QTY = 8000; // 20% short — well past the 5% auto-close tolerance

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

const gm = await login("gm");
const kitchen = await login("kitchen");
const inventory = await login("inventory");

const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > APPROVED_QTY * 2)
  .sort((a, b) => b.quantityG - a.quantityG)[0];

banner(`SETUP — Kitchen Manager requests ${APPROVED_QTY} g of ${stock.skuCode}, but only receives ${RECEIVED_QTY} g (20% short, past the 5% auto-close tolerance).`);

const created = await api("/api/factory/kitchen/requests", {
  token: kitchen.token, method: "POST", expected: 201,
  body: {
    lines: [{ itemId: stock.skuId, requestedQtyG: APPROVED_QTY, needByDate: new Date(Date.now() + 86400000).toISOString() }],
  },
});
const requestId = created.data.id;
const lineId = created.data.lines[0].id;
banner(`Kitchen request ${requestId} submitted.`);

await api(`/api/factory/kitchen/requests/${requestId}/approve-full`, { token: gm.token, method: "POST", expected: 200 });
await api(`/api/factory/kitchen/requests/${requestId}/dispatch`, { token: inventory.token, method: "POST", expected: 200 });
const receipt = await api(`/api/factory/kitchen/requests/${requestId}/confirm-receipt`, {
  token: kitchen.token, method: "POST", expected: 200,
  body: { receivedQtyByLineId: { [lineId]: RECEIVED_QTY } },
});
if (receipt.data.status !== "DISCREPANCY_REVIEW") {
  throw new Error(`Setup expected DISCREPANCY_REVIEW, got '${receipt.data.status}'.`);
}
banner(`Setup done: request ${requestId} is in DISCREPANCY_REVIEW.`);

try {
  // ─────────────── CHECK 1: non-GM cannot close a kitchen discrepancy ───────────────
  banner("CHECK 1 — Inventory Manager and Kitchen Manager both try to close the discrepancy directly (API). Only GM is allowed.");
  const blockedByInventory = await api(`/api/factory/kitchen/requests/${requestId}/close-discrepancy`, {
    token: inventory.token, method: "POST", body: { resolutionNote: "N/A" },
  });
  if (blockedByInventory.status !== 403) throw new Error(`Expected 403 for Inventory Manager, got ${blockedByInventory.status}`);
  const blockedByKitchen = await api(`/api/factory/kitchen/requests/${requestId}/close-discrepancy`, {
    token: kitchen.token, method: "POST", body: { resolutionNote: "N/A" },
  });
  if (blockedByKitchen.status !== 403) throw new Error(`Expected 403 for Kitchen Manager, got ${blockedByKitchen.status}`);
  banner("PASS — only a GM can close a kitchen discrepancy; both other roles got 403.");

  // ─────────────── CHECK 2: GM close without a note is rejected (API) ───────────────
  banner("CHECK 2 — GM tries to close with an empty resolution note (API) — must be rejected.");
  const blockedNoNote = await api(`/api/factory/kitchen/requests/${requestId}/close-discrepancy`, {
    token: gm.token, method: "POST", body: { resolutionNote: "" },
  });
  if (blockedNoNote.status !== 400) throw new Error(`Expected 400 for an empty resolution note, got ${blockedNoNote.status}: ${JSON.stringify(blockedNoNote.data)}`);
  banner(`PASS — empty resolution note rejected (400): "${blockedNoNote.data.message}"`);

  // ─────────────── CHECK 3: close via the GM dashboard widget (UI), note required ───────────────
  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  try {
    banner("CHECK 3 — GM closes the discrepancy from the dashboard widget (UI). Confirming with no note must be blocked.");
    await uiLogin(page, "gm");
    await page.goto(`${WEB}/dashboard`);
    await page.waitForTimeout(2000);

    const discRow = page.getByRole("button", { name: `Close discrepancy ${requestId}` });
    await discRow.waitFor({ state: "visible", timeout: 15000 });
    await discRow.scrollIntoViewIfNeeded();
    await discRow.click();
    await page.waitForTimeout(1000);

    const confirmBtn = page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" });
    await confirmBtn.click();
    await page.waitForTimeout(1000);
    const stillOpen = await page.getByRole("dialog").isVisible().catch(() => false);
    console.log("Dialog still open with no note (expected: true):", stillOpen);
    if (!stillOpen) throw new Error("Dialog closed even though no resolution note was entered.");

    await page.getByPlaceholder(/recounted with the branch|what was found/i).fill(
      "Confirmed with the kitchen: 2,000 g was left on the receiving dock and spoiled overnight before it could be logged.",
    );
    const closeResponse = page.waitForResponse((r) =>
      r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/kitchen/requests/${requestId}/close-discrepancy`,
    );
    await page.getByRole("dialog").getByRole("button", { name: "Close discrepancy" }).click();
    const closed = await closeResponse;
    if (!closed.ok()) throw new Error(`Close failed: ${closed.status()} ${await closed.text()}`);
    await page.waitForTimeout(1500);
    banner("PASS — note required in the UI dialog too; closed successfully once entered.");
  } finally {
    await browser.close();
  }

  // ─────────────── CHECK 4: final state + audit trail (no dedicated kitchen report page exists) ───────────────
  banner("CHECK 4 — Verify final status and that the resolution note is retrievable, and check the audit log as the only historical trace (no dedicated report page exists for kitchen, unlike branch).");
  // No GET-by-id endpoint exists for kitchen requests (only /requests and /requests/{id}/availability|pick-list) —
  // pull it back out of the list instead.
  const allRequests = await api(`/api/factory/kitchen/requests?limit=200`, { token: gm.token, expected: 200 });
  const final = allRequests.data.find((r) => r.id === requestId);
  if (!final) throw new Error("Could not find the request in the kitchen requests list.");
  console.log("Final status:", final.status);
  console.log("Resolution note:", final.resolutionNote);
  console.log("Closed by:", final.closedByUserId, "| Closed at:", final.closedAt);
  if (final.status !== "CLOSED") throw new Error(`Expected CLOSED, got '${final.status}'.`);
  if (!final.resolutionNote) throw new Error("resolutionNote was not persisted on the request itself.");

  const audit = await api(
    `/api/factory/admin/audit?affectedEntity=KitchenRequest&affectedId=${requestId}`,
    { token: gm.token, expected: 200 },
  );
  const closedEntry = audit.data.items?.find((entry) => entry.action === "kitchen_request.discrepancy_closed");
  console.log("Audit entry found:", Boolean(closedEntry));
  if (!closedEntry) throw new Error("No 'kitchen_request.discrepancy_closed' audit entry was found.");
  banner("PASS — resolution note persisted on the request AND a permanent audit entry exists — so even without a dedicated kitchen discrepancy report page, the resolution is traceable via the admin audit log.");

  banner("ALL KITCHEN DISCREPANCY CHECKS PASSED.");
} catch (error) {
  console.error("\nKITCHEN DISCREPANCY FLOW FAILED:\n", error);
  process.exitCode = 1;
}
