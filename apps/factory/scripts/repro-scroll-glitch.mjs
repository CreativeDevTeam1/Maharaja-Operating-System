import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// Stays headed by default: this reproduces a *visual* scroll glitch, so a real
// compositor is the point. HEADLESS=1 if you only care about the screenshots.
const browser = await chromium.launch({ headless: Boolean(process.env.HEADLESS) });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

// Wait for the browser to actually paint, instead of guessing with a sleep.
const paint = () => page.evaluate(() => new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r))));

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("kitchen");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

await page.goto(`${BASE}/dashboard/kitchen/stock`);
await page.getByRole("tab", { name: "Finished Products" }).click();
const row = page.locator("table tbody tr", { hasText: "FIN-CHICKEN-BIRYANI" }).first();
await row.getByRole("button", { name: /view stock details/i }).click();
await page.getByText("Cost breakdown").waitFor({ timeout: 10000 });
await page.getByText("View production details").first().click();
await page.getByText("Total input cost").waitFor({ timeout: 10000 });
await page.screenshot({ path: "/tmp/scroll-glitch-1-expanded.png", fullPage: false });

const dialogBody = page.locator('[data-slot="details-dialog-body"]');
await dialogBody.evaluate((el) => el.scrollBy(0, 300));
await paint();
await page.screenshot({ path: "/tmp/scroll-glitch-2-scrolled300.png", fullPage: false });

await dialogBody.evaluate((el) => el.scrollBy(0, 400));
await paint();
await page.screenshot({ path: "/tmp/scroll-glitch-3-scrolled700.png", fullPage: false });

await browser.close();
