import { ApiError } from "@maharaja/api/errors";
import { dayApi } from "./day-api";
import { paymentApi, type Receipt } from "./payment-api";

/**
 * POS-E8 (POS-E8-FE): tax e-receipts and the daily summary package.
 *
 * DRAFT CONTRACT. The E8 back end does not exist yet; these shapes and routes follow the other POS
 * endpoints (camelCase fields, `...Utc` times, money as numbers) and are to be confirmed with the
 * back end. The screens only talk to this file, so a change here is a change in one place.
 *
 * Sending to the tax authority is the server's job: it sends every receipt on its own and keeps
 * retrying. The screens only show where each receipt and each day's package is, and let a user with
 * the permission send a failed receipt again. No manager approval step.
 */

/* --------------------------------- types --------------------------------- */

/**
 * POS-8.1: where a receipt is with the tax authority. Proposed as one more field on the E6 receipt
 * (`Receipt.taxStatus`), so the receipts list needs no second call.
 */
export type TaxStatus = "Sent" | "Waiting" | "Failed";

/** Why the last automatic try failed. */
export type TaxFailReason = "NoResponse" | "Offline";

/** POS-8.2: a receipt the server gave up sending after its own retries. */
export type FailedReceipt = {
  receiptId: string;
  receiptNumber: string;
  orderNumber: string;
  channel: string;
  table: string | null;
  issuedAtUtc: string;
  totalPaid: number;
  reason: TaxFailReason;
  lastTriedAtUtc: string;
};

/** POS-8.3: Waiting until the day closes, Built when it closes, Sent once the tax authority has it. */
export type PackageStatus = "Waiting" | "Built" | "Sent";

/** POS-8.3: one business day's summary package for the tax authority. */
export type DailyPackage = {
  businessDate: string;
  status: PackageStatus;
  builtAtUtc: string | null;
  sentAtUtc: string | null;
};

/* -------------------------------- mock data ------------------------------- */
/*
 * MOCK DATA until the E8 endpoints exist, the same as the E8 design: the E6 sample receipts, two of
 * them failed, the two newest still waiting, the rest sent. Kept in memory (a page reload starts
 * over). When the back end lands, each body becomes the real call written beside it, e.g.
 * `listFailed: () => real.get<FailedReceipt[]>("/pos/tax/receipts/failed")`, and this block goes.
 */

const wait = () => new Promise((r) => setTimeout(r, 300));
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const dateOf = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000).toLocaleDateString("en-CA");
/** A day's package reaches the tax authority this long after the day closes. */
const SEND_MS = 3_000;
/** A receipt paid in this session is sent this long after it is issued. */
const RECEIPT_SEND_MS = 10_000;

const mock = {
  failed: new Map<string, { reason: TaxFailReason; lastTriedAtUtc: string }>([
    ["sample-453", { reason: "NoResponse", lastTriedAtUtc: minutesAgo(20) }],
    ["sample-454", { reason: "Offline", lastTriedAtUtc: minutesAgo(15) }],
  ]),
  waiting: new Set(["sample-456", "sample-457"]),
  /** Demo: this receipt fails once more on the first retry, so the screen can show that message too. */
  failsOnceMore: new Set(["sample-454"]),
  past: [
    { daysAgo: 1, sentAt: "23:48" },
    { daysAgo: 2, sentAt: "23:41" },
    { daysAgo: 3, sentAt: "23:55" },
    { daysAgo: 4, sentAt: "23:37" },
    { daysAgo: 5, sentAt: "23:50" },
    { daysAgo: 6, sentAt: "23:44" },
  ],
};

/** The mock's answer for `Receipt.taxStatus`, read by the payment mock until the field comes from the server. */
export function mockTaxStatus(receipt: Pick<Receipt, "id" | "issuedAtUtc">): TaxStatus {
  if (mock.failed.has(receipt.id)) return "Failed";
  if (mock.waiting.has(receipt.id)) return "Waiting";
  if (receipt.id.startsWith("sample-")) return "Sent";
  return Date.now() - Date.parse(receipt.issuedAtUtc) < RECEIPT_SEND_MS ? "Waiting" : "Sent";
}

async function todayPackage(): Promise<DailyPackage> {
  const day = await dayApi.getDayClose();
  if (!day.closed) return { businessDate: day.businessDate, status: "Waiting", builtAtUtc: null, sentAtUtc: null };
  const closedAt = Date.parse(day.closed.closedAtUtc);
  const sent = Date.now() - closedAt >= SEND_MS;
  return { businessDate: day.businessDate, status: sent ? "Sent" : "Built", builtAtUtc: day.closed.closedAtUtc, sentAtUtc: sent ? new Date(closedAt + SEND_MS).toISOString() : null };
}

export const taxApi = {
  /** POS-8.2: newest first. Real: GET /pos/tax/receipts/failed */
  listFailed: async (): Promise<FailedReceipt[]> => {
    await wait();
    const rows = await Promise.all(
      [...mock.failed].map(async ([id, f]) => {
        const r = await paymentApi.getReceipt(id);
        return { receiptId: r.id, receiptNumber: r.receiptNumber, orderNumber: r.orderNumber, channel: r.channel, table: r.table, issuedAtUtc: r.issuedAtUtc, totalPaid: r.totalPaid, ...f };
      }),
    );
    return rows.sort((a, b) => b.issuedAtUtc.localeCompare(a.issuedAtUtc));
  },
  /**
   * POS-8.2: sends a failed receipt again now. Resolves once the tax authority has it; when it fails
   * again it throws TAX_SEND_FAILED with the reason in `details.reason`.
   * Real: POST /pos/tax/receipts/{id}/retry
   */
  retry: async (receiptId: string): Promise<void> => {
    await new Promise((r) => setTimeout(r, 900));
    const failed = mock.failed.get(receiptId);
    if (!failed) return;
    if (mock.failsOnceMore.delete(receiptId)) {
      failed.lastTriedAtUtc = new Date().toISOString();
      throw new ApiError("The receipt still couldn't be sent.", 502, "TAX_SEND_FAILED", { reason: failed.reason });
    }
    mock.failed.delete(receiptId);
  },

  /** POS-8.3: today's package, shown on the day-close screen. Real: GET /pos/tax/packages/today */
  getTodayPackage: async (): Promise<DailyPackage> => {
    await wait();
    return todayPackage();
  },
  /** POS-8.3: each day's package, newest first. Real: GET /pos/tax/packages */
  listPackages: async (): Promise<DailyPackage[]> => {
    await wait();
    const today = await todayPackage();
    const past = mock.past.map(({ daysAgo, sentAt }): DailyPackage => {
      const at = `${dateOf(daysAgo)}T${sentAt}:00`;
      return { businessDate: dateOf(daysAgo), status: "Sent", builtAtUtc: new Date(Date.parse(at) - SEND_MS).toISOString(), sentAtUtc: new Date(at).toISOString() };
    });
    return [today, ...past];
  },
};

/**
 * Proposed permissions (back end `pos_*` code -> screen code in permissions.ts):
 * pos_tax.read -> tax.read (failed receipts and past packages)
 * pos_tax.retry -> tax.retry (the Retry button on a failed receipt)
 * The receipt icon and the package status follow the receipts list and the day-close screen's own permissions.
 */
