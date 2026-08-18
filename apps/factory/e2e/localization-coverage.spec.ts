import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const localizationRoot = path.resolve(__dirname, "../localization");
const allowedIdenticalValues = new Set([
  "admin.permissionToggleLabel",
  "workQueue.titleWithReason",
]);

function flatten(value: unknown, prefix = "", output: Record<string, string> = {}) {
  if (!value || typeof value !== "object" || Array.isArray(value)) return output;
  for (const [key, child] of Object.entries(value)) {
    const fullKey = prefix ? `${prefix}.${key}` : key;
    if (child && typeof child === "object" && !Array.isArray(child)) flatten(child, fullKey, output);
    else if (typeof child === "string") output[fullKey] = child;
  }
  return output;
}

test("Arabic catalogue covers every English key without untranslated values", () => {
  const english = flatten(JSON.parse(fs.readFileSync(path.join(localizationRoot, "en.json"), "utf8")));
  const arabic = flatten(JSON.parse(fs.readFileSync(path.join(localizationRoot, "ar.json"), "utf8")));

  expect(Object.keys(arabic).sort()).toEqual(Object.keys(english).sort());
  const untranslated = Object.keys(english).filter(
    (key) => english[key] === arabic[key] && !allowedIdenticalValues.has(key),
  );
  expect(untranslated).toEqual([]);

  const latinOnly = Object.entries(arabic)
    .filter(([key, value]) => !allowedIdenticalValues.has(key) && /[A-Za-z]/.test(value) && !/[\u0600-\u06ff]/.test(value))
    .map(([key]) => key);
  expect(latinOnly).toEqual([]);
});
