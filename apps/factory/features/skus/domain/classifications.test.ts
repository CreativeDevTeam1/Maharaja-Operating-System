import { describe, expect, it } from "vitest";
import { classificationLabel } from "./classifications";
import { CREATE_SKU_CLASSIFICATIONS } from "./types";

describe("SKU creation classifications", () => {
  it("offers only raw and consumable when creating an SKU", () => {
    expect(CREATE_SKU_CLASSIFICATIONS).toEqual(["Raw", "Consumable"]);
  });

  it("shows the required Arabic labels", () => {
    expect(classificationLabel("Raw", "ar")).toBe("خام");
    expect(classificationLabel("Consumable", "ar")).toBe("قابل للاستخدام");
  });
});
