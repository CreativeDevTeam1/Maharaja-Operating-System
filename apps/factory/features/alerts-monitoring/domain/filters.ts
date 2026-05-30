import type { AlertRow, AlertsQueueFilters, AlertsSummary } from "./types";

export function filterAlerts(rows: AlertRow[], filters: AlertsQueueFilters): AlertRow[] {
  return rows.filter((row) => {
    if (filters.priority !== "all" && row.priority !== filters.priority) return false;
    if (filters.status !== "all" && row.status !== filters.status) return false;
    if (filters.location !== "all" && row.location !== filters.location) return false;
    if (filters.unreadOnly && row.status !== "unread") return false;
    return true;
  });
}

export function summarizeAlerts(rows: AlertRow[]): AlertsSummary {
  let unread = 0;
  let critical = 0;
  let active = 0;
  let resolved = 0;
  for (const row of rows) {
    if (row.status === "unread") unread += 1;
    if (row.priority === "Critical" && row.status !== "resolved") critical += 1;
    if (row.status === "active" || row.status === "unread") active += 1;
    if (row.status === "resolved") resolved += 1;
  }
  return { unread, critical, active, resolved };
}

export function uniqueLocations(rows: AlertRow[]): string[] {
  const set = new Set<string>();
  for (const row of rows) set.add(row.location);
  return Array.from(set);
}
