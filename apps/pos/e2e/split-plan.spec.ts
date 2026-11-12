import { expect, test } from "@playwright/test";
import { evenParts, movesOf, type Placement } from "../lib/dining-api";

// Pure checks of the split screen's maths (no browser, no API).
const units = (orderId: string, lineId: string, n: number, to: string): Placement[] =>
  Array.from({ length: n }, () => ({ orderId, lineId, to }));

test("even parts add up to the cent", () => {
  expect(evenParts(100, 3)).toEqual([33.33, 33.33, 33.34]);
  expect(evenParts(875.05, 4).reduce((s, n) => s + Math.round(n * 100), 0)).toBe(87505);
});

test("units that stay are not moves; the rest group by line and destination", () => {
  const moves = movesOf([...units("A", "naan", 2, "A"), ...units("A", "naan", 1, "new:x"), ...units("A", "lassi", 2, "B")]);
  expect(moves).toEqual([
    { fromOrderId: "A", lineId: "naan", quantity: 1, toNew: 1 },
    { fromOrderId: "A", lineId: "lassi", quantity: 2, toOrderId: "B" },
  ]);
});

test("new checks are numbered in the order they appear, across source checks", () => {
  const moves = movesOf([...units("A", "x", 1, "new:b"), ...units("B", "y", 1, "new:a"), ...units("B", "z", 1, "new:b")]);
  expect(moves.map((m) => m.toNew)).toEqual([1, 2, 1]);
});
