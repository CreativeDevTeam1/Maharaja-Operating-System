import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const errors = [];
page.on("pageerror", (err) => errors.push(String(err)));
page.on("console", (msg) => { if (msg.type() === "error") errors.push(msg.text()); });

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("gm");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

const resp = await page.goto(`${BASE}/dashboard/inventory`);
console.log("status:", resp.status());
await page.getByRole("tab").first().waitFor({ timeout: 15000 });

const tabCount = await page.getByRole("tab").count();
console.log("tab elements found:", tabCount);
for (const tab of await page.getByRole("tab").all()) {
  console.log(" - tab:", await tab.innerText());
}
console.log("page errors:", errors);
await page.screenshot({ path: "/tmp/inventory-page.png", fullPage: true });
await browser.close();
