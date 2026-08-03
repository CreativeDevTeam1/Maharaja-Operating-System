// Permission-boundary checks, hit directly against the API (no UI needed —
// these are 403/409 checks, faster and unambiguous over HTTP).
//
// Run from apps/factory:
//   node scripts/permission-boundary-demo.mjs
//
// Requires backend on http://localhost:5087, already running.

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
  const { data } = await api("/api/factory/auth/login", {
    method: "POST",
    body: { username, password: PASSWORD },
  });
  return data;
}

const gm = await login("gm");
const kitchen = await login("kitchen");
const inventory = await login("inventory");

try {
  // ─────────────── CHECK 1: KM cannot set yield-loss standards on a recipe ───────────────
  banner("CHECK 1 — Kitchen Manager tries to set yield-loss standards on a new recipe.\nOnly a General Manager may set ExpectedCookingLossFactor / ExpectedFreezingLossFactor / YieldTolerance.");
  const skus = (await api("/api/factory/skus?classification=Raw&limit=5", { token: kitchen.token })).data;
  const outputSkus = (await api("/api/factory/skus?classification=Finished&limit=5", { token: kitchen.token })).data;
  const rawSku = skus[0];
  const outputSku = outputSkus[0];

  const blockedRecipe = await api("/api/factory/recipes", {
    token: kitchen.token,
    method: "POST",
    body: {
      name: `Permission Check ${Date.now()}`,
      category: "Permission check",
      isPublic: true,
      outputSkuId: outputSku.id,
      expectedCookingLossFactor: 0.15, // non-zero -> should be rejected for a KM
      expectedFreezingLossFactor: 0,
      yieldTolerance: null,
      bomLines: [{ ingredientItemId: rawSku.id, quantityPerUnit: 1, isPrimary: true }],
    },
  });
  if (blockedRecipe.status !== 403) {
    throw new Error(`Expected 403 when KM sets a yield-loss standard, got ${blockedRecipe.status}: ${JSON.stringify(blockedRecipe.data)}`);
  }
  banner(`PASS — KM was blocked (403) from setting yield-loss standards.`);

  // Sanity: the same recipe with NO yield-loss standards should succeed for a KM.
  const allowedRecipe = await api("/api/factory/recipes", {
    token: kitchen.token,
    method: "POST",
    expected: 201,
    body: {
      name: `Permission Check OK ${Date.now()}`,
      category: "Permission check",
      isPublic: true,
      outputSkuId: outputSku.id,
      expectedCookingLossFactor: 0,
      expectedFreezingLossFactor: 0,
      yieldTolerance: null,
      bomLines: [{ ingredientItemId: rawSku.id, quantityPerUnit: 1, isPrimary: true }],
    },
  });
  banner(`Sanity check passed — KM CAN create a recipe when no yield-loss standard is set (recipe ${allowedRecipe.data.id}).`);

  // ─────────────── CHECK 2: KM cannot start a batch at another kitchen's location ───────────────
  banner("CHECK 2 — Kitchen Manager tries to start a production batch at a location that is not their own kitchen.");
  const locations = (await api("/api/factory/locations?limit=50", { token: gm.token })).data;
  const kitchens = locations.filter((l) => /kitchen/i.test(l.code) || /kitchen/i.test(l.type ?? ""));
  console.log("Kitchen-type locations found:", kitchens.map((l) => `${l.code} (${l.id})`));

  const me = (await api("/api/factory/auth/me", { token: kitchen.token })).data;
  const ownKitchenId = me?.kitchenLocationId ?? me?.KitchenLocationId;
  const foreignKitchen = kitchens.find((l) => l.id !== ownKitchenId);

  if (!foreignKitchen) {
    banner("SKIPPED — only one kitchen location exists in this dataset, cannot test cross-kitchen boundary.");
  } else {
    const version = allowedRecipe.data.versions[0];
    const blockedBatch = await api("/api/factory/production-batches", {
      token: kitchen.token,
      method: "POST",
      body: {
        recipeVersionId: version.id,
        outputSkuId: outputSku.id,
        outputLocationId: foreignKitchen.id,
        plannedOutputQtyG: 1000,
      },
    });
    if (blockedBatch.status !== 403) {
      throw new Error(`Expected 403 when KM starts a batch at a foreign kitchen, got ${blockedBatch.status}: ${JSON.stringify(blockedBatch.data)}`);
    }
    banner(`PASS — KM was blocked (403) from starting a batch at kitchen ${foreignKitchen.code}, which is not their own.`);
  }

  // ─────────────── CHECK 3: same user cannot approve their own kitchen request ───────────────
  banner("CHECK 3 — GM tries to approve a kitchen request that they themselves submitted.\nA kitchen request is normally submitted by a Kitchen Manager, so to hit this rule we submit one directly as the GM account, then try to approve it as that same GM.");
  const stock = (await api("/api/factory/inventory/current-stock", { token: gm.token })).data
    .find((r) => r.quantityG > 100);
  const selfRequest = await api("/api/factory/kitchen/requests", {
    token: gm.token,
    method: "POST",
    expected: 201,
    body: {
      lines: [{
        itemId: stock.skuId,
        requestedQtyG: 50,
        needByDate: new Date(Date.now() + 24 * 3600 * 1000).toISOString(),
      }],
    },
  });
  const selfApprove = await api(`/api/factory/kitchen/requests/${selfRequest.data.id}/approve-full`, {
    token: gm.token,
    method: "POST",
  });
  if (selfApprove.status !== 409) {
    throw new Error(`Expected 409 self-approval block, got ${selfApprove.status}: ${JSON.stringify(selfApprove.data)}`);
  }
  banner(`PASS — self-approval correctly blocked (409): "${selfApprove.data.message}"`);

  // ─────────────── CHECK 4: Inventory Manager cannot start a production batch at all ───────────────
  banner("CHECK 4 — Inventory Manager tries to start a production batch (role not allowed at all).");
  const invBlocked = await api("/api/factory/production-batches", {
    token: inventory.token,
    method: "POST",
    body: {
      recipeVersionId: allowedRecipe.data.versions[0].id,
      outputSkuId: outputSku.id,
      outputLocationId: ownKitchenId,
      plannedOutputQtyG: 1000,
    },
  });
  if (invBlocked.status !== 403) {
    throw new Error(`Expected 403 for Inventory Manager starting a batch, got ${invBlocked.status}`);
  }
  banner("PASS — Inventory Manager cannot start a production batch at all (403).");

  banner("ALL PERMISSION-BOUNDARY CHECKS PASSED");
} catch (error) {
  console.error("\nPERMISSION BOUNDARY DEMO FAILED:\n", error);
  process.exitCode = 1;
}
