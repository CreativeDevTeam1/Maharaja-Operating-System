import type { CoverageLevel, KitchenAvailabilitySnapshot, KitchenLineAvailability } from "./types";

/**
 * The approver picks a shape of decision; the quantities follow from it. Keeping the choice
 * separate from the numbers is what lets "approve available" restate itself the moment a
 * re-fetch changes what available means.
 */
export type ApprovalMode = "full" | "available" | "custom";

export function coverageOf(line: KitchenLineAvailability): CoverageLevel {
  if (line.availableG <= 0) return "none";
  return line.availableG >= line.requestedG ? "full" : "partial";
}

/** Availability as a proportion of what was asked for, clamped to 0–1 for the bar. */
export function coverageRatio(line: KitchenLineAvailability): number {
  if (line.requestedG <= 0) return 0;
  return Math.min(1, Math.max(0, line.availableG / line.requestedG));
}

/** The most severe coverage across every line — one request is only as servable as its worst line. */
export function worstCoverage(snapshot: KitchenAvailabilitySnapshot | null): CoverageLevel {
  if (!snapshot || snapshot.lines.length === 0) return "none";
  if (snapshot.lines.some((line) => coverageOf(line) === "none")) return "none";
  if (snapshot.lines.some((line) => coverageOf(line) === "partial")) return "partial";
  return "full";
}

/** The ceiling on a single line: never more than asked for, never more than the warehouse holds. */
export function maxApprovable(line: KitchenLineAvailability): number {
  return Math.max(0, Math.min(line.requestedG, line.availableG));
}

/**
 * Approve-full is only offered when every line is fully covered. Rendering it enabled
 * against short stock would put a button on screen that the backend is certain to refuse.
 */
export function canApproveFull(snapshot: KitchenAvailabilitySnapshot | null): boolean {
  return worstCoverage(snapshot) === "full";
}

/**
 * Approve-available needs something to commit. With nothing on hand it would stamp a 0 g
 * approval and spawn a part request identical to the original — the backend refuses that,
 * so the button must not offer it.
 */
export function canApproveAvailable(snapshot: KitchenAvailabilitySnapshot | null): boolean {
  if (!snapshot || snapshot.lines.length === 0) return false;
  return snapshot.lines.some((line) => maxApprovable(line) > 0);
}

export function totalShortfall(snapshot: KitchenAvailabilitySnapshot | null): number {
  if (!snapshot) return 0;
  return snapshot.lines.reduce((sum, line) => sum + Math.max(0, line.shortfallG), 0);
}

export function totalAvailable(snapshot: KitchenAvailabilitySnapshot | null): number {
  if (!snapshot) return 0;
  return snapshot.lines.reduce((sum, line) => sum + maxApprovable(line), 0);
}

/**
 * What a custom entry is allowed to be. Returned rather than thrown so the field can show
 * the reason inline while the approver is still typing.
 */
export function validateCustomQty(
  line: KitchenLineAvailability,
  raw: string,
): { valid: boolean; value: number; reason?: "not-a-number" | "negative" | "over-cap" } {
  const trimmed = raw.trim();
  if (trimmed === "") return { valid: false, value: 0, reason: "not-a-number" };

  const value = Number(trimmed);
  if (!Number.isFinite(value)) return { valid: false, value: 0, reason: "not-a-number" };
  if (value < 0) return { valid: false, value, reason: "negative" };
  if (value > maxApprovable(line)) return { valid: false, value, reason: "over-cap" };

  return { valid: true, value };
}

/**
 * The quantities to send for a given decision shape. `custom` falls back to the available
 * amount for any line the approver never touched, so an untouched line is treated as
 * "commit what you can" rather than silently dropped to zero.
 */
export function approvalQuantities(
  snapshot: KitchenAvailabilitySnapshot,
  mode: ApprovalMode,
  customByLineId: Record<string, string> = {},
): Record<string, number> {
  const quantities: Record<string, number> = {};

  for (const line of snapshot.lines) {
    if (mode === "full") {
      quantities[line.lineId] = line.requestedG;
      continue;
    }
    if (mode === "available") {
      quantities[line.lineId] = maxApprovable(line);
      continue;
    }

    const raw = customByLineId[line.lineId];
    if (raw === undefined) {
      quantities[line.lineId] = maxApprovable(line);
      continue;
    }

    const parsed = validateCustomQty(line, raw);
    quantities[line.lineId] = parsed.valid ? parsed.value : 0;
  }

  return quantities;
}

/** True when the decision would leave grams uncommitted — i.e. a part request will be opened. */
export function willCreatePartRequest(
  snapshot: KitchenAvailabilitySnapshot,
  quantities: Record<string, number>,
): boolean {
  return snapshot.lines.some((line) => (quantities[line.lineId] ?? 0) < line.requestedG);
}

export function partRequestGrams(
  snapshot: KitchenAvailabilitySnapshot,
  quantities: Record<string, number>,
): number {
  return snapshot.lines.reduce(
    (sum, line) => sum + Math.max(0, line.requestedG - (quantities[line.lineId] ?? 0)),
    0,
  );
}
