import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { chromium } from "@playwright/test";

const scriptDir = path.dirname(fileURLToPath(import.meta.url));
const factoryDir = path.resolve(scriptDir, "..");
const repoRoot = path.resolve(factoryDir, "../..");
const handbookModule = path.join(repoRoot, "docs/manuals/build-complete-factory-os-test-handbook.mjs");
const { sections } = await import(pathToFileURL(handbookModule).href);
const catalog = sections.flatMap((section) => section.cases.map((testCase) => ({ ...testCase, section: `${section.number}. ${section.title}` })));

const args = new Map(process.argv.slice(2).map((entry) => {
  const [key, ...value] = entry.split("=");
  return [key, value.length ? value.join("=") : true];
}));
const dryRun = args.has("--dry-run");
const headless = args.has("--headless") || process.env.FACTORY_UAT_HEADLESS === "true";
const slowMo = Number(args.get("--slow-mo") ?? process.env.FACTORY_UAT_SLOW_MO_MS ?? "650");
const baseURL = String(args.get("--base-url") ?? process.env.FACTORY_E2E_BASE_URL ?? "http://localhost:3000").replace(/\/$/, "");
const selectedCase = args.get("--case") ? String(args.get("--case")).toUpperCase() : null;
const startAt = args.get("--from") ? String(args.get("--from")).toUpperCase() : null;
const selectedPersona = args.get("--persona") ? String(args.get("--persona")).toLowerCase() : null;
const automaticResult = args.get("--auto-result") ? String(args.get("--auto-result")).toUpperCase() : null;
const singleOwner = args.has("--single-owner");

if (!Number.isFinite(slowMo) || slowMo < 0) throw new Error("--slow-mo must be a non-negative number.");
if (automaticResult && !["PASS", "FAIL", "BLOCKED"].includes(automaticResult)) throw new Error("--auto-result must be PASS, FAIL, or BLOCKED.");

function actorFor(testCase) {
  return actorsFor(testCase)[0];
}

function actorsFor(testCase) {
  const value = testCase.persona.toLowerCase();
  if (value === "all" || value.includes("each persona") || value.includes("each active persona") || value.includes("different personas")) {
    return ["inventory", "kitchen", "gm", "admin"];
  }
  const candidates = [
    ["inventory", value.indexOf("inventory")],
    ["kitchen", value.indexOf("kitchen")],
    ["admin", Math.max(value.indexOf("factory admin"), value.indexOf("admin"))],
    ["gm", [value.indexOf("general manager"), value.indexOf("gm"), value.indexOf("approver")].filter((index) => index >= 0).sort((a, b) => a - b)[0] ?? -1],
  ].filter(([, index]) => index >= 0).sort((a, b) => a[1] - b[1]);
  const actors = [...new Set(candidates.map(([actor]) => actor))];
  return actors.length ? actors : ["inventory"];
}

let selected = catalog;
if (selectedCase) selected = selected.filter((item) => item.id === selectedCase);
if (startAt) {
  const index = selected.findIndex((item) => item.id === startAt);
  if (index < 0) throw new Error(`Unknown --from case: ${startAt}`);
  selected = selected.slice(index);
}
if (selectedPersona) selected = selected.filter((item) => actorsFor(item).includes(selectedPersona));
if (!selected.length) throw new Error("No handbook cases matched the requested filters.");

const executions = selected.flatMap((testCase) => {
  const actors = selectedPersona ? [selectedPersona] : singleOwner ? [actorFor(testCase)] : actorsFor(testCase);
  return actors.map((actor) => ({ testCase, actor }));
});

if (dryRun) {
  const byActor = executions.reduce((groups, execution) => {
    (groups[execution.actor] ??= []).push(execution.testCase);
    return groups;
  }, {});
  console.info(`Handbook catalog valid: ${catalog.length} cases; ${selected.length} selected; ${executions.length} persona executions.`);
  for (const [actor, cases] of Object.entries(byActor)) console.info(`${actor}: ${cases.length}`);
  process.exit(0);
}

const password = process.env.FACTORY_UAT_PASSWORD ?? process.env.FACTORY_E2E_PASSWORD ?? "";
const credentials = {
  inventory: { username: process.env.FACTORY_UAT_INVENTORY_USERNAME ?? "inventory", password },
  kitchen: { username: process.env.FACTORY_UAT_KITCHEN_USERNAME ?? "kitchen", password },
  gm: { username: process.env.FACTORY_UAT_GM_USERNAME ?? "gm", password },
  admin: { username: process.env.FACTORY_UAT_ADMIN_USERNAME ?? process.env.FACTORY_UAT_GM_USERNAME ?? "gm", password },
};

const runStamp = new Date().toISOString().replaceAll(":", "-").replaceAll(".", "-");
const outputDir = path.resolve(factoryDir, process.env.FACTORY_UAT_OUTPUT_DIR ?? `manual-uat-results/guided-${runStamp}`);
fs.mkdirSync(path.join(outputDir, "screenshots"), { recursive: true });
fs.mkdirSync(path.join(outputDir, "videos"), { recursive: true });
fs.mkdirSync(path.join(outputDir, "traces"), { recursive: true });

const browser = await chromium.launch({ headless, slowMo });
const sessions = new Map();
const results = [];

function safeName(value) {
  return value.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-|-$/g, "").toLowerCase();
}

function pageRoute(testCase) {
  if (testCase.route.startsWith("/") && !testCase.route.includes("[")) return testCase.route;
  if (testCase.id.startsWith("AUTH-")) return "/login";
  return "/dashboard";
}

async function login(page, actor) {
  const credential = credentials[actor];
  if (!credential.password) {
    throw new Error("Set FACTORY_UAT_PASSWORD (or FACTORY_E2E_PASSWORD) before running authenticated guided cases.");
  }
  await page.goto(`${baseURL}/login`);
  await page.locator("#email").fill(credential.username);
  await page.locator("#password").fill(credential.password);
  await page.locator('button[type="submit"]').click();
  await page.waitForURL(/\/dashboard(?:\/|$)/, { timeout: 30_000 });
}

async function installOverlay(page, session) {
  const testCase = session.currentCase;
  if (!testCase || page.isClosed()) return;
  await page.evaluate((data) => {
    document.querySelector("#maharaja-uat-panel")?.remove();
    const safe = (value) => String(value ?? "").replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#039;");
    const panel = document.createElement("aside");
    panel.id = "maharaja-uat-panel";
    panel.setAttribute("role", "complementary");
    panel.style.cssText = "position:fixed;z-index:2147483647;inset:12px 12px auto auto;width:min(430px,calc(100vw - 24px));max-height:calc(100vh - 24px);overflow:auto;background:#fff;color:#172033;border:2px solid #16345f;border-radius:14px;box-shadow:0 18px 60px #0005;font:14px/1.45 Arial,sans-serif;direction:ltr";
    const steps = data.steps.map((step, index) => `<li data-uat-step="${index}" style="margin:6px 0;padding:7px;border-radius:6px">${safe(step)}</li>`).join("");
    panel.innerHTML = `<div style="position:sticky;top:0;background:#16345f;color:#fff;padding:12px 14px;border-radius:11px 11px 0 0"><button id="uat-toggle" style="float:right;background:#fff2;color:#fff;border:1px solid #fff7;border-radius:6px;padding:3px 8px">Minimize</button><b style="font-family:monospace">${safe(data.id)}</b><div style="font-size:17px;font-weight:700;margin-top:4px">${safe(data.title)}</div><div style="font-size:11px;opacity:.85">${safe(data.section)} • ${safe(data.persona)} • ${safe(data.priority)}</div></div><div id="uat-body" style="padding:13px"><b>Prerequisite</b><p>${safe(data.pre)}</p><b>Exact input</b><p>${safe(data.input)}</p><b>Steps</b><ol id="uat-steps" style="padding-left:22px">${steps}</ol><div style="display:flex;gap:7px;margin:8px 0"><button id="uat-prev">Previous step</button><button id="uat-next">Next step</button><span id="uat-counter" style="align-self:center;color:#64748b"></span></div><div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><div style="border:1px solid #cbd5e1;border-radius:8px;padding:9px"><b style="color:#16733d">Expected screen</b><div>${safe(data.ui)}</div></div><div style="border:1px solid #cbd5e1;border-radius:8px;padding:9px"><b style="color:#16733d">Expected business/data</b><div>${safe(data.business)}</div></div></div><label style="display:block;margin-top:10px;font-weight:700">Evidence / notes<textarea id="uat-notes" style="display:block;width:100%;min-height:58px;margin-top:4px"></textarea></label><div style="display:grid;grid-template-columns:repeat(3,1fr);gap:7px;margin-top:10px"><button data-result="PASS" style="background:#16733d;color:#fff;padding:10px;border:0;border-radius:7px;font-weight:700">PASS</button><button data-result="FAIL" style="background:#b42318;color:#fff;padding:10px;border:0;border-radius:7px;font-weight:700">FAIL</button><button data-result="BLOCKED" style="background:#a16207;color:#fff;padding:10px;border:0;border-radius:7px;font-weight:700">BLOCKED</button></div></div>`;
    document.body.append(panel);
    let active = 0;
    const render = () => {
      panel.querySelectorAll("[data-uat-step]").forEach((element, index) => {
        element.style.background = index === active ? "#fff3cd" : "transparent";
        element.style.outline = index === active ? "2px solid #d4a017" : "none";
      });
      panel.querySelector("#uat-counter").textContent = `${active + 1} / ${Math.max(data.steps.length, 1)}`;
    };
    panel.querySelector("#uat-prev").onclick = () => { active = Math.max(0, active - 1); render(); };
    panel.querySelector("#uat-next").onclick = () => { active = Math.min(data.steps.length - 1, active + 1); render(); };
    panel.querySelector("#uat-toggle").onclick = (event) => {
      const body = panel.querySelector("#uat-body");
      const hidden = body.style.display === "none";
      body.style.display = hidden ? "block" : "none";
      event.currentTarget.textContent = hidden ? "Minimize" : "Expand";
    };
    panel.querySelectorAll("[data-result]").forEach((button) => {
      button.onclick = () => window.__maharajaUatSubmit({ result: button.dataset.result, notes: panel.querySelector("#uat-notes").value });
    });
    render();
  }, testCase);
}

async function createSession(actor, key = actor) {
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: path.join(outputDir, "videos"), size: { width: 1440, height: 900 } },
  });
  await context.tracing.start({ screenshots: true, snapshots: true, sources: true });
  const page = await context.newPage();
  const session = { actor, key, context, page, currentCase: null, resolveResult: null, authenticated: false };
  await page.exposeFunction("__maharajaUatSubmit", (payload) => session.resolveResult?.(payload));
  page.on("domcontentloaded", () => installOverlay(page, session).catch(() => undefined));
  sessions.set(key, session);
  return session;
}

function needsAuthentication(testCase) {
  return pageRoute(testCase) !== "/login";
}

async function writeReport() {
  const summary = Object.fromEntries(["PASS", "FAIL", "BLOCKED", "NOT_RUN"].map((status) => [status, results.filter((item) => item.result === status).length]));
  fs.writeFileSync(path.join(outputDir, "results.json"), JSON.stringify({ baseURL, slowMo, totalCatalog: catalog.length, selected: selected.length, summary, results }, null, 2));
  const esc = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
  const rows = results.map((item) => `<tr><td>${esc(item.id)}</td><td>${esc(item.title)}</td><td>${esc(item.actor)}</td><td class="${item.result}">${esc(item.result)}</td><td>${esc(item.notes)}</td><td><a href="${esc(item.screenshot)}">Screenshot</a></td></tr>`).join("");
  fs.writeFileSync(path.join(outputDir, "report.html"), `<!doctype html><html><head><meta charset="utf-8"><title>Factory UAT Guided Results</title><style>body{font:14px Arial;margin:32px;color:#172033}h1{color:#16345f}.cards{display:flex;gap:12px}.card{border:1px solid #cbd5e1;padding:14px;border-radius:8px}table{width:100%;border-collapse:collapse;margin-top:20px}th{background:#16345f;color:#fff;text-align:left}td,th{border:1px solid #cbd5e1;padding:8px}.PASS{color:#16733d;font-weight:bold}.FAIL{color:#b42318;font-weight:bold}.BLOCKED{color:#a16207;font-weight:bold}</style></head><body><h1>Maharaja Factory OS — Guided UAT Results</h1><p>${esc(baseURL)} • Slow motion ${slowMo} ms • ${new Date().toLocaleString()}</p><div class="cards">${Object.entries(summary).map(([key,value]) => `<div class="card"><b>${key}</b><div>${value}</div></div>`).join("")}</div><table><thead><tr><th>ID</th><th>Case</th><th>Persona</th><th>Result</th><th>Notes</th><th>Evidence</th></tr></thead><tbody>${rows}</tbody></table></body></html>`);
}

let interrupted = false;
process.on("SIGINT", () => { interrupted = true; for (const session of sessions.values()) session.resolveResult?.({ result: "NOT_RUN", notes: "Run interrupted" }); });

try {
  for (const execution of executions) {
    if (interrupted) break;
    const { testCase, actor } = execution;
    const sessionKey = testCase.id.startsWith("AUTH-") ? `${testCase.id}-${actor}` : actor;
    const session = sessions.get(sessionKey) ?? await createSession(actor, sessionKey);
    session.currentCase = testCase;
    if (needsAuthentication(testCase) && !session.authenticated) {
      await login(session.page, actor);
      session.authenticated = true;
    }
    const route = pageRoute(testCase);
    await session.page.goto(`${baseURL}${route}`, { waitUntil: "domcontentloaded" });
    await installOverlay(session.page, session);
    const beforeName = `${String(results.length + 1).padStart(3, "0")}-${safeName(testCase.id)}-before.png`;
    await session.page.screenshot({ path: path.join(outputDir, "screenshots", beforeName) });
    let payload;
    if (automaticResult) {
      await session.page.waitForTimeout(Math.max(slowMo * Math.max(testCase.steps.length, 1), 500));
      payload = { result: automaticResult, notes: "Automatic result requested by runner option." };
    } else {
      payload = await new Promise((resolve) => { session.resolveResult = resolve; });
      session.resolveResult = null;
    }
    const afterName = `${String(results.length + 1).padStart(3, "0")}-${safeName(testCase.id)}-after.png`;
    await session.page.screenshot({ path: path.join(outputDir, "screenshots", afterName) });
    results.push({
      id: testCase.id,
      title: testCase.title,
      section: testCase.section,
      actor,
      result: payload.result,
      notes: payload.notes ?? "",
      url: session.page.url(),
      timestamp: new Date().toISOString(),
      screenshot: `screenshots/${afterName}`,
    });
    await writeReport();
  }
} finally {
  for (const session of sessions.values()) {
    await session.context.tracing.stop({ path: path.join(outputDir, "traces", `${safeName(session.key)}.zip`) }).catch(() => undefined);
    await session.context.close().catch(() => undefined);
  }
  await browser.close().catch(() => undefined);
  await writeReport();
  console.info(`Guided UAT report: ${path.join(outputDir, "report.html")}`);
}
