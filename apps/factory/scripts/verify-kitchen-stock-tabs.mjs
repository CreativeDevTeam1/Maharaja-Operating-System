import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("kitchen");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

await page.goto(`${BASE}/dashboard/kitchen/stock`);
await page.getByRole("tab", { name: "Raw Materials" }).waitFor({ timeout: 15000 });
console.log("Tabs found on Kitchen Stock page.");

const hasFinished = await page.getByText("FIN-CHICKEN-BIRYANI").count();
console.log("FIN-CHICKEN-BIRYANI visible under Raw Materials tab (should be 0):", hasFinished);

await page.getByRole("tab", { name: "Finished Products" }).click();
// Radix only mounts the active tabpanel, so wait for the swap rather than sleeping.
await page.locator('[role="tab"][aria-selected="true"]', { hasText: "Finished Products" }).waitFor({ timeout: 10000 });
await page.locator('[role="tabpanel"] table').first().waitFor({ timeout: 10000 }).catch(() => {});
const finishedVisible = await page.getByText("FIN-CHICKEN-BIRYANI").count();
console.log("FIN-CHICKEN-BIRYANI visible under Finished Products tab (should be >=1 if this kitchen has it):", finishedVisible);

await page.screenshot({ path: "/tmp/kitchen-stock-tabs.png", fullPage: true });
await browser.close();
