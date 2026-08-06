// kitchen-module-manual.md -> .html -> .pdf (A4, printed by the chromium Playwright already has).
//
//   node docs/manuals/build-kitchen-module-manual.mjs
//
// marked comes from npx rather than package.json: one script, one document, no new dependency.

import fs from "node:fs";
import path from "node:path";
import { execFileSync } from "node:child_process";
import { fileURLToPath } from "node:url";

const dir = path.dirname(fileURLToPath(import.meta.url));
const md = path.join(dir, "kitchen-module-manual.md");
const html = path.join(dir, "kitchen-module-manual.html");
const pdf = path.join(dir, "kitchen-module-manual.pdf");

const body = execFileSync("npx", ["--yes", "marked", "--gfm", "-i", md], { encoding: "utf8", maxBuffer: 32 << 20 });

// Print CSS only: the deliverable is paper, so the rules that matter are page breaks and
// keeping tables/diagrams whole rather than anything responsive.
const css = `
@page { size: A4; margin: 16mm 14mm 18mm; }
:root { --ink:#111827; --muted:#4b5563; --line:#d1d5db; --accent:#1d4ed8; --bg:#f8fafc; }
* { box-sizing: border-box; }
body { font: 10.5pt/1.55 "Helvetica Neue", Arial, sans-serif; color: var(--ink); margin: 0; }
h1 { font-size: 22pt; line-height: 1.2; margin: 0 0 4mm; }
h2 { font-size: 15pt; margin: 10mm 0 3mm; padding-bottom: 1.5mm; border-bottom: 2px solid var(--accent); page-break-before: always; }
h1 + h2, h2:first-of-type { page-break-before: avoid; }
h3 { font-size: 12pt; margin: 6mm 0 2mm; color: #1f2937; }
h4 { font-size: 10.5pt; margin: 4mm 0 1.5mm; }
h2, h3, h4 { page-break-after: avoid; }
p, li { orphans: 3; widows: 3; }
ul, ol { padding-inline-start: 6mm; }
li { margin: 0.8mm 0; }
strong { color: #0f172a; }
a { color: var(--accent); text-decoration: none; }
hr { border: 0; border-top: 1px solid var(--line); margin: 6mm 0; }
code { font-family: "SFMono-Regular", Consolas, monospace; font-size: 9pt; background: var(--bg); border: 1px solid #e5e7eb; border-radius: 3px; padding: 0 1mm; }
pre { background: var(--bg); border: 1px solid var(--line); border-radius: 4px; padding: 3mm; overflow: hidden; page-break-inside: avoid; }
pre code { border: 0; background: none; padding: 0; font-size: 8.2pt; line-height: 1.35; white-space: pre-wrap; }
blockquote { margin: 3mm 0; padding: 2mm 4mm; border-inline-start: 3px solid #f59e0b; background: #fffbeb; page-break-inside: avoid; }
blockquote p { margin: 1mm 0; }
table { width: 100%; border-collapse: collapse; margin: 3mm 0; font-size: 8.8pt; page-break-inside: auto; }
th, td { border: 1px solid var(--line); padding: 1.4mm 2mm; text-align: start; vertical-align: top; }
th { background: #eef2ff; font-weight: 600; }
tr { page-break-inside: avoid; }
tbody tr:nth-child(even) { background: #fafafa; }
td code { font-size: 8pt; }
`;

fs.writeFileSync(
  html,
  `<!doctype html><html lang="en"><head><meta charset="utf-8">
<title>Factory OS — Kitchen &amp; Kitchen Manager Manual</title>
<style>${css}</style></head><body>${body}</body></html>`,
);
console.log(html);

const { chromium } = await import("@playwright/test");
const browser = await chromium.launch();
const page = await browser.newPage();
await page.goto(`file://${html}`, { waitUntil: "networkidle" });
// Without this the print job occasionally truncates mid-document.
await page.evaluate(() => document.fonts.ready);
await page.pdf({
  path: pdf,
  format: "A4",
  printBackground: true,
  margin: { top: "16mm", right: "14mm", bottom: "18mm", left: "14mm" },
  displayHeaderFooter: true,
  headerTemplate: "<div></div>",
  footerTemplate:
    '<div style="width:100%;font:8pt Arial;color:#6b7280;padding:0 14mm;display:flex;justify-content:space-between">' +
    "<span>Factory OS — Kitchen &amp; Kitchen Manager Manual</span>" +
    '<span class="pageNumber"></span></div>',
});
await browser.close();
console.log(pdf);
