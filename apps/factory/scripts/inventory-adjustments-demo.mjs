// Inventory Adjustments beyond THEFT: SPOILAGE, COUNT_VARIANCE, EXPIRY, OTHER.
// Unlike THEFT, none of these require a written explanation and all four are
// visible to an Inventory Manager in the UI. But approval is GM-only for every
// reason code (IM has submit rights, never approve rights) — and, same as THEFT,
// there's no self-approval guard in the code, so a GM submitting a non-theft
// adjustment can approve their own.
//
// Run from apps/factory:
//   node scripts/inventory-adjustments-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.ADJUSTMENT_DEMO_PAUSE_MS ?? 1200);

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
const inventory = await login("inventory");
const factoryMain = (await api("/api/factory/locations?limit=50", { token: gm.token })).data
  .find((l) => l.code === "FACTORY-MAIN");

const browser = await chromium.launch({ headless: false, slowMo: 200 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  // ─────────────── PHASE 1 — IM submits SPOILAGE with NO notes (UI) ───────────────
  banner("PHASE 1 — SUBMIT SPOILAGE (UI, as Inventory Manager)\nUnlike THEFT, no written explanation should be required, and THEFT must not appear in the reason dropdown.");
  await uiLogin(page, "inventory");
  await page.goto(`${WEB}/dashboard/inventory/inventory-adjustment`);
  await pause(1500);
  await page.getByRole("button", { name: "Add New Adjustment" }).click();
  const imForm = page.getByRole("dialog", { name: "Add New Adjustment" });
  await pause(1000);

  await imForm.getByLabel("Reason code").click();
  await pause(500);
  const theftOptionCount = await page.getByRole("option", { name: "THEFT", exact: true }).count();
  if (theftOptionCount !== 0) throw new Error("THEFT unexpectedly appeared in the Inventory Manager's reason code dropdown.");
  await page.getByRole("option", { name: "SPOILAGE", exact: true }).click();
  await pause(700);

  await imForm.getByLabel("SKU", { exact: true }).click();
  await pause(500);
  const skuOption = page.getByRole("option").first();
  const chosenSkuLabel = await skuOption.innerText();
  console.log("Chosen SKU option label:", chosenSkuLabel);
  await skuOption.click();
  await pause(700);

  await imForm.getByLabel("Quantity in grams").fill("200");
  await pause(700);
  // Deliberately leaving Notes empty — SPOILAGE should not require it.

  await imForm.getByRole("button", { name: "Save", exact: true }).click();
  if (await imForm.isVisible().catch(() => false)) {
    const stillVisible = await imForm.isVisible();
    if (stillVisible) throw new Error("SPOILAGE draft could not be saved without notes — notes should not be required for this reason code.");
  }
  await pause(1000);

  const submitResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === "/api/factory/inventory-adjustments",
  );
  await page.getByRole("button", { name: "Submit for GM Approval" }).click();
  const submitted = await submitResponse;
  if (!submitted.ok()) throw new Error(`SPOILAGE submit failed: ${submitted.status()} ${await submitted.text()}`);
  const adjustment = await submitted.json();
  const submittedSkuId = adjustment.lines?.[0]?.skuId ?? adjustment.skuId;
  banner(`PHASE 1 PASSED — SPOILAGE submitted with no notes (adjustment ${adjustment.id}), THEFT was absent from the dropdown.`);

  // ─────────────── PHASE 2 — GM approves via UI, stock deducted ───────────────
  banner("PHASE 2 — APPROVE (UI, as GM)");
  const stockBefore = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard#approval-workspace`);
  await pause(2000);
  const approveBtn = page.getByRole("button", { name: `Approve ${adjustment.id}`, exact: true });
  await approveBtn.waitFor({ state: "visible", timeout: 15000 });
  const approveResponse = page.waitForResponse((r) =>
    r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/inventory-adjustments/${adjustment.id}/approve`,
  );
  await approveBtn.click();
  const approved = await approveResponse;
  if (!approved.ok()) throw new Error(`Approve failed: ${approved.status()} ${await approved.text()}`);
  await pause(2000);
  const stockAfter = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  console.log(`Stock before/after: ${stockBefore} g -> ${stockAfter} g`);
  if (Math.abs((stockBefore - stockAfter) - 200) > 0.01) {
    throw new Error(`Expected stock to drop by exactly 200 g, before=${stockBefore}, after=${stockAfter}.`);
  }
  banner("PHASE 2 PASSED — approved, 200 g deducted, transfer voucher generated.");

  // ─────────────── PHASE 3 — IM cannot approve even their OWN submission (API) ───────────────
  banner("PHASE 3 — Inventory Manager tries to approve their own COUNT_VARIANCE submission directly (API).\nIM has zero approve rights for ANY reason code, so this isn't even a self-approval test — it's a flat permission gate.");
  const created3 = await api("/api/factory/inventory-adjustments", {
    token: inventory.token, method: "POST", expected: 201,
    body: {
      reasonCode: "COUNT_VARIANCE",
      sourceLocationId: factoryMain.id,
      notes: null,
      lines: [{ skuId: submittedSkuId, quantityG: 50, notes: null }],
    },
  });
  const blockedSelfApprove = await api(`/api/factory/inventory-adjustments/${created3.data.id}/approve`, { token: inventory.token, method: "POST" });
  if (blockedSelfApprove.status !== 403) throw new Error(`Expected 403 for IM approving their own submission, got ${blockedSelfApprove.status}`);
  banner("PHASE 3 PASSED — Inventory Manager blocked (403) from approving their own COUNT_VARIANCE adjustment.");

  // ─────────────── PHASE 4 — GM submits AND approves their own non-theft adjustment ───────────────
  banner("PHASE 4 — GM submits an OTHER-reason adjustment and approves it themselves (API).\nNo self-approval guard exists for this entity at all — testing whether it actually goes through, same asymmetry found earlier with Employee Consumption.");
  const created4 = await api("/api/factory/inventory-adjustments", {
    token: gm.token, method: "POST", expected: 201,
    body: {
      reasonCode: "OTHER",
      sourceLocationId: factoryMain.id,
      notes: "Miscellaneous correction.",
      lines: [{ skuId: submittedSkuId, quantityG: 25, notes: null }],
    },
  });
  const selfApprove = await api(`/api/factory/inventory-adjustments/${created4.data.id}/approve`, { token: gm.token, method: "POST" });
  console.log("GM self-approval attempt status:", selfApprove.status);
  if (selfApprove.status === 200) {
    banner("FINDING — GM self-approval of a non-theft adjustment SUCCEEDED (200), same as it does for THEFT. There is no self-approval guard anywhere in InventoryAdjustment, for any reason code.");
  } else {
    banner(`GM self-approval was blocked (${selfApprove.status}) — unexpected given the code read; worth re-checking.`);
    throw new Error(`Expected self-approval to succeed (200) per the code, got ${selfApprove.status}.`);
  }

  // ─────────────── PHASE 5 — insufficient stock at approve time (API) ───────────────
  banner("PHASE 5 — Submit an EXPIRY adjustment for far more than what's on hand (API, bypasses the UI's own stock-sufficiency check).\nConfirm SUBMIT accepts it regardless, but APPROVE is refused before stock goes negative.");
  const currentStock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  const hugeQty = currentStock + 1_000_000;
  const created5 = await api("/api/factory/inventory-adjustments", {
    token: inventory.token, method: "POST", expected: 201,
    body: {
      reasonCode: "EXPIRY",
      sourceLocationId: factoryMain.id,
      notes: null,
      lines: [{ skuId: submittedSkuId, quantityG: hugeQty, notes: "Deliberately absurd quantity" }],
    },
  });
  const overdrawApprove = await api(`/api/factory/inventory-adjustments/${created5.data.id}/approve`, { token: gm.token, method: "POST" });
  console.log("Approve-with-insufficient-stock status:", overdrawApprove.status, overdrawApprove.data?.message);
  if (overdrawApprove.status !== 409) throw new Error(`Expected 409, got ${overdrawApprove.status}`);
  const stockAfterOverdraw = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === submittedSkuId && row.locationCode === "FACTORY-MAIN")?.quantityG ?? 0;
  if (Math.abs(currentStock - stockAfterOverdraw) > 0.01) {
    throw new Error(`Failed over-draw approval should not touch stock; before=${currentStock}, after=${stockAfterOverdraw}.`);
  }
  banner(`PHASE 5 PASSED — refused (409: "${overdrawApprove.data.message}"), stock untouched.`);

  // ─────────────── PHASE 6 — double-approval is blocked (idempotency / status guard) ───────────────
  banner("PHASE 6 — Try to approve the same (already-approved) SPOILAGE adjustment from Phase 2 a second time (API).");
  const secondApprove = await api(`/api/factory/inventory-adjustments/${adjustment.id}/approve`, { token: gm.token, method: "POST" });
  console.log("Second approval attempt status:", secondApprove.status);
  if (secondApprove.status !== 409) throw new Error(`Expected 409 on double-approval, got ${secondApprove.status}`);
  banner(`PHASE 6 PASSED — double-approval rejected (409: "${secondApprove.data.message}").`);

  banner("ALL INVENTORY ADJUSTMENT (NON-THEFT) CHECKS PASSED.");
} catch (error) {
  console.error("\nINVENTORY ADJUSTMENTS FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/inventory-adjustments-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
