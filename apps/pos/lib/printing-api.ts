import type { Channel, Station } from "./menu-api";
import { real } from "./branch-api";

export type PosPrinter = { id: string; name: string; address: string; isOnline: boolean; isActive: boolean; updatedAtUtc: string };
export type StationAssignment = { id: string; station: Station; printerId: string; updatedAtUtc: string };
export type PrintJob = {
  id: string;
  orderId: string | null;
  station: Station;
  printerId: string | null;
  status: "Waiting" | "Printed";
  attempts: number;
  isCopy: boolean;
  copyNumber: number;
  originalJobId: string | null;
  createdAtUtc: string;
  printedAtUtc: string | null;
  lastError: string | null;
};
export type PrintedOrderLine = {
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
};
export type PrintedOrder = {
  id: string;
  number: string;
  channel: Channel;
  appCode: string | null;
  table: string | null;
  customer: { name: string } | null;
  createdAtUtc: string;
  lines: PrintedOrderLine[];
};

export const printingApi = {
  listPrinters: () => real.get<PosPrinter[]>("/pos/printers"),
  createPrinter: (input: { name: string; address: string; isOnline: boolean; isActive: boolean }) => real.post<PosPrinter>("/pos/printers", input),
  savePrinter: (printer: PosPrinter) => real.put<PosPrinter>(`/pos/printers/${printer.id}`, printer),
  listAssignments: () => real.get<StationAssignment[]>("/pos/printer-stations"),
  assign: (station: Station, printerId: string) => real.put<StationAssignment>("/pos/printer-stations", { station, printerId }),
  test: (printerId: string) => real.post<PrintJob>(`/pos/printers/${printerId}/test`, {}),
  listJobs: () => real.get<PrintJob[]>("/pos/print-jobs"),
  retry: (id: string) => real.post<PrintJob>(`/pos/print-jobs/${id}/retry`, {}),
  reprint: (id: string) => real.post<PrintJob>(`/pos/print-jobs/${id}/reprint`, {}),
  getOrder: (id: string) => real.get<PrintedOrder>(`/pos/orders/${id}`),
  requestSubstitutionApproval: (lineId: string, approverUsername: string, pin: string) =>
    real.post<{ approvalId: string; approvedByName: string }>("/pos/approvals", {
      action: "substitute_order_line",
      reason: "Kitchen item substitution",
      approverUsername,
      pin,
      targetEntityType: "OrderLine",
      targetEntityId: lineId,
    }),
  substitute: (orderId: string, lineId: string, itemId: string, sizeId: string, approvalId: string) =>
    real.put<PrintedOrder>(`/pos/orders/${orderId}/lines/${lineId}/substitute`, { itemId, sizeId, approvalId }),
  /** Cancels part of a line: `quantity` is how many stay on it. */
  reduceLine: (orderId: string, lineId: string, quantity: number) =>
    real.put<PrintedOrder>(`/pos/orders/${orderId}/lines/${lineId}`, { quantity }),
  cancelLine: (orderId: string, lineId: string) => real.delete<PrintedOrder>(`/pos/orders/${orderId}/lines/${lineId}`),
};
