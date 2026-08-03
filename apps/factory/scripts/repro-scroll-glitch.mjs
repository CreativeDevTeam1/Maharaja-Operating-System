import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
const browser = await chromium.launch({ headless: false, slowMo: 100 });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("kitchen");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

await page.goto(`${BASE}/dashboard/kitchen/stock`);
await page.getByRole("tab", { name: "Finished Products" }).click();
await page.waitForTimeout(1000);
const row = page.locator("table tbody tr", { hasText: "FIN-CHICKEN-BIRYANI" }).first();
await row.getByRole("button", { name: /view stock details/i }).click();
await page.getByText("Cost breakdown").waitFor({ timeout: 10000 });
await page.getByText("View production details").first().click();
await page.getByText("Total input cost").waitFor({ timeout: 10000 });
await page.screenshot({ path: "/tmp/scroll-glitch-1-expanded.png", fullPage: false });

const dialogBody = page.locator('[data-slot="details-dialog-body"]');
await dialogBody.evaluate((el) => el.scrollBy(0, 300));
await page.waitForTimeout(500);
await page.screenshot({ path: "/tmp/scroll-glitch-2-scrolled300.png", fullPage: false });

await dialogBody.evaluate((el) => el.scrollBy(0, 400));
await page.waitForTimeout(500);
await page.screenshot({ path: "/tmp/scroll-glitch-3-scrolled700.png", fullPage: false });

await browser.close();
