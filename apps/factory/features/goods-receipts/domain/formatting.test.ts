import { describe, expect, it } from "vitest";
import { formatMoney, formatQuantity } from "./formatting";

// Intl separates currency and amount with a non-breaking space.
const money = (value: number, digits?: number) => formatMoney(value, digits).replace(/\u00a0/g, " ");

describe("formatMoney", () => {
  // TC-05 reads the line total off this screen to check it against the supplier's
  // invoice. Dropping the minor units above 100 made 1,200.49 read as "EGP 1,200".
  it("keeps both minor units on large amounts", () => {
    expect(money(1200)).toBe("EGP 1,200.00");
    expect(money(1200.49)).toBe("EGP 1,200.49");
  });

  it("keeps both minor units on small amounts", () => {
    expect(money(0.5)).toBe("EGP 0.50");
  });

  it("still allows extra precision for per-gram prices", () => {
    expect(money(0.0325, 4)).toBe("EGP 0.0325");
  });

  it("falls back to zero for non-finite input", () => {
    expect(money(Number.NaN)).toBe("EGP 0.00");
  });
});

describe("goods receipt quantity units", () => {
  it("formats each SKU quantity with its own unit", () => {
    expect(formatQuantity(12, "pcs", "ar")).toBe("12 قطعة");
    expect(formatQuantity(750, "ml", "ar")).toBe("750 مل");
    expect(formatQuantity(2, "g", "en")).toBe("2 g");
  });
});
