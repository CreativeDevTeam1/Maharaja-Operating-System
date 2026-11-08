import { expect, test } from "@playwright/test";
import { applySplit, evenParts, planSplit, type Placement } from "../lib/dining-api";

// Pure checks of the split screen's plan (no browser, no API).
const units = (orderId: string, lineId: string, n: number, to: string): Placement[] =>
  Array.from({ length: n }, () => ({ orderId, lineId, to }));

test("even parts add up to the cent", () => {
  expect(evenParts(100, 3)).toEqual([33.33, 33.33, 33.34]);
  expect(evenParts(875.05, 4).reduce((s, n) => s + Math.round(n * 100), 0)).toBe(87505);
});

test("items to a new check: one split for all of them", () => {
  const plan = planSplit([...units("A", "naan", 1, "new:1"), ...units("A", "naan", 2, "A"), ...units("A", "lassi", 1, "new:1")]);
  expect(plan).toEqual([{ kind: "split", from: "A", to: "new:1", lines: [{ lineId: "naan", quantity: 1 }, { lineId: "lassi", quantity: 1 }] }]);
});

test("emptying a check into another is a plain merge, and splits run before joins", () => {
  const plan = planSplit([...units("A", "x", 2, "B"), ...units("B", "y", 1, "A"), ...units("B", "y", 1, "B")]);
  expect(plan).toEqual([
    { kind: "split", from: "B", to: "A", lines: [{ lineId: "y", quantity: 1 }] },
    { kind: "join", from: "A", to: "B" },
  ]);
});

test("two checks into the same new check: the second merges into the first", async () => {
  const calls: string[] = [];
  const api = {
    split: async (from: string) => { calls.push(`split ${from}`); return { id: `${from}'` } as never; },
    merge: async (target: string, source: string) => { calls.push(`merge ${source}→${target}`); return {} as never; },
  };
  await applySplit(planSplit([...units("A", "x", 1, "new:1"), ...units("A", "x", 1, "A"), ...units("B", "y", 1, "new:1"), ...units("B", "z", 1, "B")]), api);
  expect(calls).toEqual(["split A", "split B", "merge B'→A'"]);
});
