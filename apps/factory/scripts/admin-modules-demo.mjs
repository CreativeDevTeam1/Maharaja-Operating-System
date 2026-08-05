// Live checks for the modules not yet covered by any other demo script:
// SKUs, Suppliers, Role Management, HR Administration, Dead-Letter Queue,
// Locations, Notifications, Finance Export Status.
//
// Run from apps/factory:
//   node scripts/admin-modules-demo.mjs
// Requires: frontend on http://localhost:3000, backend on http://localhost:5087.

import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const API = "http://localhost:5087";
const PASSWORD = "P@ssw0rd!2026";

function banner(text) {
  console.log("\n" + "=".repeat(70));
  console.log(text);
  console.log("=".repeat(70));
}

async function pause(ms = 1500) {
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
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill(username);
  await page.getByPlaceholder("Enter your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });
  await pause(800);
}

const browser = await chromium.launch({ headless: false, slowMo: 150 });
const page = await (await browser.newContext({ viewport: { width: 1600, height: 900 } })).newPage();

try {
  const gm = await login("gm");
  const kitchen = await login("kitchen");

  // ─────────────── SKUs ───────────────
  banner("CHECK 1 — SKUs page (GM, happy path).");
  await uiLogin(page, "gm");
  await page.goto(`${BASE}/dashboard/skus`);
  await page.getByRole("heading", { name: /skus/i }).first().waitFor({ timeout: 10000 });
  await pause();
  const skuRows = await page.locator("table tbody tr").count();
  console.log("SKU rows visible:", skuRows);
  if (skuRows < 1) throw new Error("Expected at least one SKU row.");
  banner("PASS — SKUs page loads with real data.");

  banner("CHECK 2 — Kitchen Manager blocked from SKUs (skus.manage permission, API).");
  const skuBlocked = await api("/api/factory/skus", { token: kitchen.token, method: "POST", body: { code: "SHOULD-FAIL", nameEn: "x", nameAr: "x", classification: "Raw", unitOfMeasure: "g" } });
  if (skuBlocked.status !== 403) throw new Error(`Expected 403, got ${skuBlocked.status}`);
  banner("PASS — Kitchen Manager blocked (403) from creating a SKU.");

  // ─────────────── Suppliers ───────────────
  banner("CHECK 3 — Suppliers page (GM, happy path).");
  await page.goto(`${BASE}/dashboard/suppliers`);
  await page.getByRole("heading", { name: /suppliers/i }).first().waitFor({ timeout: 10000 });
  await pause();
  const supplierRows = await page.locator("table tbody tr").count();
  console.log("Supplier rows visible:", supplierRows);
  if (supplierRows < 1) throw new Error("Expected at least one supplier row.");
  banner("PASS — Suppliers page loads with real data.");

  banner("CHECK 4 — Kitchen Manager blocked from Suppliers (API).");
  const supplierBlocked = await api("/api/factory/suppliers", { token: kitchen.token, method: "POST", body: { nameEn: "x", nameAr: "x" } });
  if (supplierBlocked.status !== 403) throw new Error(`Expected 403, got ${supplierBlocked.status}`);
  banner("PASS — Kitchen Manager blocked (403) from creating a supplier.");

  // ─────────────── Role Management ───────────────
  banner("CHECK 5 — Role Management page (GM, happy path).");
  await page.goto(`${BASE}/dashboard/admin/roles`);
  await page.getByRole("heading", { name: /role/i }).first().waitFor({ timeout: 10000 });
  await pause();
  banner("PASS — Role Management page renders for GM.");

  banner("CHECK 6 — Kitchen Manager cannot even reach Role Management (UI gate).");
  await uiLogin(page, "kitchen");
  await page.goto(`${BASE}/dashboard/admin/roles`);
  await pause(1500);
  const deniedRole = await page.getByRole("heading", { name: /access denied/i }).isVisible().catch(() => false);
  console.log("Access denied shown for Kitchen Manager:", deniedRole);
  if (!deniedRole) throw new Error("Expected Kitchen Manager to be denied on Role Management.");
  banner("PASS — Kitchen Manager blocked from Role Management (UI).");

  // ─────────────── HR Administration ───────────────
  banner("CHECK 7 — HR Administration page (GM, happy path).");
  await uiLogin(page, "gm");
  await page.goto(`${BASE}/dashboard/admin/hr`);
  await page.getByRole("heading", { name: /hr/i }).first().waitFor({ timeout: 10000 });
  await pause();
  banner("PASS — HR Administration page renders for GM.");

  banner("CHECK 8 — Kitchen Manager blocked from HR Administration (UI gate).");
  await uiLogin(page, "kitchen");
  await page.goto(`${BASE}/dashboard/admin/hr`);
  await pause(1500);
  const deniedHr = await page.getByRole("heading", { name: /access denied/i }).isVisible().catch(() => false);
  if (!deniedHr) throw new Error("Expected Kitchen Manager to be denied on HR Administration.");
  banner("PASS — Kitchen Manager blocked from HR Administration (UI).");

  // ─────────────── Dead-Letter Queue ───────────────
  banner("CHECK 9 — Dead-Letter Queue page (GM, happy path).");
  await uiLogin(page, "gm");
  await page.goto(`${BASE}/dashboard/admin/dead-letters`);
  await page.getByRole("heading", { name: /dead.letter/i }).first().waitFor({ timeout: 10000 });
  await pause();
  banner("PASS — Dead-Letter Queue page renders for GM.");

  // ─────────────── Locations ───────────────
  banner("CHECK 10 — Locations page (GM, happy path).");
  await page.goto(`${BASE}/dashboard/admin/locations`);
  await page.getByRole("heading", { name: /location/i }).first().waitFor({ timeout: 10000 });
  await pause();
  const locationRows = await page.locator("table tbody tr").count();
  console.log("Location rows visible:", locationRows);
  if (locationRows < 1) throw new Error("Expected at least one location row.");
  banner("PASS — Locations page loads with real data.");

  // ─────────────── Notifications ───────────────
  banner("CHECK 11 — Notifications page (GM, happy path).");
  await page.goto(`${BASE}/dashboard/notifications`);
  await page.getByRole("heading", { name: /notification/i }).first().waitFor({ timeout: 10000 });
  await pause();
  banner("PASS — Notifications page renders for GM.");

  // ─────────────── Finance Export Status ───────────────
  banner("CHECK 12 — Finance Export Status page (GM, happy path).");
  await page.goto(`${BASE}/dashboard/inventory/documents-finance-status`);
  await page.getByRole("heading", { name: /finance/i }).first().waitFor({ timeout: 10000 });
  await pause();
  banner("PASS — Finance Export Status page renders for GM.");

  banner("CHECK 13 — Kitchen Manager blocked from Finance Export Status (UI gate: gm/inventory/factory_admin only).");
  await uiLogin(page, "kitchen");
  await page.goto(`${BASE}/dashboard/inventory/documents-finance-status`);
  await pause(1500);
  const deniedFinance = await page.getByRole("heading", { name: /access denied/i }).isVisible().catch(() => false);
  if (!deniedFinance) throw new Error("Expected Kitchen Manager to be denied on Finance Export Status.");
  banner("PASS — Kitchen Manager blocked from Finance Export Status (UI).");

  banner("ALL ADMIN-MODULE CHECKS PASSED — SKUs, Suppliers, Role Management, HR Administration, Dead-Letter Queue, Locations, Notifications, Finance Export Status.");
} catch (error) {
  console.error("\nADMIN MODULES CHECK FAILED:\n", error);
  await page.screenshot({ path: "/tmp/admin-modules-failure.png" }).catch(() => {});
  process.exitCode = 1;
} finally {
  await browser.close();
}
