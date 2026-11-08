import { real } from "./branch-api";
import type { Station } from "./menu-api";

/**
 * POS-E5 dine-in (MOS-49 API): the floor map, checks on tables, transfer, handover, split, merge
 * and the guest check. Every rule is enforced by the server; the screens only reflect it.
 */

export type TableStatus = "Free" | "Open" | "Printed";
export type DiningSection = { id: string; nameEn: string; nameAr: string; sortOrder: number; isActive: boolean };
export type TableCheck = { orderId: string; number: string; status: string; total: number; waiterUserId: string; waiterName: string };
/** positionX / positionY are stored by the API; the screens list tables by number instead. */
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
  createdAtUtc: string;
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
  /** Every move of the split and merge screen in one transaction: all of it is saved, or none. */
  rearrange: (moves: CheckMove[]) => real.post<Check[]>("/pos/orders/rearrange", { moves }),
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

/** Where one unit of a line ended up in the split screen. `to` is a check id, or a new-check id ("new:…"). */
export type Placement = { orderId: string; lineId: string; to: string };
export type CheckMove = { fromOrderId: string; lineId: string; quantity: number; toOrderId?: string; toNew?: number };

/**
 * The split screen's result as the server's moves: one per line and destination, with new checks
 * numbered 1, 2, ... Units that stayed on their own check are not moves.
 */
export function movesOf(placements: Placement[]): CheckMove[] {
  const newChecks = [...new Set(placements.map((p) => p.to).filter((to) => to.startsWith("new:")))];
  const moves = new Map<string, CheckMove>();
  for (const p of placements.filter((x) => x.to !== x.orderId)) {
    const key = `${p.orderId}|${p.lineId}|${p.to}`;
    const move = moves.get(key) ?? {
      fromOrderId: p.orderId, lineId: p.lineId, quantity: 0,
      ...(p.to.startsWith("new:") ? { toNew: newChecks.indexOf(p.to) + 1 } : { toOrderId: p.to }),
    };
    move.quantity += 1;
    moves.set(key, move);
  }
  return [...moves.values()];
}
