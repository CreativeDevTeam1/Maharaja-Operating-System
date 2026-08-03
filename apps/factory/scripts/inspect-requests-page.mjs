import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("gm");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

await page.goto(`${BASE}/dashboard/kitchen/requests`);
// Table may legitimately be empty, so don't fail if it never appears.
await page.locator("table").first().waitFor({ timeout: 15000 }).catch(() => {});
const rows = page.locator("table tbody tr");
const count = await rows.count();
console.log("row count:", count);
for (let i = 0; i < Math.min(count, 5); i++) {
  console.log(`row ${i}:`, await rows.nth(i).innerText());
}
await page.screenshot({ path: "/tmp/requests-page.png", fullPage: true });
await browser.close();
