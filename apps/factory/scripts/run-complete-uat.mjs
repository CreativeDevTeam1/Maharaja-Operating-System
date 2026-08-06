import { spawnSync } from "node:child_process";
import path from "node:path";
import { fileURLToPath } from "node:url";

const factoryDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const passthrough = process.argv.slice(2);
const skipAutomated = passthrough.includes("--skip-automated");
const skipGuided = passthrough.includes("--skip-guided");
const guidedArgs = passthrough.filter((arg) => !["--skip-automated", "--skip-guided"].includes(arg));

function run(command, args) {
  const env = {
    ...process.env,
    FACTORY_E2E_PASSWORD: process.env.FACTORY_E2E_PASSWORD ?? process.env.FACTORY_UAT_PASSWORD,
    FACTORY_E2E_USERNAME: process.env.FACTORY_E2E_USERNAME ?? process.env.FACTORY_UAT_ADMIN_USERNAME ?? process.env.FACTORY_UAT_GM_USERNAME,
    FACTORY_E2E_GM_USERNAME: process.env.FACTORY_E2E_GM_USERNAME ?? process.env.FACTORY_UAT_GM_USERNAME,
    FACTORY_E2E_KITCHEN_USERNAME: process.env.FACTORY_E2E_KITCHEN_USERNAME ?? process.env.FACTORY_UAT_KITCHEN_USERNAME,
  };
  const result = spawnSync(command, args, { cwd: factoryDir, stdio: "inherit", env });
  if (result.error) throw result.error;
  return result.status ?? 1;
}

let automatedStatus = 0;
if (!skipAutomated) {
  console.info("\n=== Automated slow-motion Playwright suite ===\n");
  automatedStatus = run("npx", ["playwright", "test", "--config=playwright.manual.config.ts"]);
}

let guidedStatus = 0;
if (!skipGuided) {
  console.info("\n=== Interactive 183-case handbook runner ===\n");
  guidedStatus = run(process.execPath, ["scripts/guided-uat-runner.mjs", ...guidedArgs]);
}

process.exitCode = automatedStatus || guidedStatus;
