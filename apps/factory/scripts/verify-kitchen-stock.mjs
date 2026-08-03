import { chromium } from "@playwright/test";
const BASE = "http://localhost:3000";
// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
const consoleErrors = [];
page.on("console", (msg) => { if (msg.type() === "error") consoleErrors.push(`${msg.text()} @ ${JSON.stringify(msg.location())}`); });
page.on("pageerror", (err) => consoleErrors.push(String(err)));
page.on("response", (res) => { if (res.status() >= 400) console.log(res.status(), "RESOURCE:", res.url()); });
page.on("requestfailed", (req) => console.log("FAILED REQUEST:", req.url(), req.failure()?.errorText));

await page.goto(`${BASE}/login`);
await page.getByPlaceholder("admin or name@maharaja.com").fill("kitchen");
await page.getByPlaceholder("Enter your password").fill("P@ssw0rd!2026");
await page.getByRole("button", { name: "Sign in" }).click();
await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });
const resp = await page.goto(`${BASE}/dashboard/kitchen/stock`);
console.log("status:", resp.status());
await page.getByRole("heading").first().waitFor({ timeout: 15000 }).catch(() => {});
console.log("heading:", await page.getByRole("heading").first().innerText().catch(() => "NONE"));
console.log("console errors:", consoleErrors.length ? consoleErrors : "none");
await browser.close();
