// Production deviation ESCALATE + close-investigation path — untested until now
// (the only prior coverage in this session was the RESOLVE path). Setup (recipe,
// batch, stages, consume, acknowledge) is done via API for speed and determinism;
// the two genuinely new steps — escalating with an investigation owner, and
// closing the investigation as that owner (not GM) — run live in the browser.
//
// Run from apps/factory:
//   node scripts/deviation-escalation-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.ESCALATION_DEMO_PAUSE_MS ?? 1200);

function banner(text) {
  console.log(`\n${"=".repeat(72)}\n${text}\n${"=".repeat(72)}`);
}
async function pause(ms = PAUSE) {
  await new Promise((r) => setTimeout(r, ms));
}
async function api(path, { token, method = "GET", body, expected, formData } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(method === "GET" ? {} : { "Idempotency-Key": crypto.randomUUID() }),
    },
    body: formData ?? (body ? JSON.stringify(body) : undefined),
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

// ─────────────── SETUP (API) — get to AWAITING_GM_REVIEW ───────────────
banner("SETUP — Create a recipe, start a batch, force an ingredient deviation, and get it to AWAITING_GM_REVIEW.");

const chickenSku = (await api("/api/factory/skus?classification=Raw&limit=50", { token: gm.token })).data
  .find((s) => /chicken/i.test(s.nameEn));
const outputSku = (await api("/api/factory/skus?classification=Finished&limit=5", { token: gm.token })).data[0];

// Ensure a tight 3% deviation tolerance so a modest miss triggers a real deviation.
await api(`/api/factory/skus/${chickenSku.id}`, {
  token: gm.token, method: "PUT", expected: 204,
  body: {
    nameEn: chickenSku.nameEn, nameAr: chickenSku.nameAr, unitOfMeasure: chickenSku.unitOfMeasure,
    supplierId: chickenSku.supplierId, lowStockThresholdG: chickenSku.lowStockThresholdG,
    wacSpikeThresholdPercent: chickenSku.wacSpikeThresholdPercent, deviationTolerancePercent: 3,
  },
});

const recipe = await api("/api/factory/recipes", {
  token: gm.token, method: "POST", expected: 201,
  body: {
    name: `Escalation Check ${Date.now()}`,
    category: "Escalation check",
    isPublic: true,
    outputSkuId: outputSku.id,
    expectedCookingLossFactor: 0,
    expectedFreezingLossFactor: 0,
    yieldTolerance: null,
    bomLines: [{ ingredientItemId: chickenSku.id, quantityPerUnit: 1, isPrimary: true }],
  },
});
const versionId = recipe.data.versions[0].id;

const me = (await api("/api/factory/auth/me", { token: kitchen.token })).data;
const kitchenLocationId = me.kitchenLocationId ?? me.KitchenLocationId;

// Prior runs of this script (and others) have been depleting the kitchen's chicken
// stock — top it back up via a normal kitchen-request cycle if it's running low,
// rather than depending on some other script having been run first.
async function kitchenStockFor(token) {
  const row = (await api("/api/factory/inventory/current-stock", { token })).data
    .find((r) => r.skuId === chickenSku.id && r.locationId === kitchenLocationId);
  return row?.quantityG ?? 0;
}

if ((await kitchenStockFor(kitchen.token)) < 5000) {
  banner("Kitchen chicken stock is running low — replenishing via a normal kitchen-request cycle first.");
  const topUp = await api("/api/factory/kitchen/requests", {
    token: kitchen.token, method: "POST", expected: 201,
    body: { lines: [{ itemId: chickenSku.id, requestedQtyG: 20000, needByDate: new Date(Date.now() + 86400000).toISOString() }] },
  });
  await api(`/api/factory/kitchen/requests/${topUp.data.id}/approve-full`, { token: gm.token, method: "POST", expected: 200 });
  await api(`/api/factory/kitchen/requests/${topUp.data.id}/dispatch`, { token: inventory.token, method: "POST", expected: 200 });
  const topUpLineId = topUp.data.lines[0].id;
  await api(`/api/factory/kitchen/requests/${topUp.data.id}/confirm-receipt`, {
    token: kitchen.token, method: "POST", expected: 200,
    body: { receivedQtyByLineId: { [topUpLineId]: 20000 } },
  });
  console.log(`Replenished. Kitchen chicken stock now: ${await kitchenStockFor(kitchen.token)} g.`);
}

const availableAtKitchen = await kitchenStockFor(kitchen.token);
const plannedQtyG = availableAtKitchen;
const actualConsumedG = Math.round(plannedQtyG * 0.8); // 20% under plan — well past the 3% tolerance.
console.log(`Kitchen has ${availableAtKitchen} g of ${chickenSku.code}. Planning for ${plannedQtyG} g, consuming ${actualConsumedG} g.`);

const batch = await api("/api/factory/production-batches", {
  token: kitchen.token, method: "POST", expected: 201,
  body: { recipeVersionId: versionId, outputSkuId: outputSku.id, outputLocationId: kitchenLocationId, plannedOutputQtyG: plannedQtyG },
});
const batchId = batch.data.id;
const batchCode = batch.data.batchCode;

for (const [stageName, qty] of [
  ["RECEIVING", plannedQtyG],
  ["PREPARATION", Math.round(plannedQtyG * 0.98)],
  ["COOKING", Math.round(plannedQtyG * 0.9)],
  ["FREEZING", Math.round(plannedQtyG * 0.8)],
]) {
  await api(`/api/factory/production-batches/${batchId}/stages`, {
    token: kitchen.token, method: "POST", expected: 200,
    body: { stageName, quantityG: qty, recordedAt: null, notes: null },
  });
}

await api(`/api/factory/production-batches/${batchId}/consume`, {
  token: kitchen.token, method: "POST", expected: 200,
  body: { actualQtyGByIngredientSkuId: { [chickenSku.id]: actualConsumedG } },
});

// Upload a real attachment (KM's "attachments.manage" permission covers this).
const evidenceForm = new FormData();
evidenceForm.append("file", new Blob([Buffer.from("89504e470d0a1a0a", "hex")], { type: "image/png" }), "scale-ticket.png");
const uploaded = await api("/api/factory/attachments", { token: kitchen.token, method: "POST", expected: 200, formData: evidenceForm });

const acknowledged = await api(`/api/factory/production-batches/${batchId}/acknowledge-deviations`, {
  token: kitchen.token, method: "POST", expected: 200,
  body: { notes: "Chicken usage was below plan — needs GM review, likely a scale calibration issue.", attachmentIds: [uploaded.data.id] },
});
console.log("Deviation status after acknowledgement:", acknowledged.data.deviationStatus);
if (acknowledged.data.deviationStatus !== "AWAITING_GM_REVIEW") {
  throw new Error(`Expected AWAITING_GM_REVIEW, got '${acknowledged.data.deviationStatus}'.`);
}
banner(`Setup done: batch ${batchId} is AWAITING_GM_REVIEW.`);

const browser = await chromium.launch({ headless: false, slowMo: 200 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

try {
  // ─────────────── PHASE 1 — GM escalates with an investigation owner (UI) ───────────────
  banner("PHASE 1 — GM ESCALATES (UI)\nInstead of resolving, assign an investigation owner (Salma Nabil / Inventory Manager) and escalate.");
  await uiLogin(page, "gm");
  await page.goto(`${WEB}/dashboard/production/exceptions`);
  await page.getByRole("heading", { name: "Yield & Discrepancy Exceptions" }).waitFor();
  await pause(1500);

  await page.getByRole("tab", { name: "Awaiting GM review" }).click();
  const exceptionRow = page.locator("table tbody tr", { hasText: batchCode });
  await exceptionRow.getByRole("button", { name: "Review exception" }).click();
  await page.getByText("Chicken usage was below plan").waitFor();
  await pause(1500);

  // Escalate is disabled purely on the review note; the owner requirement is validated
  // inside the click handler (shows an inline error), not baked into the disabled state.
  const escalateBtn = page.getByRole("button", { name: "Escalate" });
  const disabledWithNothing = await escalateBtn.isDisabled();
  console.log("Escalate button disabled with no note (expected: true):", disabledWithNothing);
  if (!disabledWithNothing) throw new Error("Escalate button should be disabled until a review note is entered.");

  await page.getByLabel("GM review note").fill("Chicken usage is consistently under plan across recent batches — escalating for a proper scale audit rather than accepting another one-off explanation.");
  await pause(500);
  const enabledWithNoteOnly = await escalateBtn.isEnabled();
  console.log("Escalate button enabled with just a note, no owner yet:", enabledWithNoteOnly);
  if (!enabledWithNoteOnly) throw new Error("Escalate button should already be enabled once the review note is filled — the owner check happens on click, not via disabled state.");

  // Click it anyway with no owner selected — should be caught client-side with an error, no API call.
  await escalateBtn.click();
  await pause(1000);
  const ownerRequiredError = await page.getByText(/choose an investigation owner/i).isVisible().catch(() => false);
  console.log("Client-side 'choose an investigation owner' error shown (expected: true):", ownerRequiredError);
  if (!ownerRequiredError) throw new Error("Expected a client-side error when escalating with no investigation owner selected.");

  await page.getByLabel("Investigation owner (required to escalate)").selectOption({ label: "Salma Nabil" });
  await pause(700);
  await page.getByRole("button", { name: "Escalate" }).click();
  await pause(1000);
  await page.screenshot({ path: "/tmp/after-escalate-click.png" });

  let afterEscalate = null;
  for (let attempt = 0; attempt < 15; attempt++) {
    afterEscalate = await api(`/api/factory/production-batches/${batchId}`, { token: gm.token, expected: 200 });
    if (afterEscalate.data.deviationStatus === "ESCALATED") break;
    await pause(1000);
  }
  console.log("Deviation status:", afterEscalate.data.deviationStatus, "| Investigation owner:", afterEscalate.data.deviationInvestigationOwnerUserId);
  if (afterEscalate.data.deviationStatus !== "ESCALATED") throw new Error(`Expected ESCALATED after polling, got '${afterEscalate.data.deviationStatus}'. Check /tmp/after-escalate-click.png.`);
  banner("PHASE 1 PASSED — escalated with Salma Nabil (Inventory Manager) as investigation owner.");

  // ─────────────── PHASE 2 — finalize is still blocked while escalated ───────────────
  banner("PHASE 2 — Try to finalize while ESCALATED (API) — must still be blocked, same as an unresolved deviation.");
  const blockedFinalize = await api(`/api/factory/production-batches/${batchId}/finalize`, { token: kitchen.token, method: "POST" });
  if (blockedFinalize.status !== 409) throw new Error(`Expected 409 finalizing an escalated batch, got ${blockedFinalize.status}`);
  banner(`PHASE 2 PASSED — finalize blocked (409: "${blockedFinalize.data.message}").`);

  // ─────────────── PHASE 3 — a non-owner, non-GM cannot close the investigation ───────────────
  banner("PHASE 3 — Kitchen Manager (neither GM nor the assigned owner) tries to close the investigation directly (API).");
  const blockedClose = await api(`/api/factory/production-batches/${batchId}/close-investigation`, {
    token: kitchen.token, method: "POST", body: { outcome: "N/A" },
  });
  if (blockedClose.status !== 403) throw new Error(`Expected 403, got ${blockedClose.status}`);
  banner("PHASE 3 PASSED — Kitchen Manager blocked (403) from closing an investigation they don't own.");

  // ─────────────── PHASE 4 — the assigned owner (not a GM) CAN close it (UI) ───────────────
  banner("PHASE 4 — The assigned investigation owner (Inventory Manager, not GM) closes the investigation from the UI.");
  await uiLogin(page, "inventory");
  await page.goto(`${WEB}/dashboard/production/exceptions`);
  await page.getByRole("heading", { name: "Yield & Discrepancy Exceptions" }).waitFor();
  await pause(1500);
  await page.getByRole("tab", { name: /escalated/i }).click().catch(async () => {
    // Fall back to whatever tab actually shows escalated items if the label differs.
    await page.getByRole("tab").filter({ hasText: /escalat/i }).first().click();
  });
  await pause(1200);
  const escalatedRow = page.locator("table tbody tr", { hasText: batchCode });
  await escalatedRow.getByRole("button", { name: /review exception|view/i }).click();
  await page.getByText("Investigation open").waitFor({ timeout: 10000 });
  await pause(1200);

  await page.getByLabel("Investigation outcome").fill("Recalibrated the receiving scale; usage figures for this batch are accurate, no corrective action needed beyond recalibration.");
  await page.getByRole("button", { name: "Close investigation" }).click();
  await pause(1000);
  await page.screenshot({ path: "/tmp/after-close-investigation-click.png" });

  let afterClose = null;
  for (let attempt = 0; attempt < 15; attempt++) {
    afterClose = await api(`/api/factory/production-batches/${batchId}`, { token: gm.token, expected: 200 });
    if (afterClose.data.deviationStatus === "INVESTIGATION_CLOSED") break;
    await pause(1000);
  }
  console.log("Deviation status after close:", afterClose.data.deviationStatus);
  if (afterClose.data.deviationStatus !== "INVESTIGATION_CLOSED") throw new Error(`Expected INVESTIGATION_CLOSED after polling, got '${afterClose.data.deviationStatus}'. Check /tmp/after-close-investigation-click.png.`);
  banner("PHASE 4 PASSED — the investigation owner (not GM) closed it successfully from the UI.");

  // ─────────────── PHASE 5 — finalize is PERMANENTLY blocked once escalated, even after closing ───────────────
  banner("PHASE 5 — Try to finalize again now that the investigation is closed (API).\nPer the domain code, only DeviationStatus == RESOLVED unblocks finalize — INVESTIGATION_CLOSED does not. Confirming this batch can now never be finalized through this path.");
  const stillBlockedFinalize = await api(`/api/factory/production-batches/${batchId}/finalize`, { token: kitchen.token, method: "POST" });
  console.log("Finalize-after-close-investigation status:", stillBlockedFinalize.status);
  if (stillBlockedFinalize.status !== 409) {
    throw new Error(`Expected finalize to still be blocked (409) after INVESTIGATION_CLOSED, got ${stillBlockedFinalize.status} — this would mean my understanding of the domain code is wrong.`);
  }
  banner(`PHASE 5 CONFIRMED — finalize is still blocked (409: "${stillBlockedFinalize.data.message}") even with the investigation closed. Escalating a batch is a ONE-WAY DOOR: there is no path back to RESOLVED once ESCALATED, so this batch's stock can never be booked into finished inventory. Worth knowing before escalating for real.`);

  banner("ALL DEVIATION ESCALATION CHECKS PASSED.");
} catch (error) {
  console.error("\nDEVIATION ESCALATION FLOW FAILED:\n", error);
  await page.screenshot({ path: "/tmp/deviation-escalation-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
