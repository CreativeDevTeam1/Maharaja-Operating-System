import { describe, expect, it } from "vitest";
import { formatQuantity } from "../../../lib/formatting";

describe("formatQuantity", () => {
  it("renders the SKU unit instead of assuming grams", () => {
    expect(formatQuantity(3, "pcs")).toBe("3 pcs");
    expect(formatQuantity(250.5, "ml")).toBe("250.5 ml");
  });
});
