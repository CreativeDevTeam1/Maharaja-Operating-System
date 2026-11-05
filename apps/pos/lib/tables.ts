/* Demo table floor shared by the table list and the new-order screen. Demo data only. */

export type TableStatus = "Available" | "Occupied" | "Reserved";

export type TableInfo = {
  id: number;
  seats: number;
  status: TableStatus;
  total?: string;
  note?: string;
};

export const TABLES: TableInfo[] = [
  { id: 1, seats: 2, status: "Available" },
  { id: 2, seats: 4, status: "Available" },
  { id: 3, seats: 4, status: "Occupied", total: "180.00" },
  { id: 4, seats: 6, status: "Occupied", total: "571.20" },
  { id: 5, seats: 2, status: "Reserved", note: "7:30 PM" },
  { id: 6, seats: 4, status: "Available" },
  { id: 7, seats: 4, status: "Occupied", total: "95.00" },
  { id: 8, seats: 2, status: "Available" },
  { id: 9, seats: 6, status: "Available" },
  { id: 10, seats: 4, status: "Reserved", note: "8:00 PM" },
  { id: 11, seats: 2, status: "Available" },
  { id: 12, seats: 4, status: "Occupied", total: "340.00" },
];
