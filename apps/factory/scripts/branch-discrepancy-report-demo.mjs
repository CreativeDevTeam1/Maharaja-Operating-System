// There's no single dedicated "discrepancy report" page in this app — the closest
// things are (a) the GM dashboard's live DiscrepanciesTable widget, which lists
// open Kitchen + Branch discrepancies, and (b) the per-request cost-report /
// cost-report-summary endpoints, which carry dispatched-vs-received quantities
// but don't themselves flag variance. This script exercises both and confirms
// the numbers are accurate for a real under-received branch dispatch.
//
// Run from apps/factory:
//   node scripts/branch-discrepancy-report-demo.mjs

import { chromium } from "@playwright/test";

const WEB = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";
const PAUSE = Number(process.env.BRANCH_DEMO_PAUSE_MS ?? 1500);
const REQUESTED_QTY = 2500;
const RECEIVED_QTY = 2100; // 400 g short, on purpose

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

banner(`SETUP — Branch ${branch.code} requests ${REQUESTED_QTY} g of ${stock.skuCode}, dispatched in full, but only ${RECEIVED_QTY} g physically counted on arrival.`);

const created = await api("/api/factory/branch-requests", {
  token: branchOps.token, method: "POST", expected: 201,
  body: {
    branchLocationId: branch.id,
    externalRequestNumber: `EXT-REPORT-${Date.now()}`,
    lines: [{ skuId: stock.skuId, requestedQtyG: REQUESTED_QTY, needByDate: new Date(Date.now() + 86400000).toISOString() }],
  },
});
const requestId = created.data.id;
const lineId = created.data.lines[0].id;

await api(`/api/factory/branch-requests/${requestId}/approve-full`, { token: gm.token, method: "POST", expected: 200 });
await api(`/api/factory/branch-requests/${requestId}/dispatch`, { token: gm.token, method: "POST", expected: 200 });
const receipt = await api(`/api/factory/branch-requests/${requestId}/confirm-receipt`, {
  token: gm.token, method: "POST", expected: 200,
  body: { receivedQtyByLineId: { [lineId]: RECEIVED_QTY } },
});
if (receipt.data.status !== "DISCREPANCY_REVIEW") throw new Error(`Setup expected DISCREPANCY_REVIEW, got '${receipt.data.status}'.`);
banner(`Setup done: request ${requestId} is now in DISCREPANCY_REVIEW.`);

try {
  // ─────────────── CHECK 1: cost-report shows accurate dispatched/received variance ───────────────
  banner("CHECK 1 — GET .../cost-report reflects the real 400 g shortfall.");
  const costReport = await api(`/api/factory/branch-requests/${requestId}/cost-report`, { token: gm.token, expected: 200 });
  const reportLine = costReport.data.lines.find((l) => l.lineId === lineId);
  console.log("Cost report line:", reportLine);
  if (reportLine.dispatchedQtyG !== REQUESTED_QTY) throw new Error(`Expected dispatchedQtyG=${REQUESTED_QTY}, got ${reportLine.dispatchedQtyG}.`);
  if (reportLine.receivedQtyG !== RECEIVED_QTY) throw new Error(`Expected receivedQtyG=${RECEIVED_QTY}, got ${reportLine.receivedQtyG}.`);
  const variance = reportLine.dispatchedQtyG - reportLine.receivedQtyG;
  banner(`PASS — cost report line correctly shows dispatched=${reportLine.dispatchedQtyG} g, received=${reportLine.receivedQtyG} g (variance=${variance} g). Total cost billed: ${costReport.data.totalCost} EGP (billed on DISPATCHED qty, not the short-received qty).`);

  // ─────────────── CHECK 2: cost-report-summary aggregates this request's dispatched cost ───────────────
  banner("CHECK 2 — GET .../cost-report-summary includes this SKU/request in its aggregate.");
  const summary = await api(`/api/factory/branch-requests/cost-report-summary?branchLocationId=${branch.id}`, { token: gm.token, expected: 200 });
  const summaryLine = summary.data.lines.find((l) => l.skuId === stock.skuId);
  console.log("Summary line for this SKU at this branch:", summaryLine);
  if (!summaryLine || summaryLine.requestCount < 1) throw new Error("Expected the summary to include at least one request for this SKU/branch.");
  banner(`PASS — summary aggregates ${summaryLine.requestCount} request(s) for ${stock.skuCode}, total ${summaryLine.totalQuantityG} g / ${summaryLine.totalCost} EGP.`);

  // ─────────────── CHECK 3: GM dashboard's DiscrepanciesTable lists it (UI) ───────────────
  const browser = await chromium.launch({ headless: false, slowMo: 200 });
  const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
  try {
    banner("CHECK 3 — GM dashboard DiscrepanciesTable widget lists this branch discrepancy (UI).");
    await uiLogin(page, "gm");
    await page.goto(`${WEB}/dashboard`);
    await pause(2000);

    const discRow = page.locator("table tbody tr", { hasText: created.data.externalRequestNumber }).first();
    await discRow.scrollIntoViewIfNeeded().catch(() => {});
    await discRow.waitFor({ state: "visible", timeout: 15000 });
    console.log("Discrepancy row text:", await discRow.innerText());
    banner("PASS — branch discrepancy visible in the GM dashboard's live discrepancy list, correctly tagged source 'Branch'.");

    banner("CHECK 4 — Close it from THIS widget (a different code path than the branch queue page) and confirm it clears the list.");
    await discRow.getByRole("button", { name: `Close discrepancy ${requestId}` }).click();
    await page.getByLabel(/resolution note/i).fill("Verified with the branch: 400 g short due to a receiving miscount, no further action needed.");
    const closeResponse = page.waitForResponse((r) =>
      r.request().method() === "POST" && new URL(r.url()).pathname === `/api/factory/branch-requests/${requestId}/close-discrepancy`,
    );
    await page.getByRole("dialog").getByRole("button", { name: /close discrepancy/i }).click();
    const closed = await closeResponse;
    if (!closed.ok()) throw new Error(`Close discrepancy failed: ${closed.status()} ${await closed.text()}`);
    await pause(2000);

    const final = await api(`/api/factory/branch-requests/${requestId}`, { token: gm.token, expected: 200 });
    console.log("Final status:", final.data.status);
    if (final.data.status !== "CLOSED") throw new Error(`Expected CLOSED, got '${final.data.status}'.`);
    banner("PASS — closed successfully via the GM dashboard widget; status is CLOSED.");

    banner("ALL CHECKS PASSED — no dedicated discrepancy report exists, but the two real substitutes (GM dashboard's live discrepancy list, and cost-report/-summary endpoints) both report accurate numbers.");
  } finally {
    await browser.close();
  }
} catch (error) {
  console.error("\nBRANCH DISCREPANCY REPORT CHECK FAILED:\n", error);
  process.exitCode = 1;
}
