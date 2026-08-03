import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));

async function login(username) {
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill(username);
  await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });
}

// --- Inventory page (GM) ---
await login("gm");
await page.goto(`${BASE}/dashboard/inventory`);
await page.getByRole("tab", { name: "Finished Products" }).click();
const row = page.locator("table tbody tr", { hasText: "FIN-CHICKEN-BIRYANI" }).first();
await row.waitFor({ timeout: 10000 });
await row.getByRole("button", { name: /view stock details/i }).click();
await page.getByText("Cost breakdown").waitFor({ timeout: 10000 });
const prodLink = page.getByText("View production details").first();
// The link is legitimately absent for non-production batches, so allow the wait to lapse.
await prodLink.waitFor({ timeout: 5000 }).catch(() => {});
if (await prodLink.count()) {
  await prodLink.click();
  await page.getByText("Total input cost").waitFor({ timeout: 10000 });
  console.log("Inventory page: production cost details expanded OK");
} else {
  console.log("Inventory page: no 'View production details' link found (batch may not be a ProductionBatch source)");
}
await page.screenshot({ path: "/tmp/inventory-production-details.png", fullPage: true });
await page.keyboard.press("Escape");

// --- Kitchen Stock page (kitchen) ---
await login("kitchen");
await page.goto(`${BASE}/dashboard/kitchen/stock`);
await page.getByRole("tab", { name: "Finished Products" }).click();
const kRow = page.locator("table tbody tr", { hasText: "FIN-CHICKEN-BIRYANI" }).first();
await kRow.waitFor({ timeout: 10000 });
await kRow.getByRole("button", { name: /view stock details/i }).click();
await page.getByText("Cost breakdown").waitFor({ timeout: 10000 });
const kProdLink = page.getByText("View production details").first();
await kProdLink.waitFor({ timeout: 5000 }).catch(() => {});
if (await kProdLink.count()) {
  await kProdLink.click();
  await page.getByText("Total input cost").waitFor({ timeout: 10000 });
  console.log("Kitchen Stock page: production cost details expanded OK");
} else {
  console.log("Kitchen Stock page: no 'View production details' link found");
}
await page.screenshot({ path: "/tmp/kitchen-stock-production-details.png", fullPage: true });

console.log("page errors:", errors);
await browser.close();
