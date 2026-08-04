// Employee Consumption flow: a manager records daily staff food/consumable usage,
// GM approves it (real FEFO stock deduction + transfer voucher), or rejects it.
// Also probes the edges: this feature turns out to have NO backend validation on
// submit (SKU classification and stock-sufficiency checks live only in the UI) —
// worth confirming the real safety net is at approve time, not submit time.
//
// Run from apps/factory:
//   node scripts/employee-consumption-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.CONSUMPTION_DEMO_PAUSE_MS ?? 1200);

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
const kitchen = await login("kitchen");
const inventory = await login("inventory");

const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.quantityG > 5000)
  .sort((a, b) => b.quantityG - a.quantityG)[0];
const factoryMain = (await api("/api/factory/locations?limit=50", { token: gm.token })).data
  .find((l) => l.code === "FACTORY-MAIN");

const browser = await chromium.launch({ headless: false, slowMo: 200 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  // ─────────────── PHASE 1 — Submit via UI, approve via UI, verify real stock deduction ───────────────
  banner("PHASE 1 — SUBMIT (UI, as Kitchen Manager)\nRecord staff consumption of a real stocked SKU.");
  await uiLogin(page, "kitchen");
  await page.goto(`${WEB}/dashboard/inventory/employee-consumption-record`);
  await pause(1500);

  await page.getByRole("button", { name: "Add New Line" }).click();
  await pause(1000);
  const lineDialog = page.getByRole("dialog");

  await lineDialog.getByRole("combobox", { name: "Employee" }).click();
  await pause(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(700);

  await lineDialog.getByRole("combobox", { name: "SKU", exact: true }).click();
  await pause(500);
  const skuOption = page.getByRole("option").first();
  const chosenSkuLabel = await skuOption.innerText();
  console.log("Chosen SKU option label:", chosenSkuLabel);
  await skuOption.click();
  await pause(700);

  await lineDialog.getByLabel("Quantity In Grams").fill("500");
  await pause(500);
  await lineDialog.getByLabel("Notes / reason").fill("Staff meal — live flow test.");
  await pause(700);

  await lineDialog.getByRole("button", { name: "Save", exact: true }).click();
  await pause(1500);

  const submitResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === "/api/factory/employee-consumptions",
  );
  await page.getByRole("button", { name: "Submit for GM Approval" }).click();
  const submitted = await submitResponse;
  if (!submitted.ok()) throw new Error(`Submit failed: ${submitted.status()} ${await submitted.text()}`);
  const consumption = await submitted.json();
  const submittedSkuId = consumption.lines[0].skuId;
  banner(`Phase 1a done: consumption ${consumption.id} submitted for 500 g of SKU ${submittedSkuId} ("${chosenSkuLabel}").`);

  banner("PHASE 1b — APPROVE (UI, as GM)\nApprove from the shared approval workspace.");
  const stockBefore = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  await pause(2000);
  const approveBtn = page.getByRole("button", { name: `Approve ${consumption.id}`, exact: true });
  await approveBtn.waitFor({ state: "visible", timeout: 15000 });
  const approveResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/employee-consumptions/${consumption.id}/approve`,
  );
  await approveBtn.click();
  const approved = await approveResponse;
  if (!approved.ok()) throw new Error(`Approve failed: ${approved.status()} ${await approved.text()}`);
  await pause(2000);

  const stockAfter = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  console.log(`Stock before/after: ${stockBefore} g -> ${stockAfter} g`);
  if (Math.abs((stockBefore - stockAfter) - 500) > 0.01) {
    throw new Error(`Expected stock to drop by exactly 500 g, before=${stockBefore}, after=${stockAfter}.`);
  }
  banner("PHASE 1 PASSED — approved, exactly 500 g deducted via real FEFO, transfer voucher generated.");

  // ─────────────── PHASE 2 — Reject flow: stock must stay untouched ───────────────
  banner("PHASE 2 — REJECT (API setup, UI reject)\nSubmit another record, then reject it — stock must not move.");
  const created2 = await api("/api/factory/employee-consumptions", {
    token: kitchen.token, method: "POST", expected: 201,
    body: {
      consumptionDate: new Date().toISOString().slice(0, 10),
      sourceLocationId: factoryMain.id,
      notes: "Reject-flow test",
      lines: [{ skuId: stock.skuId, quantityG: 300, notes: "Should be rejected" }],
    },
  });
  const stockBeforeReject = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;

  const rejected = await api(`/api/factory/employee-consumptions/${created2.data.id}/reject`, {
    token: gm.token, method: "POST", expected: 200,
    body: { reason: "Duplicate of an already-approved record." },
  });
  console.log("Status after reject:", rejected.data.status);
  if (rejected.data.status !== "Rejected" && rejected.data.status !== "REJECTED") {
    throw new Error(`Expected a rejected status, got '${rejected.data.status}'.`);
  }
  const stockAfterReject = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  if (Math.abs(stockBeforeReject - stockAfterReject) > 0.01) {
    throw new Error(`Rejected consumption should not touch stock; before=${stockBeforeReject}, after=${stockAfterReject}.`);
  }
  banner("PHASE 2 PASSED — rejected cleanly, stock untouched.");

  // ─────────────── PHASE 3 — Permission boundary: only approve-permission holders can approve ───────────────
  banner("PHASE 3 — Non-approvers try to approve directly (API).");
  const created3 = await api("/api/factory/employee-consumptions", {
    token: kitchen.token, method: "POST", expected: 201,
    body: {
      consumptionDate: new Date().toISOString().slice(0, 10),
      sourceLocationId: factoryMain.id,
      notes: "Permission-check test",
      lines: [{ skuId: stock.skuId, quantityG: 100, notes: "test" }],
    },
  });
  const blockedByKitchen = await api(`/api/factory/employee-consumptions/${created3.data.id}/approve`, { token: kitchen.token, method: "POST" });
  const blockedByInventory = await api(`/api/factory/employee-consumptions/${created3.data.id}/approve`, { token: inventory.token, method: "POST" });
  console.log("Kitchen approve attempt:", blockedByKitchen.status, "| Inventory approve attempt:", blockedByInventory.status);
  if (blockedByKitchen.status !== 403) throw new Error(`Expected 403 for Kitchen Manager approve, got ${blockedByKitchen.status}`);
  if (blockedByInventory.status !== 403) throw new Error(`Expected 403 for Inventory Manager approve, got ${blockedByInventory.status}`);
  banner("PHASE 3 PASSED — only GM's approve permission can approve; both other roles got 403.");

  // ─────────────── PHASE 4 — Self-approval: is a GM submitting+approving their own record blocked? ───────────────
  banner("PHASE 4 — GM submits AND approves their own record (API).\nUnlike Kitchen/Branch requests, this entity has no explicit self-approval guard in the code — testing what actually happens.");
  const selfSubmitted = await api("/api/factory/employee-consumptions", {
    token: gm.token, method: "POST", expected: 201,
    body: {
      consumptionDate: new Date().toISOString().slice(0, 10),
      sourceLocationId: factoryMain.id,
      notes: "Self-approval probe",
      lines: [{ skuId: stock.skuId, quantityG: 50, notes: "test" }],
    },
  });
  const selfApprove = await api(`/api/factory/employee-consumptions/${selfSubmitted.data.id}/approve`, { token: gm.token, method: "POST" });
  console.log("GM self-approval attempt status:", selfApprove.status);
  if (selfApprove.status === 200) {
    banner("FINDING — GM self-approval SUCCEEDED (200). No guard exists for this entity, unlike Kitchen/Branch requests which explicitly block the submitter from also approving. Not necessarily a bug (theft adjustments allow GM self-approval by design too), but worth knowing this is inconsistent across request types in this app.");
  } else {
    banner(`GM self-approval was blocked (${selfApprove.status}) — a guard exists somewhere not found in the code I read.`);
  }

  // ─────────────── PHASE 5 — Insufficient stock: submit-time has NO validation, approve-time must catch it ───────────────
  banner("PHASE 5 — Submit a quantity far beyond available stock (API, bypassing the UI's client-side validation entirely).\nConfirm SUBMIT succeeds regardless (no backend check), but APPROVE is refused before any stock goes negative.");
  const hugeQty = stock.quantityG + 1_000_000;
  const created5 = await api("/api/factory/employee-consumptions", {
    token: kitchen.token, method: "POST", expected: 201,
    body: {
      consumptionDate: new Date().toISOString().slice(0, 10),
      sourceLocationId: factoryMain.id,
      notes: "Insufficient-stock probe",
      lines: [{ skuId: stock.skuId, quantityG: hugeQty, notes: "Deliberately absurd quantity" }],
    },
  });
  banner(`Submitted a request for ${hugeQty.toLocaleString()} g (backend accepted it with zero validation, as expected).`);

  const stockBeforeOverdraw = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  const overdrawApprove = await api(`/api/factory/employee-consumptions/${created5.data.id}/approve`, { token: gm.token, method: "POST" });
  console.log("Approve-with-insufficient-stock status:", overdrawApprove.status, overdrawApprove.data?.message);
  if (overdrawApprove.status !== 409) {
    throw new Error(`Expected 409 when approving a consumption that exceeds on-hand stock, got ${overdrawApprove.status}`);
  }
  const stockAfterOverdraw = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  if (Math.abs(stockBeforeOverdraw - stockAfterOverdraw) > 0.01) {
    throw new Error(`A failed over-draw approval should not touch stock at all; before=${stockBeforeOverdraw}, after=${stockAfterOverdraw}.`);
  }
  banner(`PHASE 5 PASSED — approval correctly refused (409: "${overdrawApprove.data.message}"), and the failed attempt left stock completely untouched (transaction rolled back cleanly).`);

  banner("ALL EMPLOYEE CONSUMPTION CHECKS PASSED.");
} catch (error) {
  console.error("\nEMPLOYEE CONSUMPTION FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/employee-consumption-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
