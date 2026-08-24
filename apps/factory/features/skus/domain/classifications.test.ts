import { describe, expect, it } from "vitest";
import { classificationLabel } from "./classifications";
import { CREATE_SKU_CLASSIFICATIONS, isMainInventoryClassification } from "./types";

describe("SKU creation classifications", () => {
  it("offers raw, consumable, or both when creating an SKU", () => {
    expect(CREATE_SKU_CLASSIFICATIONS).toEqual(["Raw", "Consumable", "Both"]);
  });

  it("shows the required Arabic labels", () => {
    expect(classificationLabel("Raw", "ar")).toBe("خام");
    expect(classificationLabel("Consumable", "ar")).toBe("قابل للاستخدام");
    expect(classificationLabel("Both", "ar")).toBe("خام وقابل للاستخدام");
  });

  it("excludes kitchen and production classifications from Main Inventory", () => {
    expect(["Raw", "Consumable", "Both"].every(isMainInventoryClassification)).toBe(true);
    expect(["Prepared", "Packaging", "Finished"].some(isMainInventoryClassification)).toBe(false);
  });
});
