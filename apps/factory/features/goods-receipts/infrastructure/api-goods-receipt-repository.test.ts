import { describe, expect, it } from "vitest";
import { detailLines } from "../domain/calculations";
import type { ReceiptLineInput, SkuOption } from "../domain/types";
import { toGoodsReceiptLineRequest } from "./api-goods-receipt-repository";
import { isMainInventoryClassification } from "../../skus/domain/types";

const sku: SkuOption = {
  id: "sku-1",
  code: "SKU-1",
  name: "Test SKU",
  unitOfMeasure: "pcs",
  isActive: true,
  perishable: false,
  currentWac: 0,
  currentStock: 0,
};

function detail(line: ReceiptLineInput) {
  return detailLines([line], [sku])[0]!;
}

describe("goods receipt API line contract", () => {
  it("never offers Prepared or Finished SKUs on a receipt line", () => {
    const visible = ["Raw", "Consumable", "Both", "Prepared", "Finished"]
      .filter(isMainInventoryClassification);

    expect(visible).toEqual(["Raw", "Consumable", "Both"]);
  });

  it("sends payment terms and due date on a credit receipt line", () => {
    const result = toGoodsReceiptLineRequest(detail({
      id: "line-1",
      skuId: sku.id,
      quantityGrams: "100",
      unitPrice: "2",
      expiryDate: "",
      perishable: false,
      paymentType: "credit",
      paymentTerms: "net-60",
      dueDate: "",
      taxTreatment: "taxable",
      taxRate: "14",
    }), "2026-10-12");

    expect(result).toEqual({
      skuId: "sku-1",
      quantityReceived: 100,
      unitCost: 2,
      expiryDate: null,
      paymentType: "credit",
      paymentTerms: "net-60",
      dueDate: "2026-12-11",
      taxTreatment: "taxable",
      taxRate: 14,
    });
  });

  it("clears terms and due date for a cash line", () => {
    const result = toGoodsReceiptLineRequest(detail({
      id: "line-1",
      skuId: sku.id,
      quantityGrams: "100",
      unitPrice: "2",
      expiryDate: "",
      perishable: false,
      paymentType: "cash",
      paymentTerms: "net-60",
      dueDate: "2026-10-18",
      taxTreatment: "exempt",
      taxRate: "14",
    }));

    expect(result).toMatchObject({ paymentType: "cash", paymentTerms: null, dueDate: null, taxTreatment: "exempt", taxRate: 0 });
  });
});
