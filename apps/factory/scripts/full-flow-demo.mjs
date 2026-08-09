// Full kitchen-cost-model flow, run slowly and narrated so you can watch it and
// repeat it by hand afterward. Run with:
//   cd apps/factory && node scripts/full-flow-demo.mjs
// (must run from inside apps/factory so it can resolve @playwright/test)
//
// Requires: frontend on http://localhost:3000, backend on http://localhost:5087,
// both already running.

import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const PASSWORD = "P@ssw0rd!2026";
const SLOW_MO = Number(process.env.FLOW_SLOW_MO_MS ?? 550);
const PAUSE = Number(process.env.FLOW_PAUSE_MS ?? 2200);
const recipeName = `Kitchen Flow Chicken ${Date.now()}`;

function ordinal(n) {
  const s = ["th", "st", "nd", "rd"];
  const v = n % 100;
  return n + (s[(v - 20) % 10] || s[v] || s[0]);
}

// Matches this app's calendar day aria-label, e.g. "Saturday, August 1st, 2026".
function calendarDayLabel(date) {
  const weekday = date.toLocaleDateString("en-US", { weekday: "long" });
  const month = date.toLocaleDateString("en-US", { month: "long" });
  return new RegExp(`${weekday}, ${month} ${ordinal(date.getDate())}, ${date.getFullYear()}`);
}

async function selectCalendarDate(page, date) {
  const day = page.getByRole("button", { name: calendarDayLabel(date) });
  if (!(await day.count())) {
    await page.getByRole("button", { name: /next month/i }).click();
  }
  await day.click();
}

// Mirrors apps/factory/lib/formatting.ts shortId() — the UI now shows short
// reference codes (e.g. "KR-5C26019C") instead of raw UUIDs in tables/buttons.
function shortId(id, prefix) {
  return `${prefix}-${id.slice(0, 8).toUpperCase()}`;
}

function banner(text) {
  console.log("\n" + "=".repeat(70));
  console.log(text);
  console.log("=".repeat(70));
}

async function pause(ms = PAUSE) {
  await new Promise((r) => setTimeout(r, ms));
}

async function login(page, username) {
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill(username);
  await page.getByPlaceholder("Enter your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });
  await pause(1200);
}

async function dismissToasts(page) {
  for (const btn of await page.locator('button[aria-label="Dismiss notification"], button:has-text("×")').all()) {
    await btn.click().catch(() => {});
  }
}

async function addStage(page, stageName, quantityG) {
  await page.getByLabel("Stage", { exact: true }).click();
  await page.getByRole("option", { name: stageName, exact: true }).click();
  await pause(500);
  await page.getByLabel(/^Quantity \(g\)/).fill(String(quantityG));
  await pause(700);
  await page.getByRole("button", { name: "Add stage" }).click();
  await pause(1200);
}

// Narrated demo: slow and visible on purpose. For an unattended/fast run:
//   FLOW_HEADLESS=1 FLOW_SLOW_MO_MS=0 FLOW_PAUSE_MS=0 node scripts/full-flow-demo.mjs
const browser = await chromium.launch({ headless: Boolean(process.env.FLOW_HEADLESS), slowMo: SLOW_MO });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

try {
  // ───────────────────────────── PHASE 1 — Goods Receipt ─────────────────────────────
  banner("PHASE 1 — GOODS RECEIPT (as Inventory Manager)\nRecord a supplier delivery of chicken breast into Main Inventory.");
  await login(page, "inventory");
  await page.goto(`${BASE}/dashboard/inventory/new-goods-receipt`);
  await pause();

  await page.getByRole("button", { name: "Add New Line" }).click();
  await pause(1000);

  const receiptDialog = page.getByRole("dialog", { name: "Add New Line" });
  await receiptDialog.locator('input[type="file"][aria-label="Invoice attachment upload"]').setInputFiles({
    name: `kitchen-flow-${Date.now()}.pdf`,
    mimeType: "application/pdf",
    buffer: Buffer.from("%PDF-1.4\n% Kitchen flow browser test\n"),
  });

  await receiptDialog.getByLabel("Supplier dropdown").click();
  await pause(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(700);

  await receiptDialog.getByLabel("Invoice type").click();
  await pause(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(700);

  await receiptDialog.getByLabel("SKU dropdown").click();
  await receiptDialog.getByLabel("SKU dropdown").fill("RAW-CHICKEN-001");
  await page.getByRole("option", { name: /RAW-CHICKEN-001/ }).click();
  await pause(1000);

  await receiptDialog.getByLabel(/Quantity in grams/).fill("100000");
  await pause(600);
  await receiptDialog.getByLabel(/Unit price per gram/).fill("0.02");
  await pause(600);

  const expiryBtn = page.getByRole("button", { name: "Expiry date" });
  if (await expiryBtn.isVisible().catch(() => false)) {
    await expiryBtn.click();
    await pause(500);
    // Calendar opens on the current month; pick a day a few days out so the
    // batch is a valid, non-expired FEFO candidate.
    const expiryDate = new Date(Date.now() + 4 * 24 * 3600 * 1000);
    await selectCalendarDate(page, expiryDate);
    await pause(500);
  }

  await pause(1000);
  await receiptDialog.getByRole("button", { name: "Save", exact: true }).click();
  await receiptDialog.waitFor({ state: "hidden" });

  const receiptResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/factory/goods-receipts",
  );
  await page.getByRole("button", { name: "Save Receipt" }).click();
  const savedReceipt = await receiptResponse;
  if (!savedReceipt.ok()) throw new Error(`Goods receipt failed: ${savedReceipt.status()} ${await savedReceipt.text()}`);
  await page.waitForURL(/\/dashboard\/inventory\/goods-receipts\/saved\?id=/);
  await pause(2000);
  banner("Phase 1 done: 100,000 g of chicken breast received at Factory Main, 0.0200 EGP/g.");

  // ───────────────────────────── PHASE 2 — Kitchen Request ─────────────────────────────
  banner("PHASE 2 — KITCHEN REQUEST (as Kitchen Manager)\nAsk the warehouse to send some of that chicken to Main Kitchen.");
  await login(page, "kitchen");
  await page.goto(`${BASE}/dashboard/kitchen/requests`);
  await pause();
  await dismissToasts(page);
  await pause(500);

  await page.getByRole("button", { name: "New request" }).click();
  await pause(1200);

  await page.getByLabel(/^SKU/).click();
  await page.getByRole("option", { name: /RAW-CHICKEN-001/ }).click();
  await pause(1000);

  await page.getByLabel(/Quantity in grams/).fill("20000");
  await pause(700);

  const needByInput = page.getByLabel(/^Needed by/);
  const tomorrow = new Date(Date.now() + 24 * 3600 * 1000);
  const iso = tomorrow.toISOString().slice(0, 16);
  await needByInput.fill(iso);
  await pause(1000);

  const requestResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/factory/kitchen/requests",
  );
  await page.getByRole("button", { name: "Submit request" }).click();
  const createdRequestResponse = await requestResponse;
  if (!createdRequestResponse.ok()) {
    throw new Error(`Kitchen request failed: ${createdRequestResponse.status()} ${await createdRequestResponse.text()}`);
  }
  const createdRequest = await createdRequestResponse.json();
  const requestId = createdRequest.id;
  if (!requestId) throw new Error("Kitchen request response did not include an id.");
  await pause(2000);
  banner(`Phase 2 done: request ${requestId} for 20,000 g submitted, status Pending GM Approval.`);

  // ───────────────────────────── PHASE 3 — GM Approval ─────────────────────────────
  banner("PHASE 3 — GM APPROVAL (as General Manager)\nApprove the pending kitchen request.");
  await login(page, "gm");
  await page.goto(`${BASE}/dashboard/kitchen/requests`);
  await pause();

  const pendingRow = page.locator("table tbody tr", { hasText: shortId(requestId, "KR") });
  await pendingRow.waitFor({ state: "visible", timeout: 15_000 });
  await pendingRow.scrollIntoViewIfNeeded();
  await pause(1000);
  console.log("Request ID:", requestId);
  // Approve now opens the availability-vs-requested decision dialog rather than firing
  // the approve-full call directly from the row button.
  await pendingRow.getByRole("button", { name: `Decide ${shortId(requestId, "KR")}` }).click();
  const decisionDialog = page.getByRole("dialog");
  await decisionDialog.waitFor({ state: "visible", timeout: 15_000 });
  await pause(1000);
  // Dialog defaults to "Approve available", not "Approve full" — pick the full mode
  // explicitly so the confirm click hits approve-full rather than approve-partial.
  await decisionDialog.getByRole("button", { name: "Approve full", exact: true }).click();
  await pause(500);
  const approvalResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/kitchen/requests/${requestId}/approve-full`,
  );
  await decisionDialog.getByRole("button", { name: "Approve in full" }).click();
  const approvedRequest = await approvalResponse;
  if (!approvedRequest.ok()) throw new Error(`Kitchen approval failed: ${approvedRequest.status()} ${await approvedRequest.text()}`);
  await pause(2000);
  banner("Phase 3 done: request approved.");

  // ───────────────────────────── PHASE 4 — GM Deviation Standard ─────────────────────────────
  banner("PHASE 4 — GM DEVIATION STANDARD (as General Manager)\nSet chicken's allowed ingredient-usage deviation to 3%. Kitchen Managers can explain an excess, but cannot change this standard.");
  await page.goto(`${BASE}/dashboard/skus`);
  await pause();

  await page.getByRole("combobox", { name: "Classification filter" }).click();
  // The deviation standard has to sit on whatever SKU the recipe actually consumes —
  // PREP-CHICKEN-001 (Prepared), not the raw chicken it's prepped from.
  await page.getByRole("option", { name: "Prepared", exact: true }).click();
  const chickenSkuRow = page.locator("table tbody tr", { hasText: "PREP-CHICKEN-001" }).first();
  await chickenSkuRow.getByRole("button", { name: "Edit SKU" }).click();

  const editSkuDialog = page.getByRole("dialog", { name: "Edit SKU" });
  await editSkuDialog.getByLabel("Allowed ingredient deviation (%)").fill("3");
  await editSkuDialog.getByRole("button", { name: "Save", exact: true }).click();
  await editSkuDialog.waitFor({ state: "hidden" });
  await pause(1500);
  banner("Phase 4 done: PREP-CHICKEN-001 now flags actual usage more than 3% away from plan.");

  banner("PHASE 4B — REPEATABLE RECIPE\nCreate a unique chicken-only recipe so this run never depends on mutable seed stock for other ingredients.");
  await page.goto(`${BASE}/dashboard/production/recipes`);
  await page.getByRole("button", { name: "Create Recipe" }).click();
  const recipeDialog = page.getByRole("dialog", { name: "Create Recipe" });
  await recipeDialog.locator("#create-recipe-name").fill(recipeName);
  await recipeDialog.locator("#create-recipe-category").fill("Browser verification");
  await recipeDialog.getByLabel("Output SKU", { exact: true }).click();
  await page.getByRole("option", { name: /FIN-CHICKEN-BIRYANI/ }).click();
  await recipeDialog.locator("#create-recipe-expected-cooking-loss").fill("0.15");
  await recipeDialog.locator("#create-recipe-expected-freezing-loss").fill("0.02");
  await recipeDialog.getByLabel("Ingredient SKU 1").click();
  // Recipe BOM lines must be "Prepared"-classification SKUs, not raw — the raw batch is
  // converted to PREP-CHICKEN-001 in the Kitchen Prep step (Phase 7) before it can be used.
  await page.getByRole("option", { name: /PREP-CHICKEN-001/ }).click();
  await recipeDialog.locator("#create-recipe-0-quantity").fill("1");
  await recipeDialog.getByLabel("Loss carrier 1").check();
  const recipeResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/factory/recipes",
  );
  await recipeDialog.getByRole("button", { name: "Create Recipe", exact: true }).click();
  const createdRecipe = await recipeResponse;
  if (!createdRecipe.ok()) throw new Error(`Create recipe failed: ${createdRecipe.status()} ${await createdRecipe.text()}`);
  await recipeDialog.waitFor({ state: "hidden" });
  banner(`Phase 4B done: ${recipeName} produces FIN-CHICKEN-BIRYANI from chicken only.`);

  // ───────────────────────────── PHASE 5 — FEFO Dispatch ─────────────────────────────
  banner("PHASE 5 — FEFO DISPATCH (as Inventory Manager)\nDispatch the approved request; FEFO picks the batch, priced at its own rate.");
  await login(page, "inventory");
  await page.goto(`${BASE}/dashboard/inventory/kitchen-dispatch-queue`);
  await pause();

  const dispatchRow = page.locator("table tbody tr", { hasText: shortId(requestId, "KR") });
  await dispatchRow.scrollIntoViewIfNeeded();
  await pause(1000);
  await dispatchRow.getByRole("link", { name: "Record dispatch" }).click();
  await pause(2000);

  const loadPickListBtn = page.getByRole("button", { name: "Load pick list" });
  if (await loadPickListBtn.isVisible().catch(() => false)) {
    await loadPickListBtn.click();
    await pause(1500);
  }

  await page.locator("table").last().scrollIntoViewIfNeeded().catch(() => {});
  await pause(1500);

  await page.getByRole("button", { name: "Confirm Dispatch" }).click();
  await pause(2000);
  banner("Phase 5 done: dispatch confirmed, status DISPATCHED, voucher generated.");

  // ───────────────────────────── PHASE 6 — Delivery Confirmation ─────────────────────────────
  banner("PHASE 6 — DELIVERY CONFIRMATION (as Kitchen Manager)\nConfirm the kitchen actually received the stock.");
  await login(page, "kitchen");
  await page.goto(`${BASE}/dashboard/kitchen/deliveries`);
  await pause();

  const deliveryRow = page.locator("table tbody tr", { hasText: shortId(requestId, "KR") });
  await deliveryRow.waitFor({ state: "visible", timeout: 15_000 });
  await deliveryRow.scrollIntoViewIfNeeded();
  await pause(1000);
  const confirmationResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/kitchen/requests/${requestId}/confirm-receipt`,
  );
  await deliveryRow.getByRole("button", { name: "Confirm" }).click();
  const confirmedDelivery = await confirmationResponse;
  if (!confirmedDelivery.ok()) {
    throw new Error(`Delivery confirmation failed: ${confirmedDelivery.status()} ${await confirmedDelivery.text()}`);
  }
  await pause(2000);
  banner("Phase 6 done: delivery confirmed, stock now on hand in Main Kitchen.");

  await page.goto(`${BASE}/dashboard/kitchen/stock`);
  await pause(2500);

  // ───────────────────────────── PHASE 7 — Prep Loss ─────────────────────────────
  banner("PHASE 7 — PREP LOSS (as Kitchen Manager)\nWeigh the batch after trimming; watch the rate rise while the money stays put.");
  await page.goto(`${BASE}/dashboard/kitchen/prep`);
  await pause();

  await page.getByLabel("Ingredient", { exact: true }).click();
  await pause(700);
  // Pick the freshest (most recently received) chicken batch entry from the dropdown.
  await page.getByRole("option", { name: /RAW-CHICKEN-001/ }).last().click();
  await pause(1500);

  // Record is disabled until a Prepared output SKU is chosen — this converts the raw
  // batch into PREP-CHICKEN-001, which is what the recipe (Phase 4B) actually consumes.
  await page.getByLabel("Prepared output SKU", { exact: true }).click();
  await pause(500);
  await page.getByRole("option", { name: /PREP-CHICKEN-001/ }).click();
  await pause(1000);

  const rows = page.locator("table tbody tr");
  const rowCount = await rows.count();
  let targetRow = rows.last();
  for (let i = 0; i < rowCount; i++) {
    const weighIn = await rows.nth(i).locator("td").nth(1).innerText().catch(() => "");
    if (weighIn.includes("20,000")) {
      targetRow = rows.nth(i);
      break;
    }
  }
  await targetRow.scrollIntoViewIfNeeded();
  await pause(1000);
  // Two inputs per row now: "Raw input" (defaults to the full remaining batch) and
  // "Prepared output" (the trimmed weight) — only the latter needs filling.
  await targetRow.getByLabel("Prepared output", { exact: true }).fill("16000");
  await pause(1500);
  await targetRow.getByRole("button", { name: "Create batch" }).click();
  await pause(2200);
  banner("Phase 7 done: 20,000 g trimmed to 16,000 g; rate rose from 0.0200 to 0.0250 EGP/g.");

  // ───────────────────────────── PHASE 8 — Production Batch ─────────────────────────────
  banner("PHASE 8 — PRODUCTION BATCH (as Kitchen Manager)\nCreate a batch from a recipe with chicken explicitly declared as its mandatory loss carrier, record all four stages, then consume real weighed ingredients.");
  await page.goto(`${BASE}/dashboard/production/batches`);
  await pause();

  await page.getByRole("button", { name: "Create New Batch" }).click();
  await pause(1200);

  await page.getByLabel("Recipe version").click();
  await page.getByRole("option", { name: new RegExp(recipeName) }).click();
  await pause(1000);

  const derivedOutputSku = page.getByLabel("Output SKU", { exact: true });
  if (!/FIN-CHICKEN-BIRYANI/.test(await derivedOutputSku.innerText())) {
    throw new Error("Selecting the recipe did not derive FIN-CHICKEN-BIRYANI as its output SKU.");
  }
  await pause(1000);

  // Output location is a required field the "Create batch" button silently stays
  // disabled without — it defaults to the current kitchen's locations if any exist.
  await page.getByLabel("Output location", { exact: true }).click();
  await pause(500);
  await page.getByRole("option").first().click();
  await pause(1000);

  // Planned output quantity is no longer entered at creation — actual output is now
  // derived from the RECEIVING/PREPARATION/COOKING/FREEZING stage weigh-ins recorded below.
  const createBatchResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === "/api/factory/production-batches",
  );
  await page.getByRole("button", { name: "Create batch" }).click();
  await pause(1500);

  const duplicateDialog = page.getByRole("dialog").filter({ hasText: "Possible duplicate batch" });
  if (await duplicateDialog.isVisible().catch(() => false)) {
    banner("A similar in-progress batch already exists — confirming 'Create anyway'.");
    await duplicateDialog.getByRole("button", { name: "Create anyway" }).click();
    await pause(1500);
  }

  const createdBatchResponse = await createBatchResponse;
  if (!createdBatchResponse.ok()) throw new Error(`Create batch failed: ${createdBatchResponse.status()} ${await createdBatchResponse.text()}`);
  const createdBatch = await createdBatchResponse.json();
  const batchId = createdBatch.id;
  const batchCode = createdBatch.batchCode;
  console.log("Batch ID:", batchId, "| Batch code:", batchCode);

  banner("Recording the four production stages: RECEIVING -> PREPARATION -> COOKING -> FREEZING");
  await addStage(page, "RECEIVING", 10200);
  await addStage(page, "PREPARATION", 9700);
  await addStage(page, "COOKING", 9200);
  await addStage(page, "FREEZING", 8000);
  await pause(1500);

  await page.getByRole("button", { name: "Next", exact: true }).click();
  await pause(1500);

  banner("Weighing in real ingredient quantities for the Consume step.");
  const consume = {
    // 9,500 g is 5% below the 10,000 g plan, exceeding the GM's 3% standard.
    "PREP-CHICKEN-001": "9500",
  };
  const consumeRows = page.locator("table tbody tr");
  const consumeRowCount = await consumeRows.count();
  for (let i = 0; i < consumeRowCount; i++) {
    const row = consumeRows.nth(i);
    const label = (await row.locator("td").first().innerText()).trim();
    const code = Object.keys(consume).find((c) => label.startsWith(c));
    if (code) {
      await row.locator("input[type=number]").fill(consume[code]);
      await pause(500);
    }
  }
  await pause(1500);

  await page.getByRole("button", { name: "Consume Ingredients" }).click();

  // Consume -> Deviations is always a step in this wizard (not conditional), but
  // the page takes a moment to recompute cost/deviations, so wait for the button
  // to actually appear rather than checking instantly.
  const nextFinalizeBtn = page.getByRole("button", { name: "Next: Finalize" });
  await nextFinalizeBtn.waitFor({ state: "visible", timeout: 15000 });
  await pause(1000);

  banner("Chicken usage exceeded its allowed 3% deviation. The Kitchen Manager must explain it and attach evidence before finalization.");
  await page.getByLabel("Acknowledgment reason").fill(
    "Chicken usage was 5% below plan; scale ticket and prep-loss record reviewed.",
  );
  await page.getByLabel("Supporting evidence").setInputFiles({
    name: "scale-ticket.png",
    mimeType: "image/png",
    buffer: Buffer.from("89504e470d0a1a0a", "hex"),
  });
  const ackBtn = page.getByRole("button", { name: "Submit explanation" });
  await ackBtn.waitFor({ state: "visible" });
  await ackBtn.click();

  banner("PHASE 9 — FINALIZE IS BLOCKED\nTry to finalize before the GM resolves the discrepancy. The backend must refuse it.");
  const finalizeBtn = page.getByRole("button", { name: "Finalize", exact: true }).last();
  await finalizeBtn.waitFor({ state: "visible" });
  await pause(1500);
  await finalizeBtn.click();
  const confirmFinalizeBtn = page.getByRole("dialog").getByRole("button", { name: "Finalize", exact: true });
  const blockedFinalizeResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/production-batches/${batchId}/finalize`,
  );
  await confirmFinalizeBtn.click();
  const blockedFinalize = await blockedFinalizeResponse;
  if (blockedFinalize.status() !== 409) {
    throw new Error(`Finalize before GM resolution should return 409, got ${blockedFinalize.status()}`);
  }
  banner("Finalize correctly blocked until GM resolution.");

  // ───────────────────────────── PHASE 10 — GM Exception Review ─────────────────────────────
  banner("PHASE 10 — GM EXCEPTION REVIEW\nInspect the Kitchen Manager's explanation and evidence, resolve the case, then return as Kitchen Manager to finalize.");
  await login(page, "gm");
  await page.goto(`${BASE}/dashboard/production/exceptions`);
  await page.getByRole("heading", { name: "Yield & Discrepancy Exceptions" }).waitFor();
  await pause(1800);

  await page.getByRole("tab", { name: "Awaiting GM review" }).click();
  const exceptionRow = page.locator("table tbody tr", { hasText: batchCode });
  await exceptionRow.getByRole("button", { name: "Review exception" }).click();
  await page.getByText("Chicken usage was 5% below plan; scale ticket and prep-loss record reviewed.").waitFor();
  await pause(1800);

  await page.getByLabel("GM review note").fill(
    "Explanation and scale evidence reviewed; discrepancy is documented and accepted.",
  );
  await page.getByRole("button", { name: "Resolve", exact: true }).click();
  await page.getByText("Explanation and scale evidence reviewed; discrepancy is documented and accepted.").waitFor();
  await pause(2200);

  banner("PHASE 11 — FINALIZE AFTER RESOLUTION\nReturn as Kitchen Manager and book the resolved batch into finished stock.");
  await login(page, "kitchen");
  await page.goto(`${BASE}/dashboard/production/batches/${batchId}`);
  const resolvedFinalizeBtn = page.getByRole("button", { name: "Finalize", exact: true }).last();
  await resolvedFinalizeBtn.waitFor({ state: "visible", timeout: 15000 });
  await resolvedFinalizeBtn.click();
  const finalResponse = page.waitForResponse((response) =>
    response.request().method() === "POST"
    && new URL(response.url()).pathname === `/api/factory/production-batches/${batchId}/finalize`,
  );
  await page.getByRole("dialog").getByRole("button", { name: "Finalize", exact: true }).click();
  const finalized = await finalResponse;
  if (!finalized.ok()) throw new Error(`Finalize after resolution failed: ${finalized.status()} ${await finalized.text()}`);
  await pause(3000);

  banner("FLOW COMPLETE — the batch is finalized and its discrepancy is resolved with a complete Kitchen Manager and GM accountability trail.");
} catch (err) {
  console.error("\nERROR — the script stopped here so you can see the exact page state:\n", err);
  await pause(60000); // keep the browser open for a minute so you can look around after a failure
} finally {
  // Comment out the next line if you want the browser to stay open after a successful run too.
  await browser.close();
}
