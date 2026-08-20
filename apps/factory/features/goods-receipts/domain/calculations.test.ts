import { describe, expect, it } from "vitest";
import { calculateTotals, detailLines } from "./calculations";
import type { ReceiptLineInput, SkuOption } from "./types";

const sku: SkuOption = {
  id: "sku-1",
  code: "SKU-1",
  name: "Test SKU",
  unitOfMeasure: "g",
  isActive: true,
  perishable: false,
  currentWac: 1,
  currentStock: 100,
};

function line(patch: Partial<ReceiptLineInput> = {}): ReceiptLineInput {
  return {
    id: "line-1",
    skuId: sku.id,
    quantityGrams: "10",
    unitPrice: "2",
    expiryDate: "",
    perishable: false,
    paymentType: "cash",
    paymentTerms: "net-30",
    dueDate: "",
    taxTreatment: "taxable",
    taxRate: "14",
    ...patch,
  };
}

describe("per-SKU payment and tax calculations", () => {
  it("calculates tax independently for mixed receipt lines", () => {
    const details = detailLines([
      line(),
      line({ id: "line-2", paymentType: "credit", dueDate: "2026-09-30", taxTreatment: "exempt" }),
      line({ id: "line-3", taxTreatment: "zero-rated" }),
    ], [sku]);

    expect(details[0]).toMatchObject({ lineSubtotal: 20, taxRate: 14, taxAmount: 2.8, lineTotal: 22.8 });
    expect(details[1]).toMatchObject({ lineSubtotal: 20, taxRate: 0, taxAmount: 0, lineTotal: 20 });
    expect(details[2]).toMatchObject({ lineSubtotal: 20, taxRate: 0, taxAmount: 0, lineTotal: 20 });
    expect(calculateTotals(details).totalValue).toBeCloseTo(62.8);
  });

  it("requires a due date only for credit lines", () => {
    expect(detailLines([line({ paymentType: "credit" })], [sku])[0]?.errors)
      .toContain("Due date required for credit");
    expect(detailLines([line({ paymentType: "cash" })], [sku])[0]?.errors)
      .not.toContain("Due date required for credit");
  });

  it("rejects an out-of-range taxable rate but ignores a rate on exempt lines", () => {
    expect(detailLines([line({ taxRate: "" })], [sku])[0]?.errors)
      .toContain("Tax rate must be between 0 and 100");
    expect(detailLines([line({ taxRate: "101" })], [sku])[0]?.errors)
      .toContain("Tax rate must be between 0 and 100");
    expect(detailLines([line({ taxTreatment: "exempt", taxRate: "101" })], [sku])[0]?.errors)
      .not.toContain("Tax rate must be between 0 and 100");
  });
});
