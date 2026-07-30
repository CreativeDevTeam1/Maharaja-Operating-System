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
const SLOW_MO = 550; // ms between every simulated action - tune to taste
const PAUSE = 2200; // ms to sit still after a meaningful step so you can read the screen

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

const browser = await chromium.launch({ headless: false, slowMo: SLOW_MO });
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

  await page.getByLabel("Supplier dropdown").click();
  await pause(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(700);

  await page.getByLabel("Invoice type").click();
  await pause(500);
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(700);

  await page.getByLabel("SKU dropdown").click();
  await page.getByLabel("SKU dropdown").fill("chicken");
  await page.keyboard.press("ArrowDown");
  await page.keyboard.press("Enter");
  await pause(1000);

  await page.getByLabel(/Quantity in grams/).fill("100000");
  await pause(600);
  await page.getByLabel(/Unit price per gram/).fill("0.02");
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
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await pause(1500);

  const saveReceiptBtn = page.getByRole("button", { name: "Save Receipt" });
  if (await saveReceiptBtn.isVisible().catch(() => false)) {
    await saveReceiptBtn.click();
  }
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

  await page.getByRole("button", { name: "Submit request" }).click();
  await pause(2000);
  banner("Phase 2 done: request for 20,000 g submitted, status Pending GM Approval.");

  // ───────────────────────────── PHASE 3 — GM Approval ─────────────────────────────
  banner("PHASE 3 — GM APPROVAL (as General Manager)\nApprove the pending kitchen request.");
  await login(page, "gm");
  await page.goto(`${BASE}/dashboard/kitchen/requests`);
  await pause();

  const pendingRow = page.locator("table tbody tr", { hasText: "Pending GM Approval" }).first();
  await pendingRow.scrollIntoViewIfNeeded();
  await pause(1000);
  // The request ID is the first cell — capture it so Phase 5 can find this exact
  // request again (the dispatch queue usually lists several approved requests).
  const requestId = (await pendingRow.locator("td").first().innerText()).trim();
  console.log("Request ID:", requestId);
  // Approve action is the highlighted (filled) button in the row's action group.
  await pendingRow.locator("button").nth(1).click();
  await pause(2000);
  banner("Phase 3 done: request approved.");

  // ───────────────────────────── PHASE 4 — GM Deviation Standard ─────────────────────────────
  banner("PHASE 4 — GM DEVIATION STANDARD (as General Manager)\nSet chicken's allowed ingredient-usage deviation to 3%. Kitchen Managers can explain an excess, but cannot change this standard.");
  await page.goto(`${BASE}/dashboard/skus`);
  await pause();

  await page.getByRole("combobox", { name: "Classification filter" }).click();
  await page.getByRole("option", { name: "Raw", exact: true }).click();
  const chickenSkuRow = page.locator("table tbody tr", { hasText: "RAW-CHICKEN-001" }).first();
  await chickenSkuRow.getByRole("button", { name: "Edit SKU" }).click();

  const editSkuDialog = page.getByRole("dialog", { name: "Edit SKU" });
  await editSkuDialog.getByLabel("Allowed ingredient deviation (%)").fill("3");
  await editSkuDialog.getByRole("button", { name: "Save", exact: true }).click();
  await editSkuDialog.waitFor({ state: "hidden" });
  await pause(1500);
  banner("Phase 4 done: RAW-CHICKEN-001 now flags actual usage more than 3% away from plan.");

  // ───────────────────────────── PHASE 5 — FEFO Dispatch ─────────────────────────────
  banner("PHASE 5 — FEFO DISPATCH (as Inventory Manager)\nDispatch the approved request; FEFO picks the batch, priced at its own rate.");
  await login(page, "inventory");
  await page.goto(`${BASE}/dashboard/inventory/kitchen-dispatch-queue`);
  await pause();

  const dispatchRow = page.locator("table tbody tr", { hasText: requestId });
  await dispatchRow.scrollIntoViewIfNeeded();
  await pause(1000);
  await dispatchRow.getByRole("link", { name: "Record dispatch" }).click();
  await pause(2000);

  const loadPickListBtn = page.getByRole("button", { name: "Load pick list" });
  if (await loadPickListBtn.isVisible().catch(() => false)) {
    await loadPickListBtn.click();
    await pause(1500);
  }

  await page.locator("table").last().scrollIntoViewIfNeeded();
  await pause(1500);

  await page.getByRole("button", { name: "Confirm Dispatch" }).click();
  await pause(2000);
  banner("Phase 5 done: dispatch confirmed, status DISPATCHED, voucher generated.");

  // ───────────────────────────── PHASE 6 — Delivery Confirmation ─────────────────────────────
  banner("PHASE 6 — DELIVERY CONFIRMATION (as Kitchen Manager)\nConfirm the kitchen actually received the stock.");
  await login(page, "kitchen");
  await page.goto(`${BASE}/dashboard/kitchen/deliveries`);
  await pause();

  const deliveryRow = page.locator("table tbody tr").first();
  if (await deliveryRow.isVisible().catch(() => false)) {
    await deliveryRow.scrollIntoViewIfNeeded();
    await pause(1000);
    await deliveryRow.locator("button").last().click(); // confirm/accept action
    await pause(2000);
  }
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
  await targetRow.locator("input").fill("16000");
  await pause(1500);
  await targetRow.getByRole("button", { name: "Record" }).click();
  await pause(2200);
  banner("Phase 7 done: 20,000 g trimmed to 16,000 g; rate rose from 0.0200 to 0.0250 EGP/g.");

  // ───────────────────────────── PHASE 8 — Production Batch ─────────────────────────────
  banner("PHASE 8 — PRODUCTION BATCH (as Kitchen Manager)\nCreate a batch from a recipe with chicken explicitly declared as its mandatory loss carrier, record all four stages, then consume real weighed ingredients.");
  await page.goto(`${BASE}/dashboard/production/batches`);
  await pause();

  await page.getByRole("button", { name: "Create New Batch" }).click();
  await pause(1200);

  await page.getByLabel("Recipe version").click();
  await page.getByRole("option", { name: /Chicken Biryani Family Pack/ }).click();
  await pause(1000);

  await page.getByLabel("Output SKU").click();
  await page.getByRole("option", { name: /FIN-CHICKEN-BIRYANI/ }).click();
  await pause(1000);

  await page.getByLabel(/Planned output/).fill("10000");
  await pause(1000);

  await page.getByRole("button", { name: "Create batch" }).click();
  await pause(1500);

  const duplicateDialog = page.getByRole("dialog").filter({ hasText: "Possible duplicate batch" });
  if (await duplicateDialog.isVisible().catch(() => false)) {
    banner("A similar in-progress batch already exists — confirming 'Create anyway'.");
    await duplicateDialog.getByRole("button", { name: "Create anyway" }).click();
    await pause(1500);
  }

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
    "RAW-RICE-001": "5200",
    // 2,850 g is 5% below the 3,000 g plan, exceeding the GM's 3% standard.
    "RAW-CHICKEN-001": "2850",
    "RAW-ONION-001": "800",
    "RAW-TOMATO-PASTE": "600",
    "RAW-GHEE-001": "400",
    // The repeatable fixture carries 100 g in this kitchen; never ask the
    // production transaction to consume stock the kitchen does not hold.
    "RAW-SPICE-MIX": "100",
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

  banner("PHASE 9 — FINALIZE\nAttribute shrink to the mandatory chicken carrier and lock in cost. The explanation stays separate from stock and costing.");
  const finalizeBtn = page.getByRole("button", { name: "Finalize", exact: true }).last();
  await finalizeBtn.waitFor({ state: "visible" });
  await pause(1500);
  await finalizeBtn.click();
  await pause(1000);
  const confirmFinalizeBtn = page.getByRole("dialog").getByRole("button", { name: "Finalize", exact: true });
  if (await confirmFinalizeBtn.isVisible().catch(() => false)) {
    await confirmFinalizeBtn.click();
  }
  await pause(3000);

  // ───────────────────────────── PHASE 10 — GM Exception Review ─────────────────────────────
  banner("PHASE 10 — GM EXCEPTION REVIEW\nOpen the yield and discrepancy queue, inspect the Kitchen Manager's explanation and evidence, then resolve the case.");
  await login(page, "gm");
  await page.goto(`${BASE}/dashboard/production/exceptions`);
  await page.getByRole("heading", { name: "Yield & Discrepancy Exceptions" }).waitFor();
  await pause(1800);

  await page.getByRole("tab", { name: "Awaiting GM review" }).click();
  const exceptionRow = page.locator("table tbody tr").first();
  await exceptionRow.getByRole("button", { name: "Review exception" }).click();
  await page.getByText("Chicken usage was 5% below plan; scale ticket and prep-loss record reviewed.").waitFor();
  await pause(1800);

  await page.getByLabel("GM review note").fill(
    "Explanation and scale evidence reviewed; discrepancy is documented and accepted.",
  );
  await page.getByRole("button", { name: "Resolve", exact: true }).click();
  await page.getByText("Explanation and scale evidence reviewed; discrepancy is documented and accepted.").waitFor();
  await pause(2200);

  banner("FLOW COMPLETE — the batch is finalized and its discrepancy is resolved with a complete Kitchen Manager and GM accountability trail.");
} catch (err) {
  console.error("\nERROR — the script stopped here so you can see the exact page state:\n", err);
  await pause(60000); // keep the browser open for a minute so you can look around after a failure
} finally {
  // Comment out the next line if you want the browser to stay open after a successful run too.
  await browser.close();
}
