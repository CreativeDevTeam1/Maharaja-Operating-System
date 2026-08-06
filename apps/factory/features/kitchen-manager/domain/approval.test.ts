import { describe, expect, it } from "vitest";
import {
  approvalQuantities,
  canApproveAvailable,
  canApproveFull,
  coverageOf,
  coverageRatio,
  maxApprovable,
  partRequestGrams,
  totalAvailable,
  totalShortfall,
  validateCustomQty,
  willCreatePartRequest,
  worstCoverage,
} from "./approval";
import type { KitchenAvailabilitySnapshot, KitchenLineAvailability } from "./types";

function line(overrides: Partial<KitchenLineAvailability> = {}): KitchenLineAvailability {
  const requestedG = overrides.requestedG ?? 24_000;
  const availableG = overrides.availableG ?? 16_500;
  return {
    lineId: overrides.lineId ?? "line-1",
    itemId: overrides.itemId ?? "sku-1042",
    itemName: overrides.itemName ?? "Chicken breast",
    requestedG,
    availableG,
    shortfallG: overrides.shortfallG ?? Math.max(0, requestedG - availableG),
  };
}

function snapshot(...lines: KitchenLineAvailability[]): KitchenAvailabilitySnapshot {
  return { requestId: "req-1", checkedAt: "2026-08-06T10:00:00Z", lines };
}

describe("coverage", () => {
  it("reads full, partial and none off the numbers", () => {
    expect(coverageOf(line({ availableG: 24_000 }))).toBe("full");
    expect(coverageOf(line({ availableG: 30_000 }))).toBe("full");
    expect(coverageOf(line({ availableG: 16_500 }))).toBe("partial");
    expect(coverageOf(line({ availableG: 0 }))).toBe("none");
  });

  it("clamps the bar ratio to 0..1", () => {
    expect(coverageRatio(line({ availableG: 16_500 }))).toBeCloseTo(0.6875);
    expect(coverageRatio(line({ availableG: 48_000 }))).toBe(1);
    expect(coverageRatio(line({ availableG: 0 }))).toBe(0);
    // A zero-quantity line would otherwise divide by zero and render NaN width.
    expect(coverageRatio(line({ requestedG: 0, availableG: 0 }))).toBe(0);
  });

  it("takes the worst line, because a request is only as servable as its weakest", () => {
    expect(worstCoverage(snapshot(line({ availableG: 24_000 })))).toBe("full");
    expect(worstCoverage(snapshot(
      line({ lineId: "a", availableG: 24_000 }),
      line({ lineId: "b", availableG: 100 }),
    ))).toBe("partial");
    expect(worstCoverage(snapshot(
      line({ lineId: "a", availableG: 24_000 }),
      line({ lineId: "b", availableG: 0 }),
    ))).toBe("none");
    expect(worstCoverage(null)).toBe("none");
  });
});

describe("which buttons may be offered", () => {
  it("only enables approve-full when every line is covered", () => {
    expect(canApproveFull(snapshot(line({ availableG: 24_000 })))).toBe(true);
    expect(canApproveFull(snapshot(line({ availableG: 16_500 })))).toBe(false);
    expect(canApproveFull(null)).toBe(false);
  });

  it("disables approve-available when there is nothing to commit", () => {
    // §9: zero stock must not produce a 0 g approval — the backend refuses it, so the
    // button must not offer it either.
    expect(canApproveAvailable(snapshot(line({ availableG: 0 })))).toBe(false);
    expect(canApproveAvailable(snapshot(line({ availableG: 1 })))).toBe(true);
    expect(canApproveAvailable(snapshot())).toBe(false);
    expect(canApproveAvailable(null)).toBe(false);
  });

  it("still allows approve-available when only some lines have stock", () => {
    expect(canApproveAvailable(snapshot(
      line({ lineId: "a", availableG: 0 }),
      line({ lineId: "b", availableG: 500 }),
    ))).toBe(true);
  });
});

describe("quantities per decision shape", () => {
  const short = snapshot(line());

  it("approve-full commits what was asked for", () => {
    expect(approvalQuantities(short, "full")).toEqual({ "line-1": 24_000 });
  });

  it("approve-available commits exactly what is on hand", () => {
    expect(approvalQuantities(short, "available")).toEqual({ "line-1": 16_500 });
  });

  it("never lets available exceed requested", () => {
    const over = snapshot(line({ requestedG: 5_000, availableG: 9_000 }));
    expect(approvalQuantities(over, "available")).toEqual({ "line-1": 5_000 });
    expect(maxApprovable(line({ requestedG: 5_000, availableG: 9_000 }))).toBe(5_000);
  });

  it("custom uses what the approver typed", () => {
    expect(approvalQuantities(short, "custom", { "line-1": "9000" })).toEqual({ "line-1": 9_000 });
  });

  it("custom falls back to available on a line the approver never touched", () => {
    const two = snapshot(
      line({ lineId: "a", requestedG: 10_000, availableG: 4_000 }),
      line({ lineId: "b", requestedG: 2_000, availableG: 2_000 }),
    );
    // Untouched means "commit what you can", not a silent zero.
    expect(approvalQuantities(two, "custom", { a: "1000" })).toEqual({ a: 1_000, b: 2_000 });
  });

  it("treats an invalid custom entry as zero rather than sending it", () => {
    expect(approvalQuantities(short, "custom", { "line-1": "99999" })).toEqual({ "line-1": 0 });
    expect(approvalQuantities(short, "custom", { "line-1": "abc" })).toEqual({ "line-1": 0 });
  });
});

describe("custom entry validation", () => {
  const subject = line();

  it("accepts anything from zero up to the cap", () => {
    expect(validateCustomQty(subject, "0")).toEqual({ valid: true, value: 0 });
    expect(validateCustomQty(subject, "16500")).toEqual({ valid: true, value: 16_500 });
    expect(validateCustomQty(subject, " 100 ")).toEqual({ valid: true, value: 100 });
  });

  it("rejects past the cap, which is min(requested, available)", () => {
    expect(validateCustomQty(subject, "16501").reason).toBe("over-cap");
    expect(validateCustomQty(line({ requestedG: 500, availableG: 9_000 }), "600").reason).toBe("over-cap");
  });

  it("rejects negatives and non-numbers", () => {
    expect(validateCustomQty(subject, "-1").reason).toBe("negative");
    expect(validateCustomQty(subject, "").reason).toBe("not-a-number");
    expect(validateCustomQty(subject, "12g").reason).toBe("not-a-number");
  });
});

describe("what the approver is told will happen", () => {
  it("names the shortfall that becomes a part request", () => {
    const short = snapshot(line());
    const quantities = approvalQuantities(short, "available");

    expect(willCreatePartRequest(short, quantities)).toBe(true);
    expect(partRequestGrams(short, quantities)).toBe(7_500);
    expect(totalShortfall(short)).toBe(7_500);
    expect(totalAvailable(short)).toBe(16_500);
  });

  it("promises no part request when everything is covered", () => {
    const covered = snapshot(line({ availableG: 24_000 }));
    const quantities = approvalQuantities(covered, "full");

    expect(willCreatePartRequest(covered, quantities)).toBe(false);
    expect(partRequestGrams(covered, quantities)).toBe(0);
  });

  it("sums the shortfall across lines", () => {
    const two = snapshot(
      line({ lineId: "a", requestedG: 10_000, availableG: 4_000 }),
      line({ lineId: "b", requestedG: 2_000, availableG: 2_000 }),
    );
    const quantities = approvalQuantities(two, "available");

    expect(partRequestGrams(two, quantities)).toBe(6_000);
  });
});
