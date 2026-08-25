import { describe, expect, it } from "vitest";
import { localizeValidationMessage } from "../../../lib/validation-messages";
import { EMPTY_SKU_FORM } from "./types";
import { validateSkuForm } from "./validation";

/**
 * TC-03: bad master data poisons every transaction downstream, so a blocked save
 * must name each offending field rather than report one generic failure.
 */
describe("validateSkuForm", () => {
  it("names every missing required field at once", () => {
    const errors = validateSkuForm({ ...EMPTY_SKU_FORM, nameEn: "Flour", unitOfMeasure: "g" });

    expect(errors.code).toBe("Code is required.");
    expect(errors.nameAr).toBe("Arabic name is required.");
    expect(errors.classification).toBe("Classification is required.");
    expect(errors.nameEn).toBeUndefined();
  });

  it("rejects a deviation tolerance above 100%", () => {
    const errors = validateSkuForm({
      ...EMPTY_SKU_FORM,
      code: "RAW-1",
      nameEn: "Flour",
      nameAr: "دقيق",
      classification: "Raw",
      unitOfMeasure: "g",
      deviationTolerancePercent: 101,
    });

    expect(errors.deviationTolerancePercent).toBe("Deviation tolerance must be between 0% and 100%.");
  });

  it("accepts a complete form", () => {
    const errors = validateSkuForm({
      ...EMPTY_SKU_FORM,
      code: "RAW-1",
      nameEn: "Flour",
      nameAr: "دقيق",
      classification: "Raw",
      unitOfMeasure: "g",
    });

    expect(errors).toEqual({});
  });

  it("rejects system-generated and retired classifications", () => {
    for (const classification of ["Prepared", "Finished", "Packaging"])
      expect(validateSkuForm({ ...EMPTY_SKU_FORM, classification }).classification)
        .toBe("Classification must be Raw, Consumable, or Both.");
  });

  it("rejects units outside grams, milliliters, and pieces", () => {
    const errors = validateSkuForm({
      ...EMPTY_SKU_FORM,
      code: "RAW-1",
      nameEn: "Flour",
      nameAr: "دقيق",
      classification: "Raw",
      unitOfMeasure: "kg",
    }, ["g", "ml", "pcs"]);

    expect(errors.unitOfMeasure).toBe("Unit of measure must be one of: g, ml, pcs.");
  });

  // The factory floor runs bilingual: an error the Arabic UI shows in English is
  // an error the person reading it cannot act on.
  it("has Arabic copy for every message it can produce", () => {
    const errors = validateSkuForm({ ...EMPTY_SKU_FORM, deviationTolerancePercent: 101 });

    for (const message of Object.values(errors))
      expect(localizeValidationMessage(message!, "ar")).not.toBe(message);
  });
});
