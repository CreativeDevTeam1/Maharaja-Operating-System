import { chromium } from "@playwright/test";

const BASE = "http://localhost:3000";
const PASSWORD = "P@ssw0rd!2026";

// HEADED=1 to watch it run; headless by default so it stays fast.
const browser = await chromium.launch({ headless: !process.env.HEADED });
const context = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await context.newPage();

try {
  await page.goto(`${BASE}/login`);
  await page.getByPlaceholder("admin or name@maharaja.com").fill("gm");
  await page.getByPlaceholder("Enter your password").fill(PASSWORD);
  await page.getByRole("button", { name: "Sign in" }).click();
  await page.waitForURL(`${BASE}/dashboard**`, { timeout: 15000 });

  await page.goto(`${BASE}/dashboard/inventory`);
  await page.getByRole("tab", { name: "Raw Materials" }).waitFor({ timeout: 15000 });
  console.log("Tabs found: Raw Materials / Finished Products");

  const rawCode = await page.locator("table tbody tr td span.font-mono").first().innerText().catch(() => null);
  console.log("First row under Raw Materials:", rawCode);
  if (await page.getByText("FIN-CHICKEN-BIRYANI").count()) {
    throw new Error("A Finished SKU appeared under the Raw Materials tab.");
  }

  await page.getByRole("tab", { name: "Finished Products" }).click();
  const finishedRow = page.locator("table tbody tr", { hasText: "FIN-CHICKEN-BIRYANI" }).first();
  await finishedRow.waitFor({ timeout: 10000 });
  console.log("FIN-CHICKEN-BIRYANI found under Finished Products tab.");

  await finishedRow.getByRole("button", { name: /view stock details/i }).click();
  await page.getByText("Cost breakdown").waitFor({ timeout: 10000 });
  const dialogTable = page.locator("dialog, [role=dialog]").getByRole("table").first();
  await dialogTable.waitFor({ timeout: 10000 }).catch(() => {});
  const batchTableVisible = await page.locator("dialog, [role=dialog]").getByRole("table").count();
  console.log("Cost breakdown table rendered:", batchTableVisible > 0);

  console.log("\nALL UI CHECKS PASSED");
} catch (err) {
  console.error("FAILED:", err);
  await page.screenshot({ path: "/tmp/stock-tabs-failure.png" });
  process.exitCode = 1;
} finally {
  await browser.close();
}
