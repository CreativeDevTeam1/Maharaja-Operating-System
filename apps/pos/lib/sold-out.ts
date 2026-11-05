/**
 * Items the kitchen or bar has marked sold out. The branch API has no sold-out list yet, so this demo reads
 * item ids from the browser; the order screen only needs "is this item sold out", whatever the source.
 */
const KEY = "maharaja_pos_sold_out";

export function readSoldOut(): Set<string> {
  try {
    return new Set(JSON.parse(window.localStorage.getItem(KEY) ?? "[]") as string[]);
  } catch {
    return new Set();
  }
}
