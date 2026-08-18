import fs from "node:fs";
import path from "node:path";
import { expect, test } from "@playwright/test";

const factoryRoot = path.resolve(__dirname, "..");

test("Main Inventory is fixed to raw stock at FACTORY-MAIN without a location filter", () => {
  const repository = fs.readFileSync(
    path.join(factoryRoot, "features/inventory/infrastructure/api-inventory-repository.ts"),
    "utf8",
  );
  const stockSection = fs.readFileSync(
    path.join(factoryRoot, "features/inventory/ui/sections/current-stock.tsx"),
    "utf8",
  );

  expect(repository).toContain('row.locationCode === "FACTORY-MAIN" && row.classification === "Raw"');
  expect(stockSection).not.toContain("SelectTrigger");
  expect(stockSection).not.toContain("ALL_LOCATIONS");
});
