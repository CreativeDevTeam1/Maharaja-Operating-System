// Branch Direct Distribution — attempts to get MORE stock out than was approved.
// The dispatch endpoint takes no quantity at all (always dispatches exactly
// line.ApprovedQtyG server-side), so "dispatch more than approved" reduces to
// three concrete attacks, all tested directly against the API:
//   1. Approve more than was requested.
//   2. Dispatch a request that was never approved.
//   3. Dispatch the same already-dispatched request a second time (double-deduction).
//
// Run from apps/factory:
//   node scripts/branch-overdispatch-demo.mjs

const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";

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

const gm = await login("gm");
const branchOps = await login("branch-ops");

const locations = (await api("/api/factory/locations?limit=50", { token: gm.token })).data;
const branch = locations.find((l) => /^BRANCH-/.test(l.code));
const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
  .filter((row) => row.locationCode === "FACTORY-MAIN" && row.classification === "Raw" && row.quantityG > 20000)
  .sort((a, b) => b.quantityG - a.quantityG)[0];

try {
  // ─────────────── ATTACK 1: approve more than requested ───────────────
  banner("ATTACK 1 — GM tries to approve MORE than the branch actually requested.");
  const req1 = await api("/api/factory/branch-requests", {
    token: branchOps.token, method: "POST", expected: 201,
    body: {
      branchLocationId: branch.id,
      externalRequestNumber: `EXT-OVERAPPROVE-${Date.now()}`,
      lines: [{ skuId: stock.skuId, requestedQtyG: 1000, needByDate: new Date(Date.now() + 86400000).toISOString() }],
    },
  });
  const line1 = req1.data.lines[0];
  const overApprove = await api(`/api/factory/branch-requests/${req1.data.id}/approve-partial`, {
    token: gm.token, method: "POST",
    body: { approvedQtyByLineId: { [line1.id]: 5000 }, reason: "Testing over-approval — should be rejected." },
  });
  if (overApprove.status !== 409) throw new Error(`Expected 409 for over-approval (5000 g approved on a 1000 g request), got ${overApprove.status}: ${JSON.stringify(overApprove.data)}`);
  banner(`PASS — over-approval rejected (409): "${overApprove.data.message}"`);

  // ─────────────── ATTACK 2: dispatch a request that was never approved ───────────────
  banner("ATTACK 2 — Try to dispatch a SUBMITTED (not yet approved) branch request.");
  const dispatchUnapproved = await api(`/api/factory/branch-requests/${req1.data.id}/dispatch`, {
    token: gm.token, method: "POST",
  });
  if (dispatchUnapproved.status !== 409) throw new Error(`Expected 409 dispatching an unapproved request, got ${dispatchUnapproved.status}: ${JSON.stringify(dispatchUnapproved.data)}`);
  banner(`PASS — dispatch of an unapproved request rejected (409): "${dispatchUnapproved.data.message}"`);

  // ─────────────── ATTACK 3: dispatch the same request twice (double-deduction) ───────────────
  banner("ATTACK 3 — Approve, dispatch once (should succeed), then dispatch AGAIN (should be blocked, not double-deduct stock).");
  const req2 = await api("/api/factory/branch-requests", {
    token: branchOps.token, method: "POST", expected: 201,
    body: {
      branchLocationId: branch.id,
      externalRequestNumber: `EXT-DOUBLEDISPATCH-${Date.now()}`,
      lines: [{ skuId: stock.skuId, requestedQtyG: 2000, needByDate: new Date(Date.now() + 86400000).toISOString() }],
    },
  });
  const line2 = req2.data.lines[0];
  await api(`/api/factory/branch-requests/${req2.data.id}/approve-full`, { token: gm.token, method: "POST", expected: 200 });

  const stockBefore = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN").quantityG;

  const firstDispatch = await api(`/api/factory/branch-requests/${req2.data.id}/dispatch`, { token: gm.token, method: "POST" });
  if (!firstDispatch.data || firstDispatch.status !== 200) throw new Error(`First dispatch should succeed, got ${firstDispatch.status}: ${JSON.stringify(firstDispatch.data)}`);
  banner("First dispatch succeeded as expected (DISPATCHED).");

  const secondDispatch = await api(`/api/factory/branch-requests/${req2.data.id}/dispatch`, { token: gm.token, method: "POST" });
  if (secondDispatch.status !== 409) throw new Error(`Expected 409 on a second dispatch of an already-DISPATCHED request, got ${secondDispatch.status}: ${JSON.stringify(secondDispatch.data)}`);
  banner(`PASS — second dispatch attempt rejected (409): "${secondDispatch.data.message}"`);

  const stockAfter = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((row) => row.skuId === stock.skuId && row.locationCode === "FACTORY-MAIN").quantityG;
  const actualDeduction = stockBefore - stockAfter;
  console.log(`Stock before: ${stockBefore} g, after both dispatch attempts: ${stockAfter} g (deducted ${actualDeduction} g)`);
  if (Math.abs(actualDeduction - 2000) > 0.01) {
    throw new Error(`Expected exactly 2,000 g deducted (single dispatch), got ${actualDeduction} g — possible double-deduction.`);
  }
  banner("PASS — stock deducted exactly once (2,000 g), the blocked second dispatch did not touch inventory at all.");

  banner("ALL OVER-DISPATCH ATTACKS BLOCKED — approval bounds, dispatch-requires-approval, and dispatch-is-single-use all hold.");
} catch (error) {
  console.error("\nOVER-DISPATCH DEMO FAILED:\n", error);
  process.exitCode = 1;
}
