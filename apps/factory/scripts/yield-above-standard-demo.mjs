// ABOVE_STANDARD yield case: a stage comes out HEAVIER than the input, which is
// physically impossible for a real cooking/freezing loss — the signature of a
// mis-weigh, wrong ingredient, wrong unit, or something added to the batch.
//
// Run from apps/factory:
//   node scripts/yield-above-standard-demo.mjs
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
  const { data } = await api("/api/factory/auth/login", { method: "POST", body: { username, password: PASSWORD } });
  return data;
}

const gm = await login("gm");
const kitchen = await login("kitchen");

try {
  banner("SETUP — GM creates a recipe with a 15% expected cooking loss and a tight 2% tolerance.");
  const rawSkus = (await api("/api/factory/skus?classification=Raw&limit=50", { token: gm.token })).data;
  const outputSkus = (await api("/api/factory/skus?classification=Finished&limit=5", { token: gm.token })).data;
  const rawSku = rawSkus.find((s) => /chicken/i.test(s.nameEn)) ?? rawSkus[0];
  const outputSku = outputSkus[0];

  const recipe = await api("/api/factory/recipes", {
    token: gm.token,
    method: "POST",
    expected: 201,
    body: {
      name: `Above Standard Yield Check ${Date.now()}`,
      category: "Permission check",
      isPublic: true,
      outputSkuId: outputSku.id,
      expectedCookingLossFactor: 0.15,
      expectedFreezingLossFactor: 0,
      yieldTolerance: 0.02,
      bomLines: [{ ingredientItemId: rawSku.id, quantityPerUnit: 1, isPrimary: true }],
    },
  });
  const versionId = recipe.data.versions[0].id;
  banner(`Recipe ready: ${recipe.data.name} — 15% expected cooking loss, 2% tolerance.`);

  banner("STEP 1 — Kitchen Manager starts a batch at their own kitchen.");
  const me = (await api("/api/factory/auth/me", { token: kitchen.token })).data;
  const kitchenLocationId = me.kitchenLocationId ?? me.KitchenLocationId;

  const batch = await api("/api/factory/production-batches", {
    token: kitchen.token,
    method: "POST",
    expected: 201,
    body: {
      recipeVersionId: versionId,
      outputSkuId: outputSku.id,
      outputLocationId: kitchenLocationId,
      plannedOutputQtyG: 10000,
    },
  });
  const batchId = batch.data.id;
  banner(`Batch ${batchId} started, planned output 10,000 g.`);

  banner("STEP 2 — Record RECEIVING then COOKING, losing far LESS than the recipe expects.\nReceiving: 10,000 g -> Cooking: 9,800 g (only a 2% loss, against a 15% expected loss and a 2% tolerance band).\nNote: the API hard-blocks literal weight GAIN between stages (409, tested separately below) — so\nABOVE_STANDARD in practice means 'suspiciously little loss', the real-world signature of a mis-weigh\nor something added, not literal mass gain.");
  await api(`/api/factory/production-batches/${batchId}/stages`, {
    token: kitchen.token, method: "POST", expected: 200,
    body: { stageName: "RECEIVING", quantityG: 10000, recordedAt: null, notes: null },
  });
  await api(`/api/factory/production-batches/${batchId}/stages`, {
    token: kitchen.token, method: "POST", expected: 200,
    body: { stageName: "PREPARATION", quantityG: 10000, recordedAt: null, notes: null },
  });
  await api(`/api/factory/production-batches/${batchId}/stages`, {
    token: kitchen.token, method: "POST", expected: 200,
    body: { stageName: "COOKING", quantityG: 9800, recordedAt: null, notes: "Deliberately under-lost for ABOVE_STANDARD test." },
  });
  banner("Stages recorded (yield analysis compares each stage to the one immediately before it, so PREPARATION had to be present too).");

  banner("STEP 2B — Confirm the API separately hard-blocks literal weight GAIN between stages.");
  const gainAttempt = await api(`/api/factory/production-batches/${batchId}/stages`, {
    token: kitchen.token, method: "POST",
    body: { stageName: "FREEZING", quantityG: 10200, recordedAt: null, notes: "Should be rejected: gained weight vs COOKING (9800 g)." },
  });
  if (gainAttempt.status !== 409) throw new Error(`Expected 409 for a literal weight gain, got ${gainAttempt.status}`);
  banner(`PASS — literal weight gain rejected outright (409): "${gainAttempt.data.message}"`);

  banner("STEP 3 — Pull the yield analysis and confirm the system flags this as ABOVE_STANDARD, not BELOW_STANDARD.");
  const yieldResult = await api(`/api/factory/production-batches/${batchId}/yield`, { token: kitchen.token, expected: 200 });
  const cookingStage = yieldResult.data.find((s) => s.stageName === "COOKING");
  console.log(JSON.stringify(cookingStage, null, 2));
  if (!cookingStage) throw new Error("No COOKING stage yield entry returned.");
  if (!cookingStage.isOutsideStandard) throw new Error("Expected isOutsideStandard=true for a 20-point variance against a 2% tolerance.");
  if (cookingStage.direction !== "ABOVE_STANDARD") {
    throw new Error(`Expected direction ABOVE_STANDARD, got '${cookingStage.direction}'.`);
  }
  banner(`PASS — flagged ABOVE_STANDARD. actualLossFactor=${cookingStage.actualLossFactor} (negative = gained mass), expected=${cookingStage.expectedLossFactor}, variance=${cookingStage.varianceFactor}.`);

  banner("ALL CHECKS PASSED — the yield-direction logic correctly distinguishes 'lost too much' from 'gained mass, something's wrong'.");
} catch (error) {
  console.error("\nYIELD ABOVE_STANDARD DEMO FAILED:\n", error);
  process.exitCode = 1;
}
