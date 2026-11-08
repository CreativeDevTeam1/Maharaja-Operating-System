"use client";

import type { DiningTable, TableMap, TableStatus } from "@/lib/dining-api";

/** Badge colour and label per table status (the server derives the status from the checks). */
export const STATUS_BADGE: Record<TableStatus, "success" | "warning" | "info"> = { Free: "success", Open: "warning", Printed: "info" };

/**
 * The branch has one dine-in floor. The API still files tables under a section, so the screens use
 * every active table of every active section as one list, sorted by table number.
 */
export const floorTables = (map: TableMap): DiningTable[] =>
  map.tables
    .filter((x) => x.isActive && map.sections.some((s) => s.id === x.sectionId && s.isActive))
    .sort((a, b) => a.number.localeCompare(b.number, undefined, { numeric: true }));

export const tableTotal = (t: DiningTable) => t.checks.reduce((sum, c) => sum + c.total, 0);

export function useMoney(language: string) {
  const f = new Intl.NumberFormat(language === "ar" ? "ar-EG-u-nu-latn" : "en-EG", { style: "currency", currency: "EGP" });
  return (n: number) => f.format(n);
}
