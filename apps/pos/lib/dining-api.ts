import { real } from "./branch-api";
import type { Station } from "./menu-api";

/**
 * POS-E5 dine-in (MOS-49 API): the floor map, checks on tables, transfer, handover, split, merge
 * and the guest check. Every rule is enforced by the server; the screens only reflect it.
 */

export type TableStatus = "Free" | "Open" | "Printed";
export type DiningSection = { id: string; nameEn: string; nameAr: string; sortOrder: number; isActive: boolean };
export type TableCheck = { orderId: string; number: string; status: string; total: number; waiterUserId: string; waiterName: string };
/** positionX / positionY are cells on the 12 × 8 floor grid (see FLOOR). */
export type DiningTable = {
  id: string;
  sectionId: string;
  number: string;
  seats: number;
  positionX: number;
  positionY: number;
  isActive: boolean;
  status: TableStatus;
  checks: TableCheck[];
};
export type TableMap = { sections: DiningSection[]; tables: DiningTable[] };

export type CheckLine = {
  id: string;
  itemId: string;
  sizeId: string;
  itemNameEn: string;
  itemNameAr: string;
  sizeNameEn: string;
  sizeNameAr: string;
  station: Station;
  quantity: number;
  unitPrice: number;
  taxRatePercent: number;
};
export type Check = {
  id: string;
  number: string;
  channel: string;
  table: string | null;
  status: "Open" | "Sent" | "Printed" | "Paid" | "Voided";
  subtotal: number;
  service: number;
  tax: number;
  rounding: number;
  total: number;
  lines: CheckLine[];
  diningTableId: string | null;
  waiterUserId: string;
  waiterName: string;
  isLocked: boolean;
  splitFromOrderId: string | null;
  guestCheckJobId: string | null;
  checkParts: { id: string; number: number; amount: number }[];
};
export type Waiter = { userId: string; fullName: string };
export type TableInput = { sectionId: string; number: string; seats: number; positionX: number; positionY: number; isActive: boolean };
export type SectionInput = { nameEn: string; nameAr: string; sortOrder: number; isActive: boolean };

/** The floor grid every table is placed on, and the cells a table takes by its seats. */
export const FLOOR = { cols: 12, rows: 8 } as const;
export const footprint = (seats: number) => ({ w: seats <= 4 ? 2 : seats <= 6 ? 3 : 4, h: 2 });

export const diningApi = {
  map: () => real.get<TableMap>("/pos/tables"),
  open: (tableId: string) => real.post<Check>(`/pos/tables/${tableId}/open`, {}),
  get: (orderId: string) => real.get<Check>(`/pos/orders/${orderId}`),
  addLines: (orderId: string, lines: { itemId: string; sizeId: string; quantity: number; note?: string }[]) =>
    real.post<Check>(`/pos/orders/${orderId}/lines`, { lines }),
  transfer: (orderId: string, tableId: string) => real.post<Check>(`/pos/orders/${orderId}/transfer`, { tableId }),
  waiters: () => real.get<Waiter[]>("/pos/waiters"),
  handOver: (orderId: string, waiterUserId: string) => real.post<Check>(`/pos/orders/${orderId}/handover`, { waiterUserId }),
  split: (orderId: string, lines: { lineId: string; quantity: number }[]) => real.post<Check>(`/pos/orders/${orderId}/split`, { lines }),
  splitByAmount: (orderId: string, amounts: number[]) => real.post<Check>(`/pos/orders/${orderId}/split-amount`, { amounts }),
  merge: (targetId: string, sourceId: string) => real.post<Check>(`/pos/orders/${targetId}/merge`, { sourceOrderId: sourceId }),
  printCheck: (orderId: string) => real.post<Check>(`/pos/orders/${orderId}/print-check`, {}),
  cancelEmpty: (orderId: string) => real.post<Check>(`/pos/orders/${orderId}/cancel-empty`, {}),
  saveSection: (input: SectionInput, id?: string) =>
    id ? real.put<DiningSection>(`/pos/table-sections/${id}`, input) : real.post<DiningSection>("/pos/table-sections", input),
  saveTable: (input: TableInput, id?: string) =>
    id ? real.put<DiningTable>(`/pos/tables/${id}`, input) : real.post<DiningTable>("/pos/tables", input),
};

/** Cents, so amounts add up exactly. */
const cents = (n: number) => Math.round(n * 100);

/** N parts that add up exactly to `total`: equal shares, the leftover cents on the last part. */
export function evenParts(total: number, n: number): number[] {
  const share = Math.floor(cents(total) / n);
  return Array.from({ length: n }, (_, i) => (i < n - 1 ? share : cents(total) - share * (n - 1)) / 100);
}

/** Where one unit of a line ended up in the split screen. `to` is a check id, or a new-check id. */
export type Placement = { orderId: string; lineId: string; to: string };
/** `split`: move these lines off `from` into a new check that becomes `to`. `join`: all of `from` becomes `to`. */
export type SplitStep =
  | { kind: "split"; from: string; lines: { lineId: string; quantity: number }[]; to: string }
  | { kind: "join"; from: string; to: string };

/**
 * Turns the split screen's result into server calls. The server can split items off to a NEW
 * check (at least one item must stay behind) and merge a whole check into another, so moving items
 * from A to B is a split off A, then a merge of that new check into B. When every item leaves A,
 * its last group is not split off: A itself joins that destination.
 */
export function planSplit(placements: Placement[]): SplitStep[] {
  const steps: SplitStep[] = [];
  for (const from of [...new Set(placements.map((p) => p.orderId))]) {
    const groups = new Map<string, Map<string, number>>();
    for (const p of placements.filter((x) => x.orderId === from && x.to !== from)) {
      const lines = groups.get(p.to) ?? new Map<string, number>();
      lines.set(p.lineId, (lines.get(p.lineId) ?? 0) + 1);
      groups.set(p.to, lines);
    }
    const emptied = !placements.some((p) => p.orderId === from && p.to === from);
    const destinations = [...groups.keys()];
    const last = emptied ? destinations.at(-1) : undefined;
    for (const to of destinations) {
      if (to === last) continue;
      steps.push({ kind: "split", from, to, lines: [...groups.get(to)!].map(([lineId, quantity]) => ({ lineId, quantity })) });
    }
    if (last) steps.push({ kind: "join", from, to: last });
  }
  // every split before any join: a join voids its source, which later splits might still need
  return [...steps.filter((s) => s.kind === "split"), ...steps.filter((s) => s.kind === "join")];
}

/** Runs the plan. A new-check id becomes the first real check that lands in it; later ones merge in. */
export async function applySplit(steps: SplitStep[], api: Pick<typeof diningApi, "split" | "merge"> = diningApi) {
  const real = new Map<string, string>();
  const isNew = (to: string) => to.startsWith("new:");
  const land = async (to: string, checkId: string) => {
    const target = isNew(to) ? real.get(to) : to;
    if (target) await api.merge(target, checkId);
    else real.set(to, checkId);
  };
  for (const step of steps) {
    if (step.kind === "split") await land(step.to, (await api.split(step.from, step.lines)).id);
    else await land(step.to, step.from);
  }
}
