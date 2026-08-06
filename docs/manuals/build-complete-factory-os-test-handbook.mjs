// Builds the Factory OS manual test handbook (HTML, and PDF with --pdf).
// Case content lives in handbook-cases.mjs; this file only renders it.
//
// Screenshots: drop a PNG named after the case id into docs/manuals/screenshots/
// (for example screenshots/GR-001.png) and it is embedded in that case
// automatically. scripts/capture-handbook-screenshots.mjs fills that folder from
// a running app. Missing files are simply skipped, so the build never breaks.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { sections as raw } from "./handbook-cases.mjs";

const manualDir = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(manualDir, "factory-os-complete-manual-test-handbook.html");
const SHOTS = path.join(manualDir, "screenshots");
const prepared = "4 August 2026";

const esc = (value = "") => String(value).replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");
const list = (value) => (Array.isArray(value) ? value : [value]);

// ---------------------------------------------------------------- diagrams --
// Plain inline SVG so the diagrams survive PDF printing with no dependencies.
// Three boxes per row keeps the text legible once the SVG is scaled to the
// printed column width; longer chains snake down to a second row.
const NODE_W = 152, NODE_H = 46, GAP = 30, PER_ROW = 3, ROW_H = NODE_H + 34;
const chain = (nodes, caption) => {
  const width = PER_ROW * NODE_W + (PER_ROW - 1) * GAP;
  const rows = Math.ceil(nodes.length / PER_ROW);
  const boxes = nodes.map((node, index) => {
    const col = index % PER_ROW, row = Math.floor(index / PER_ROW);
    const x = col * (NODE_W + GAP), y = row * ROW_H;
    const [line1, line2] = list(node);
    const last = index === nodes.length - 1;
    let arrow = "";
    if (!last && col < PER_ROW - 1) {
      arrow = `<path d="M${x + NODE_W + 5} ${y + NODE_H / 2} H${x + NODE_W + GAP - 7}" class="ar"/><path d="M${x + NODE_W + GAP - 7} ${y + NODE_H / 2} l-7 -4 v8 z" class="arh"/>`;
    } else if (!last) {
      const midY = y + NODE_H + 17;
      arrow = `<path d="M${x + NODE_W / 2} ${y + NODE_H + 4} V${midY} H${NODE_W / 2} V${y + ROW_H - 7}" class="ar"/><path d="M${NODE_W / 2} ${y + ROW_H - 5} l-4 -7 h8 z" class="arh"/>`;
    }
    return `<g><rect x="${x}" y="${y}" width="${NODE_W}" height="${NODE_H}" rx="6" class="nb"/>` +
      `<text x="${x + NODE_W / 2}" y="${y + (line2 ? 19 : 27)}" class="nt">${esc(line1)}</text>` +
      (line2 ? `<text x="${x + NODE_W / 2}" y="${y + 34}" class="ns mid">${esc(line2)}</text>` : "") +
      `</g>${arrow}`;
  }).join("");
  const height = (rows - 1) * ROW_H + NODE_H + 4;
  return figure(`<svg viewBox="0 -2 ${width} ${height}" width="100%" role="img" aria-label="${esc(caption)}">${boxes}</svg>`, caption);
};
const figure = (svg, caption) => `<figure class="fig">${svg}<figcaption>${esc(caption)}</figcaption></figure>`;

const bar = (x, y, w, h, cls) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="3" class="${cls}"/>`;
const label = (x, y, text, cls = "ns") => `<text x="${x}" y="${y}" class="${cls}" text-anchor="start">${esc(text)}</text>`;

const diagrams = {
  shell: chain([["Open the URL", "browser"], ["Login page", "no session yet"], ["Sign in", "one session"], ["Persona dashboard", "only your pages"]],
    "What a healthy start-up looks like: four steps, no blank screens in between."),
  permissions: chain([["Role permissions", "shared by everyone in the role"], ["+ direct permissions", "granted to one person"], ["= effective access", "what the menu shows"], ["Server check", "enforced on every call"]],
    "How access is decided. Hiding a menu item is not security — the server check is."),
  masterdata: chain([["Supplier", "who delivered"], ["SKU", "the product card, 0 g"], ["Goods receipt", "one delivery"], ["Batch", "this delivery + expiry"]],
    "Master data versus stock: only the goods receipt creates quantity."),
  receipt: chain([["Save receipt", "one click"], ["Purchase invoice", "the document"], ["Batch per line", "with expiry"], ["Stock-in movement", "quantity up"], ["New average cost", "WAC recalculated"], ["Finance document", "queued once"]],
    "One Save does six things. Verify all six before marking GR-001 as passed."),
  kitchen: chain([["Kitchen requests", "no stock moves"], ["Approver decides", "full / partial / reject"], ["Warehouse dispatches", "stock leaves here"], ["Kitchen confirms", "what really arrived"], ["Closed or discrepancy", "manager settles it"]],
    "The kitchen chain. Stock leaves the warehouse only at the third step."),
  branch: chain([["Approved branch order"], ["Dispatch (FEFO)", "stock leaves"], ["Branch confirms", "counts the packages"], ["Shortage", "DELIVERY_VARIANCE movement"], ["GM resolves", "accountable decision"]],
    "The branch chain. Unlike the kitchen, a branch shortage creates its own stock movement."),
  approval: chain([["Submit", "nothing moves yet"], ["Pending GM approval", "still nothing"], ["GM approves", "stock leaves now"], ["or GM rejects", "nothing ever moves"]],
    "Governed reductions: the deduction happens at approval, never at submission."),
  production: chain([["Recipe version", "the standard"], ["Start batch", "nothing consumed"], ["Record stages", "prep, cook, freeze"], ["Consume ingredients", "kitchen stock down"], ["Finalize", "finished stock up"]],
    "A production run. Ingredients leave at step four; finished goods appear at step five."),
  wac: figure(`<svg viewBox="0 0 640 138" width="100%" role="img" aria-label="Weighted average cost worked example">
    ${bar(0, 16, 168, 30, "b1")}${label(6, 36, "40,000 g @ 0.0300 = 1,200.00", "nt-l")}
    ${bar(178, 16, 252, 30, "b2")}${label(184, 36, "60,000 g @ 0.0500 = 3,000.00", "nt-l")}
    <text x="0" y="10" class="ns">what you already had</text><text x="178" y="10" class="ns">what just arrived</text>
    <path d="M215 52 V66 H215" class="ar"/><path d="M215 68 l-4 -7 h8 z" class="arh"/>
    ${bar(0, 74, 430, 32, "b3")}${label(8, 95, "100,000 g @ 0.0420 = 4,200.00 total value", "nt-l")}
    <text x="2" y="122" class="ns">(40,000 × 0.03 + 60,000 × 0.05) ÷ 100,000 = 0.042</text>
    <text x="2" y="132" class="ns">Never the plain average of 0.03 and 0.05.</text>
  </svg>`, "GR-015 worked example: how the weighted average cost is recalculated."),
  fefo: figure(`<svg viewBox="0 0 640 150" width="100%" role="img" aria-label="FEFO allocation worked example">
    <text x="0" y="12" class="ns">Batch A — expires 01 Sep 2026 (earliest)</text>
    ${bar(0, 18, 180, 26, "b1")}${label(8, 36, "3,000 g available", "nt-l")}
    <text x="0" y="66" class="ns">Batch B — expires 01 Oct 2026</text>
    ${bar(0, 72, 240, 26, "b2")}${label(8, 90, "4,000 g available", "nt-l")}
    <text x="330" y="12" class="ns">Request for 5,000 g is filled as:</text>
    ${bar(330, 18, 120, 26, "b1")}${label(338, 36, "3,000 from A", "nt-l")}
    ${bar(330, 50, 90, 26, "b2")}${label(338, 68, "2,000 from B", "nt-l")}
    ${bar(330, 84, 210, 26, "b3")}${label(338, 102, "= 5,000 g total", "nt-l")}
    <text x="0" y="128" class="ns">First Expired, First Out: empty the oldest batch before touching a newer one.</text>
    <text x="0" y="142" class="ns">Taking 5,000 g from Batch B while Batch A still has stock is a Blocker — it causes spoilage.</text>
  </svg>`, "KIT-011 worked example: how a dispatch is split across batches."),
};

// ------------------------------------------------------------------ render --
const html = [];
const h = (value) => html.push(value);
const table = (headers, rows, cls = "") => {
  h(`<table class="${cls}"><thead><tr>${headers.map((x) => `<th>${esc(x)}</th>`).join("")}</tr></thead><tbody>`);
  for (const row of rows) h(`<tr>${row.map((x) => `<td>${esc(x)}</td>`).join("")}</tr>`);
  h("</tbody></table>");
};
const bullets = (values) => `<ul>${list(values).map((x) => `<li>${esc(x)}</li>`).join("")}</ul>`;

for (const section of raw) {
  for (const c of section.cases) {
    if (!/^P[0-2]$/.test(c.priority) || !c.goal || !Array.isArray(c.steps) || !c.screen || !c.data) {
      throw new Error(`Malformed test case ${c.id}`);
    }
    if (c.figure && !diagrams[c.figure]) throw new Error(`${c.id} references unknown figure ${c.figure}`);
  }
}

const count = raw.reduce((sum, section) => sum + section.cases.length, 0);
const p0 = raw.reduce((sum, section) => sum + section.cases.filter((c) => c.priority === "P0").length, 0);

const personas = [
  ["General Manager", "Governs risk and makes the decisions that move governed stock", "GM dashboards, approvals, discrepancy reports, admin, audit, dead letters, Finance status", "Must never mark invoices paid, reconcile payments or edit accounting records"],
  ["Inventory Manager", "Owns the truth about factory stock", "Suppliers, SKUs, receipts, current stock, kitchen and branch dispatch, adjustments, employee consumption, alerts, Finance status", "Cannot approve governed reductions or override a Finance outcome"],
  ["Kitchen Manager", "Owns kitchen demand, receipt, prep and production", "Kitchen dashboard, requests, deliveries, stock, prep, consumption, alerts, recipes, production", "Cannot record supplier receipts, dispatch warehouse stock, or edit main inventory"],
  ["Factory Admin", "Owns users, configuration and technical recovery", "Roles and users, locations, HR, audit, dead letters, and Finance status where granted", "Is not automatically the business approver, and is never the accountant"],
  ["Warehouse Staff / Operational Employee", "Physical execution, delegated for now", "No complete standalone frontend persona exists today", "Do not raise the missing standalone role as a regression unless it is in this release's scope"],
];

const routes = [
  ["All authenticated", "/dashboard", "Persona dashboard"], ["GM", "/dashboard/general-manager", "GM overview"], ["GM", "/dashboard/general-manager/operations", "Operations"], ["GM", "/dashboard/general-manager/analytics", "Executive metrics"], ["GM", "/dashboard/general-manager/approvals", "Approval queue"],
  ["GM/Admin/Inventory", "/dashboard/admin/audit", "Audit"], ["GM/Admin", "/dashboard/admin/dead-letters", "Dead letters"], ["GM/Admin", "/dashboard/admin/hr", "HR"], ["GM/Admin", "/dashboard/admin/locations", "Locations"], ["users.read", "/dashboard/admin/roles", "Role management and user directory"], ["Legacy redirect", "/dashboard/admin/users", "Must safely redirect to role management"],
  ["GM/Inventory", "/dashboard/inventory", "Current stock"], ["suppliers.manage", "/dashboard/suppliers", "Suppliers"], ["skus.manage", "/dashboard/skus", "SKUs"], ["goods_receipts.record", "/dashboard/inventory/new-goods-receipt", "New receipt"], ["goods_receipts.record", "/dashboard/inventory/goods-receipts", "Saved receipts"], ["goods_receipts.record", "/dashboard/inventory/goods-receipts/saved", "Saved receipt context"],
  ["GM/Inventory", "/dashboard/inventory/kitchen-dispatch-queue", "Kitchen dispatch"], ["GM/Inventory", "/dashboard/inventory/branch-direct-distribution-queue", "Branch dispatch"], ["GM/Inventory", "/dashboard/inventory/branch-direct-distribution-queue/receipt-confirmation", "Branch receipt"], ["GM", "/dashboard/inventory/branch-discrepancy-report", "Branch discrepancies"], ["adjustments.submit", "/dashboard/inventory/inventory-adjustment", "Adjustments"], ["GM/Inventory", "/dashboard/inventory/employee-consumption-record", "Employee consumption"], ["GM/Inventory", "/dashboard/inventory/alerts-monitoring", "Inventory alerts"], ["GM/Inventory/Admin", "/dashboard/inventory/documents-finance-status", "Finance export status"],
  ["GM/Kitchen", "/dashboard/kitchen", "Kitchen overview"], ["GM/Kitchen", "/dashboard/kitchen/requests", "Requests"], ["GM/Kitchen", "/dashboard/kitchen/deliveries", "Deliveries"], ["GM", "/dashboard/kitchen/discrepancy-report", "Kitchen discrepancy report"], ["GM/Kitchen", "/dashboard/kitchen/stock", "Kitchen stock"], ["GM/Kitchen", "/dashboard/kitchen/prep", "Prep loss"], ["GM/Kitchen", "/dashboard/kitchen/consumption", "Kitchen consumption"], ["GM/Kitchen", "/dashboard/kitchen/alerts", "Kitchen alerts"],
  ["GM/Kitchen", "/dashboard/production/recipes", "Recipes"], ["GM/Kitchen", "/dashboard/production/batches", "Production batches"], ["GM/Kitchen/Inventory visibility", "/dashboard/production/exceptions", "Yield and deviation exceptions"], ["notifications.view", "/dashboard/notifications", "Notifications"], ["Owner only", "/dashboard/notifications/[id]", "Notification detail"],
];

const severity = [
  ["Blocker", "Do not release", "Login unavailable; a wrong stock or money figure; an unauthorized approval or data leak; a duplicated posting; lost or corrupted data"],
  ["Critical", "Fix before release", "A persona cannot complete a core flow; approval, FEFO or WAC behaves wrongly; a critical action is unreachable; an integration cannot recover"],
  ["Major", "Normally fix before release, or get written risk acceptance", "An important secondary behaviour is wrong; confusing validation; a filter or export is inaccurate; a recoverable failure"],
  ["Minor", "May be scheduled with the owner's agreement", "Cosmetic, alignment or wording issue with a safe workaround and no business or accessibility impact"],
];

h(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>Maharaja Factory OS — Complete Manual Test &amp; UAT Handbook</title><style>
@page { size: A4; margin: 16mm 13mm 16mm; @bottom-center { content: "Maharaja Factory OS • Manual Test Handbook • " counter(page) " / " counter(pages); color:#64748b; font:8pt Arial; } }
*{box-sizing:border-box} body{margin:0;color:#172033;font:9.2pt/1.45 Arial,"Noto Sans Arabic",sans-serif;background:#fff}
h1,h2,h3,h4{font-family:Arial,sans-serif;color:#13284b;break-after:avoid} h1{font-size:25pt;line-height:1.1;margin:0 0 10mm} h2{font-size:17pt;border-bottom:2px solid #d4a017;padding-bottom:2mm;margin:9mm 0 4mm} h3{font-size:12pt;margin:6mm 0 2.5mm} h4{font-size:10pt;margin:4mm 0 2mm}
p{margin:0 0 3mm} ul,ol{margin:1.2mm 0 2mm 4mm;padding-left:4mm} li{margin:0 0 1.2mm} a{color:#164e87;text-decoration:none}
.cover{min-height:255mm;padding:18mm 12mm 10mm;position:relative;page-break-after:always;background:linear-gradient(145deg,#f8fafc 0%,#eef4fa 62%,#fff8e6 100%);border-top:10mm solid #13284b}
.brand{font-size:10pt;letter-spacing:.18em;text-transform:uppercase;color:#8a6500;font-weight:700}.subtitle{font-size:13pt;color:#40536f;max-width:145mm}
.cover-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:3mm;margin:13mm 0 8mm}.metric{background:#fff;border:1px solid #d9e1ea;border-radius:3mm;padding:4mm}.metric b{display:block;color:#13284b;font-size:17pt}.metric span{color:#64748b;font-size:7.6pt;text-transform:uppercase;letter-spacing:.05em}
.cover-note{margin-top:8mm;padding:5mm;background:#13284b;color:#fff;border-radius:3mm}.meta{position:absolute;bottom:12mm;left:12mm;right:12mm;border-top:1px solid #cbd5e1;padding-top:4mm;color:#516078}
.front{page-break-after:always}
.callout{border-left:4px solid #d4a017;background:#fff9e8;padding:3.5mm 4mm;margin:3mm 0 5mm;break-inside:avoid}.danger{border-left-color:#b42318;background:#fff1f0}.info{border-left-color:#2563a6;background:#eff7ff}.business{border-left-color:#198754;background:#edf9f1}
.small{font-size:8pt;color:#526173}.mono{font-family:"Liberation Mono",monospace;font-size:8.2pt}.page-break{page-break-before:always}.muted{color:#64748b}
.toc{columns:2;column-gap:10mm}.toc div{break-inside:avoid;padding:1.4mm 0;border-bottom:1px dotted #cbd5e1}.toc a{display:flex;justify-content:space-between;gap:4mm}
.section-intro{color:#31435f;font-size:10pt;background:#f4f7fb;border-left:4px solid #13284b;padding:3mm 4mm;border-radius:0 2mm 2mm 0}
.case{border:1px solid #cfd8e3;border-radius:2.2mm;margin:0 0 5mm;break-inside:avoid;overflow:hidden}
.case-head{display:grid;grid-template-columns:20mm 1fr auto;gap:3mm;align-items:center;padding:2.6mm 3.5mm;background:#edf3f8;border-bottom:1px solid #cfd8e3}
.case-id{font:bold 9pt "Liberation Mono",monospace;color:#13284b}.case-title{font-weight:700;font-size:10.2pt}
.badges{white-space:nowrap}.badge{display:inline-block;border-radius:99px;padding:.8mm 2mm;margin-left:1mm;font:bold 6.8pt Arial;text-transform:uppercase;letter-spacing:.03em;background:#dbeafe;color:#164e87}
.badge.neg{background:#fee2e2;color:#991b1b}.badge.bus{background:#dcfce7;color:#166534}.badge.sec{background:#fef3c7;color:#854d0e}.badge.p0{background:#991b1b;color:#fff}
.goal{padding:2.4mm 3.5mm;background:#f8fbff;border-bottom:1px solid #dbe2ea;font-size:9.4pt}.goal b{color:#13284b}
.case-meta{display:grid;grid-template-columns:1fr 1fr;border-bottom:1px solid #dbe2ea}.case-meta div{padding:2.1mm 3.5mm;border-right:1px solid #dbe2ea}.case-meta div:last-child{border-right:0}
.label{display:block;font-size:6.7pt;font-weight:700;text-transform:uppercase;letter-spacing:.06em;color:#64748b;margin-bottom:.5mm}
.case-body{padding:3mm 3.5mm}
.block{margin:0 0 3mm}.block>.k{font-weight:700;color:#31435f;margin-bottom:1.2mm;font-size:8.6pt;text-transform:uppercase;letter-spacing:.04em}
table.io{margin:0 0 1mm}table.io td{font-size:8.2pt}table.io td:first-child{width:42mm;font-weight:700;color:#31435f;background:#f8fafc}
.expected{display:grid;grid-template-columns:1fr 1fr;gap:3mm;margin-top:1mm}
.expected>div{border:1px solid #cfe0cf;border-radius:1.5mm;padding:2.5mm;background:#fbfefb}.expected>div.d{border-color:#cddcee;background:#fafcff}
.expected strong{display:block;color:#166534;margin-bottom:1mm;font-size:8.6pt}.expected>div.d strong{color:#164e87}
.example{margin-top:2.5mm;border:1px solid #e2d5a8;background:#fffdf3;border-radius:1.5mm;padding:2.5mm}.example b{color:#8a6500}
.bugs{margin-top:2.5mm;border:1px solid #f0c9c4;background:#fff7f6;border-radius:1.5mm;padding:2.5mm}.bugs b{color:#991b1b}
.fig{margin:2.5mm 0;padding:3mm;border:1px solid #dbe2ea;border-radius:1.5mm;background:#fcfdff;break-inside:avoid}
.fig figcaption{font-size:7.8pt;color:#516078;margin-top:1.5mm}
.fig .nb{fill:#eef4fb;stroke:#9db6d4}.fig .nt{fill:#13284b;font:bold 9px Arial;text-anchor:middle}.fig .nt-l{fill:#13284b;font:bold 10px Arial}
.fig .ns{fill:#516078;font:8.5px Arial}.fig .mid{text-anchor:middle}
.fig .ar{stroke:#7d93b0;stroke-width:1.4;fill:none}.fig .arh{fill:#7d93b0}
.fig .b1{fill:#dbeafe;stroke:#7ea6d8}.fig .b2{fill:#fde9c8;stroke:#d8b070}.fig .b3{fill:#dcfce7;stroke:#7cc79b}
.shot{margin:2.5mm 0;border:1px solid #dbe2ea;border-radius:1.5mm;padding:2mm;break-inside:avoid}.shot img{width:100%;display:block;border:1px solid #eef2f7}.shot figcaption{font-size:7.8pt;color:#516078;margin-top:1.5mm}
.result{display:grid;grid-template-columns:repeat(4,1fr);gap:2mm;background:#fafafa;border-top:1px solid #dbe2ea;padding:2.5mm 3.5mm;color:#475569}.check{font-family:"Liberation Mono",monospace}
table{width:100%;border-collapse:collapse;margin:2.5mm 0 5mm;break-inside:auto} tr{break-inside:avoid}
th{background:#13284b;color:#fff;text-align:left;font-size:7.5pt;padding:2.2mm;border:1px solid #263e63}
td{vertical-align:top;padding:2mm;border:1px solid #d4dde7;font-size:8pt} tbody tr:nth-child(even){background:#f8fafc}
.route-table td:nth-child(2){font-family:"Liberation Mono",monospace;font-size:7.4pt}
.index-table td:first-child{font-family:"Liberation Mono",monospace}.index-table td:first-child,.index-table th:first-child{width:22mm}.index-table td:nth-child(3),.index-table th:nth-child(3){width:26mm}.index-table td:nth-child(4),.index-table th:nth-child(4){width:16mm}
.defect{border:1px solid #cbd5e1;padding:4mm;margin:4mm 0;break-inside:avoid}.sign{height:17mm}
@media print{a{color:inherit}.cover,th,.case-head,.badge,.cover-note,.goal,.expected>div,.example,.bugs,.section-intro{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
</style></head><body>`);

h(`<section class="cover"><div class="brand">Maharaja Operating System</div><h1>Factory OS<br>Complete Manual Test &amp; UAT Handbook</h1>
<p class="subtitle">Written for a tester who has never seen this system. Every case explains what it proves, exactly what to type, what you should see on the screen, what should have changed behind the screen, a worked example with real numbers, and the signs that mean it is a bug.</p>
<div class="cover-grid"><div class="metric"><b>${count}</b><span>Detailed cases</span></div><div class="metric"><b>${p0}</b><span>Release blockers (P0)</span></div><div class="metric"><b>${raw.length}</b><span>Sections</span></div><div class="metric"><b>4</b><span>Active personas</span></div></div>
<div class="cover-note"><b>The one rule that matters:</b> a green success message on screen is not a pass. For every workflow that touches stock, check the source status, the destination view, the quantity, the batch allocation, the movement or voucher, the notification and the audit entry — the case tells you which ones.</div>
<div class="meta"><b>Document status:</b> Production-candidate UAT baseline<br><b>Prepared:</b> ${prepared} &nbsp; • &nbsp; <b>System snapshot:</b> current repository implementation<br><b>Owner:</b> ____________________ &nbsp; • &nbsp; <b>Release/build:</b> ____________________</div></section>`);

h(`<section class="front"><h2>How to use this handbook</h2>
<div class="callout info"><b>New to manual testing? Start here.</b> Work in order. Fill in the Test Run Cover Sheet, run Section 01, then work through the sections for each persona. Use a separate private browser window for every persona — never reuse a General Manager session to perform an Inventory or Kitchen step, or the permission tests prove nothing.</div>
<h3>How to read a test case</h3><p>Every case has the same eight parts, in the same order:</p>`);
table(["Part of the case", "What it means", "What you do with it"], [
  ["Why this matters", "One plain sentence explaining what the case proves.", "Read it first. If you understand this, you will spot a failure the steps did not predict."],
  ["Before you start", "What must already exist in the environment.", "Set it up, or mark the case BLOCKED — do not improvise a substitute."],
  ["What you enter", "A table of exactly which value goes in which field.", "Type these values, but add your run ID to free-text names so records stay unique."],
  ["What you do", "The clicks, in order.", "Do them exactly once, unless the case is deliberately testing double-clicks."],
  ["What you should SEE", "The visible result, in plain language.", "Check every line. One wrong line is a FAIL."],
  ["What should have CHANGED", "The result behind the screen: stock, batches, movements, audit.", "Verify it on the other pages named in the case, not just on the success message."],
  ["Worked example", "The same case with real numbers filled in.", "Use it to check your arithmetic before you accuse the system of being wrong."],
  ["It is a bug if…", "Failure signals that are easy to miss.", "If you see one of these, it is a FAIL even if everything else looked right."],
]);
h(`<h3>Result definitions</h3>`);
table(["Result", "Use it when"], [["PASS", "Everything under 'What you should SEE' and 'What should have CHANGED' is correct."], ["FAIL", "At least one expected result is wrong, missing, unauthorized, duplicated or unclear."], ["BLOCKED", "The case cannot run because something it needs is unavailable. This is not a pass."], ["NOT RUN", "Not executed yet."], ["N/A", "Only with written product-owner approval, and record the reason."]]);
h(`<h3>Test Run Cover Sheet</h3>`);
table(["Field", "Fill in before you start"], [["Release / build / commit", ""], ["Frontend URL", ""], ["API / environment", ""], ["Database / seed version", ""], ["Browser + version", ""], ["Desktop / tablet / mobile", ""], ["English / Arabic", ""], ["Tester + date and time", ""], ["Run ID prefix", "Example: UAT-20260804-A"], ["Known approved limitations", ""], ["Data reset / backup confirmed", ""]]);
h(`<div class="callout danger"><b>Production-data safety:</b> run every create, approve, void, retry, delete and security case in a production-like staging environment. If you must test against production, get written authorization first, use isolated QA records only, never touch real stock, users or locations, and skip all destructive and fault-injection cases.</div></section>`);

h(`<section class="front"><h2>The business in one page</h2>
<p>Factory OS owns operational truth: who supplied an item, what was received, where each batch moved, what the kitchen and the branches actually got, and who approved every exception. A separate Finance application owns payment, reconciliation and accounting. Factory OS hands documents to Finance; it never marks anything paid.</p>`);
h(diagrams.masterdata);
h(diagrams.receipt);
h(`<h3>Who does what</h3>`);
table(["Persona", "What they are responsible for", "What they mainly use", "What they must never be able to do"], personas);
h(`<h3>The eight rules to memorize before you test</h3><ul>
<li><b>Everything is in grams.</b> 1 kg = 1,000 g. You type 40 kg as <span class="mono">40000</span>. Most 'wrong quantity' defects are really this.</li>
<li><b>An SKU is a product card; a batch is one delivery.</b> Creating an SKU creates zero stock. Every delivery of that product creates a new batch with its own expiry date.</li>
<li><b>WAC (weighted average cost)</b> = (old quantity × old WAC + received quantity × new unit cost) ÷ new total quantity. It is never the plain average of two prices.</li>
<li><b>FEFO (First Expired, First Out).</b> Stock that leaves always comes from the batch that expires soonest.</li>
<li><b>Submitting is not deducting.</b> An adjustment or a staff-meal record moves no stock. Only the GM's approval does. A rejection moves nothing, ever.</li>
<li><b>A kitchen shortfall</b> is recorded in the delivery ledger. It does not create a DELIVERY_VARIANCE stock movement.</li>
<li><b>A branch shortfall</b> does create a DELIVERY_VARIANCE movement, classified BRANCH_DISPATCH with reference BRANCH_RECEIPT.</li>
<li><b>The Finance boundary.</b> Factory OS may send and re-send operational documents. It never marks paid and never reconciles.</li>
</ul>
<div class="callout business"><b>The golden reconciliation.</b> At any moment: closing stock = opening stock + valid receipts − dispatches − approved adjustments − approved employee consumption − production and prep use ± valid reversals. Anything still pending, or rejected, must contribute exactly zero. If your numbers do not add up, one of the cases in Sections 05 to 09 has failed.</div></section>`);

h(`<section class="front"><h2>Test data and accounts</h2>
<p>Confirm every credential and its scope with the environment owner before you begin. The accounts below are development seeds documented in this repository — never assume these passwords exist in production.</p>`);
table(["Username", "Role / scope", "Development password", "Used for"], [["gm", "General Manager", "P@ssw0rd!2026", "Approvals, governance, administration"], ["inventory", "Inventory Manager", "P@ssw0rd!2026", "Receiving and stock workflows"], ["kitchen", "Kitchen Manager, KITCHEN-MAIN", "P@ssw0rd!2026", "Main kitchen"], ["kitchen-spices", "Kitchen Manager, KITCHEN-SPICES", "P@ssw0rd!2026", "Scope isolation tests"], ["branch-ops", "Branch steps, currently GM-backed", "P@ssw0rd!2026", "Branch workflow in staging"]]);
h(`<h3>Reusable QA records — create these once, then reuse them all week</h3>`);
table(["Record", "Value to use", "Why you need it"], [["Run ID", "UAT-YYYYMMDD-A", "Append it to every free-text name and number so your records are unique and findable"], ["Supplier", "Nile Fresh Foods UAT-…", "A disposable active supplier"], ["Raw SKU", "QA-RICE-UAT-…, unit g", "Receipts, WAC, FEFO, consumption"], ["Finished SKU", "FIN-QA-MEAL-UAT-…", "Production output"], ["Receipt 1", "40,000 g × 0.0300, earlier expiry", "Your opening batch"], ["Receipt 2", "60,000 g × 0.0500, later expiry", "Produces WAC 0.0420 and lets you test a FEFO split"], ["Locations", "FACTORY-MAIN, KITCHEN-MAIN, KITCHEN-SPICES, BRANCH-01, VIRTUAL-CONSUME", "Use the existing critical locations — never deactivate them"]]);
h(`<div class="callout"><b>Write these down before you test anything:</b> the opening quantity and average cost of every SKU you will touch; the ids of your supplier, SKUs and locations; the configured receipt-variance and production-deviation tolerances; the allowed file types and sizes; the session timeout; the approval SLA; the supported browsers; and the agreed performance targets. Half the cases in this handbook ask you to compare against these numbers.</div></section>`);

h(`<section class="front"><h2>Table of contents</h2><div class="toc">`);
for (const s of raw) h(`<div><a href="#s${s.number}"><span>${s.number}. ${esc(s.title)}</span><b>${s.cases.length} cases</b></a></div>`);
h(`<div><a href="#appendix-a"><span>Appendix A. Route checklist</span><b>${routes.length} routes</b></a></div><div><a href="#appendix-b"><span>Appendix B. Defects and severity</span><b>Template</b></a></div><div><a href="#appendix-c"><span>Appendix C. Release sign-off</span><b>Go / No-Go</b></a></div></div></section>`);

for (const section of raw) {
  h(`<section id="s${section.number}" class="page-break"><h2>${section.number}. ${esc(section.title)}</h2><p class="section-intro">${esc(section.plain)}</p>`);
  h(`<h3>Cases in this section</h3>`);
  table(["ID", "What it checks", "Type", "Priority"], section.cases.map((c) => [c.id, c.title, c.type, c.priority]), "index-table");
  for (const c of section.cases) {
    const typeClass = /negative/i.test(c.type) ? "neg" : /security|permission/i.test(c.type) ? "sec" : /business|journey|math|exception|safeguard/i.test(c.type) ? "bus" : "";
    const shot = path.join(SHOTS, `${c.id}.png`);
    h(`<article class="case">`);
    h(`<div class="case-head"><span class="case-id">${esc(c.id)}</span><span class="case-title">${esc(c.title)}</span><span class="badges"><span class="badge ${typeClass}">${esc(c.type)}</span><span class="badge ${c.priority === "P0" ? "p0" : ""}">${esc(c.priority)}</span></span></div>`);
    h(`<div class="goal"><b>Why this matters:</b> ${esc(c.goal)}</div>`);
    h(`<div class="case-meta"><div><span class="label">Who runs it</span>${esc(c.persona)}</div><div><span class="label">Where</span><span class="mono">${esc(c.route)}</span></div></div>`);
    h(`<div class="case-body">`);
    h(`<div class="block"><div class="k">Before you start</div><div>${esc(c.pre)}</div></div>`);
    h(`<div class="block"><div class="k">What you enter</div>`);
    table(["Field", "Value to use"], list(c.input), "io");
    h(`</div>`);
    h(`<div class="block"><div class="k">What you do</div><ol>${list(c.steps).map((x) => `<li>${esc(x)}</li>`).join("")}</ol></div>`);
    h(`<div class="expected"><div><strong>What you should SEE on the screen</strong>${bullets(c.screen)}</div><div class="d"><strong>What should have CHANGED behind the screen</strong>${bullets(c.data)}</div></div>`);
    if (c.example) h(`<div class="example"><b>Worked example:</b> ${esc(c.example)}</div>`);
    if (c.wrong) h(`<div class="bugs"><b>It is a bug if…</b>${bullets(c.wrong)}</div>`);
    if (c.figure) h(diagrams[c.figure]);
    if (fs.existsSync(shot)) h(`<figure class="shot"><img src="screenshots/${c.id}.png" alt="${esc(c.title)}"><figcaption>Reference screenshot for ${esc(c.id)}. Your screen should look like this before you begin.</figcaption></figure>`);
    h(`</div>`);
    h(`<div class="result"><span class="check">□ PASS</span><span class="check">□ FAIL</span><span class="check">□ BLOCKED</span><span>Evidence / defect: ____________</span></div>`);
    h(`</article>`);
  }
  h("</section>");
}

h(`<section id="appendix-a" class="page-break"><h2>Appendix A. Route and page checklist</h2><p>Work through this list once per persona for case SMK-003. Tick each route, note the page title and the result, and take one screenshot per page.</p>`);
table(["Who can open it", "Route", "What the page is"], routes, "route-table");
h(`</section>`);

h(`<section id="appendix-b" class="page-break"><h2>Appendix B. Reporting a defect</h2><p>Choose the severity from the business impact, not from how annoyed you are.</p>`);
table(["Severity", "What it means for the release", "Typical examples"], severity);
h(`<div class="defect"><h3>Copy this template into your defect tracker</h3>
<p><b>Title:</b> [Module] the short, observable failure</p>
<p><b>Release / environment:</b> build, URL, database seed, browser and version</p>
<p><b>Persona and account:</b> which role, which username</p>
<p><b>Handbook case:</b> the case id, for example GR-015</p>
<p><b>Exact input used:</b> copy the values from the case's 'What you enter' table, including your run ID</p>
<p><b>Steps to reproduce:</b> numbered, starting from a signed-out browser</p>
<p><b>Expected (screen):</b> quote the 'What you should SEE' line that failed</p>
<p><b>Expected (data):</b> quote the 'What should have CHANGED' line that failed</p>
<p><b>Actual result:</b> what really happened, with the numbers you observed</p>
<p><b>Evidence:</b> before and after screenshots, record ids, the API response, the audit entry</p>
<p><b>Severity and business impact:</b> what goes wrong for the factory if this ships</p>
<p><b>Notes:</b> is it repeatable, does it happen in both languages, in other browsers</p></div></section>`);

h(`<section id="appendix-c" class="page-break"><h2>Appendix C. Release sign-off</h2><h3>Exit criteria</h3>`);
table(["Done", "Required evidence"], [["□", `All ${p0} P0 cases passed, and none is Blocked.`], ["□", "All P1 cases passed, or have written business and security risk acceptance."], ["□", "Every open defect has a severity, an owner and a decision."], ["□", "Stock reconciles: the golden reconciliation holds for every QA SKU."], ["□", "No duplicate postings anywhere in the finance document tabs."], ["□", "Permission boundary cases passed for all four personas."], ["□", "Accessibility cases NFR-002 to NFR-005 passed."], ["□", "Performance measured against the agreed targets and recorded."], ["□", "Backup and restore drill evidence attached."], ["□", "Arabic and English both verified on the critical flows."]]);
h(`<h3>Execution summary</h3>`);
table(["Metric", "Count"], [["Total detailed cases", String(count)], ["Passed", ""], ["Failed", ""], ["Blocked", ""], ["Not run", ""], ["N/A with approval", ""], ["Open Blocker defects", ""], ["Open Critical defects", ""]]);
h(`<h3>Approval</h3>`);
table(["Role", "Name", "Decision", "Signature and date"], [["QA lead", "", "Go / No-Go", ""], ["General Manager / business owner", "", "Go / No-Go", ""], ["Release owner", "", "Go / No-Go", ""]]);
h(`<div class="callout business"><b>Final rule:</b> release exactly the build that was tested. If code, environment variables, permissions or seed data change after sign-off, re-run Section 01 plus every P0 case touched by the change.</div></section>`);

h(`</body></html>`);

fs.writeFileSync(OUT, html.join("\n"), "utf8");

// The guided UAT runner consumes flat string fields; give it those without
// duplicating the content the handbook renders as structured blocks.
export const sections = raw.map((section) => ({
  ...section,
  purpose: section.plain,
  cases: section.cases.map((c) => ({
    ...c,
    input: list(c.input).map(([field, value]) => `${field}: ${value}`).join("; "),
    steps: list(c.steps),
    ui: list(c.screen).join(" "),
    business: list(c.data).join(" "),
  })),
}));

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`${OUT}\n${count} cases (${p0} P0)`);
  if (process.argv.includes("--pdf")) {
    const { chromium } = await import("@playwright/test");
    const browser = await chromium.launch();
    const page = await browser.newPage();
    await page.goto(`file://${OUT}`, { waitUntil: "networkidle" });
    // Without this the print job occasionally truncates mid-document.
    await page.evaluate(() => document.fonts.ready);
    const pdf = OUT.replace(/\.html$/, ".pdf");
    await page.pdf({ path: pdf, format: "A4", printBackground: true, margin: { top: "16mm", bottom: "16mm", left: "13mm", right: "13mm" } });
    await browser.close();
    console.log(pdf);
  }
}
