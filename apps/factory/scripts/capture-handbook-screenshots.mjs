// Fills docs/manuals/screenshots/<CASE-ID>.png from a running app. The handbook
// build embeds whatever it finds there, so this is optional: no screenshots, no
// images, build still works.
//
//   FACTORY_UAT_PASSWORD=... node scripts/capture-handbook-screenshots.mjs
//   ... --case=GR-001            capture one case
//   ... --base-url=http://localhost:3000
//
// Then rebuild: node ../../docs/manuals/build-complete-factory-os-test-handbook.mjs --pdf

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(scriptDir, "../../..");
const { sections } = await import(pathToFileURL(path.join(repoRoot, "docs/manuals/build-complete-factory-os-test-handbook.mjs")).href);
const outDir = path.join(repoRoot, "docs/manuals/screenshots");

const args = new Map(process.argv.slice(2).map((entry) => {
  const [key, ...value] = entry.split("=");
  return [key, value.length ? value.join("=") : true];
}));
const baseURL = String(args.get("--base-url") ?? process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const only = args.get("--case") ? String(args.get("--case")).toUpperCase() : null;
const password = process.env.FACTORY_UAT_PASSWORD ?? process.env.FACTORY_E2E_PASSWORD ?? "";
if (!password) throw new Error("Set FACTORY_UAT_PASSWORD (or FACTORY_E2E_PASSWORD) first.");

// Same persona mapping the guided runner uses, kept deliberately dumb.
const actorFor = (persona) => {
  const value = persona.toLowerCase();
  if (value.includes("kitchen")) return "kitchen";
  if (value.includes("admin")) return "admin";
  if (value.includes("gm") || value.includes("general manager") || value.includes("approver")) return "gm";
  return "inventory";
};
const usernames = { inventory: "inventory", kitchen: "kitchen", gm: "gm", admin: process.env.FACTORY_UAT_ADMIN_USERNAME ?? "gm" };

const targets = sections.flatMap((section) => section.cases)
  .filter((c) => c.route.startsWith("/") && !c.route.includes("["))
  .filter((c) => !only || c.id === only);

fs.mkdirSync(outDir, { recursive: true });
const browser = await chromium.launch();
const pages = new Map();
let captured = 0, failed = 0;

for (const testCase of targets) {
  const actor = actorFor(testCase.persona);
  if (!pages.has(actor)) {
    const page = await (await browser.newContext({ viewport: { width: 1440, height: 900 } })).newPage();
    if (testCase.route !== "/login") {
      await page.goto(`${baseURL}/login`);
      await page.locator("#email").fill(usernames[actor]);
      await page.locator("#password").fill(password);
      await page.locator('button[type="submit"]').click();
      await page.waitForURL(/\/dashboard(?:\/|$)/, { timeout: 30_000 });
    }
    pages.set(actor, page);
  }
  const page = pages.get(actor);
  try {
    await page.goto(`${baseURL}${testCase.route}`, { waitUntil: "networkidle", timeout: 20_000 });
    await page.screenshot({ path: path.join(outDir, `${testCase.id}.png`) });
    captured += 1;
  } catch (error) {
    failed += 1;
    console.warn(`${testCase.id} ${testCase.route}: ${error.message.split("\n")[0]}`);
  }
}

await browser.close();
console.log(`${captured} screenshots in ${outDir}${failed ? `, ${failed} failed` : ""}`);
