import { ApiError } from "@maharaja/api/errors";
import { BrowserSessionStorage } from "@maharaja/auth";
import { diningApi } from "./dining-api";
import { paymentApi } from "./payment-api";
import type { PrintJob } from "./printing-api";

/**
 * POS-E7 (POS-E7-FE): the cash safe, expenses, the day close and the day's report.
 *
 * DRAFT CONTRACT. The E7 back end does not exist yet; these shapes and routes follow the other POS
 * endpoints (camelCase fields, `...Utc` times, money as numbers, server-calculated totals) and are to
 * be confirmed with the back end. The screens only talk to this file, so a change here is a change in
 * one place.
 *
 * No manager approval step (no PIN, no approver): a user who holds the permission does the action and
 * the server checks that permission. Users without it don't see the button.
 */

/* --------------------------------- types --------------------------------- */

/** Float: starting cash out to a till. Drop: a closed shift's cash in. Expense, BankDeposit: out. ChangeIn: in. */
export type SafeMoveKind = "Float" | "Drop" | "Expense" | "BankDeposit" | "ChangeIn";

/** One movement of the day; `amount` is positive into the safe, negative out of it. */
export type SafeMove = {
  id: string;
  kind: SafeMoveKind;
  amount: number;
  /** The safe's balance right after this movement. */
  balanceAfter: number;
  note: string | null;
  /** The bank's deposit slip number, for a bank deposit. */
  reference: string | null;
  byName: string;
  atUtc: string;
};

/** POS-7.1: the safe today, newest movement first. */
export type Safe = {
  /** Carried from the last day close. */
  openingBalance: number;
  balance: number;
  totalIn: number;
  totalOut: number;
  movements: SafeMove[];
};

/** What a user records by hand; floats, drops and expenses come from their own screens. */
export type SafeMoveInput = { kind: "BankDeposit" | "ChangeIn"; amount: number; reference?: string; note?: string };

export type ExpenseCategory = "Supplies" | "Maintenance" | "Utilities" | "Transport" | "Other";

/** POS-7.2: an expense paid from the safe, always with its invoice or receipt. */
export type Expense = { id: string; category: ExpenseCategory; amount: number; note: string | null; fileName: string; byName: string; atUtc: string };

export type ExpenseInput = { category: ExpenseCategory; amount: number; note?: string };

/** JPEG, PNG or PDF, at most this size. */
export const EXPENSE_FILE_TYPES = ["image/jpeg", "image/png", "application/pdf"];
export const MAX_EXPENSE_FILE_BYTES = 5 * 1024 * 1024;

export type OpenCheck = { orderId: string; number: string; table: string | null; total: number };
export type ShiftLine = { id: string; drawerName: string; cashierName: string; closedAtUtc: string | null; difference: number | null };

/** POS-7.3: what the day close waits for. */
export type DayCloseStatus = {
  businessDate: string;
  openChecks: OpenCheck[];
  shifts: ShiftLine[];
  /** The cash that should be in the safe now. */
  expectedSafe: number;
  /** Set once the day is closed. */
  closed: DayClose | null;
};

export type DayCloseInput = { safeCounted: number; reason?: string; note?: string };

export type DayClose = {
  closedAtUtc: string;
  closedByName: string;
  safeExpected: number;
  safeCounted: number;
  /** safeCounted - safeExpected. */
  difference: number;
  reason: string | null;
  note: string | null;
};

/** POS-7.4: the day's totals, for the summary cards and the 80 mm slip. */
export type DayReport = {
  businessDate: string;
  sales: number;
  receipts: number;
  cancelledReceipts: number;
  cancelledAmount: number;
  discounts: number;
  tips: number;
  cash: number;
  card: number;
  wallet: number;
  expenses: { category: ExpenseCategory; amount: number }[];
  expensesTotal: number;
  shifts: { drawerName: string; cashierName: string; difference: number }[];
  safe: { opening: number; totalIn: number; totalOut: number; countDifference: number | null; closing: number };
  /** Every cash difference of the day: the shifts' drawers and the safe count. */
  cashDifference: number;
  closed: { closedAtUtc: string; closedByName: string } | null;
};

/* -------------------------------- mock data ------------------------------- */
/*
 * MOCK DATA until the E7 endpoints exist, the same numbers as the E7 design. Each call below answers
 * with made-up data in the shapes above, kept in memory (a page reload starts over). When the back
 * end lands, each body becomes the real call written beside it, e.g.
 * `getSafe: () => real.get<Safe>("/pos/safe/today")`, and this block goes.
 */

const wait = () => new Promise((r) => setTimeout(r, 300));
const cents = (n: number) => Math.round(n * 100) / 100;
/** Today's business date on the branch's clock, "2026-11-19". */
const today = () => new Date().toLocaleDateString("en-CA");
const minutesAgo = (m: number) => new Date(Date.now() - m * 60_000).toISOString();
const me = () => new BrowserSessionStorage().read()?.user?.name ?? "";
const MANAGER = "Mona Kamal";
const CASHIER = "Ahmed Samir";
const OPENING = 5000;
const SHIFT_CASH = 2904;

const mock = {
  moves: [
    { id: "m1", kind: "Float", amount: -500, note: "Till 1 · Ahmed Samir", reference: null, byName: MANAGER, atUtc: minutesAgo(425) },
    { id: "m2", kind: "Expense", amount: -350, note: "Two gas cylinders for the kitchen", reference: null, byName: MANAGER, atUtc: minutesAgo(300) },
    { id: "m3", kind: "Expense", amount: -120, note: "Cleaning supplies", reference: null, byName: MANAGER, atUtc: minutesAgo(210) },
    { id: "m4", kind: "Drop", amount: SHIFT_CASH, note: "Till 1 closed", reference: null, byName: CASHIER, atUtc: minutesAgo(60) },
    { id: "m5", kind: "BankDeposit", amount: -3000, note: null, reference: "DEP-20114", byName: MANAGER, atUtc: minutesAgo(20) },
  ] as Omit<SafeMove, "balanceAfter">[],
  expenses: [
    { id: "e1", category: "Utilities", amount: 350, note: "Two gas cylinders for the kitchen", fileName: "gas-invoice.jpg", byName: MANAGER, atUtc: minutesAgo(300) },
    { id: "e2", category: "Supplies", amount: 120, note: "Cleaning supplies", fileName: "cleaning-receipt.jpg", byName: MANAGER, atUtc: minutesAgo(210) },
  ] as Expense[],
  shifts: [{ id: "s1", drawerName: "Till 1", cashierName: CASHIER, closedAtUtc: minutesAgo(60), difference: 0 }] as ShiftLine[],
  closed: null as DayClose | null,
};

function balance() {
  return cents(OPENING + mock.moves.reduce((s, m) => s + m.amount, 0));
}

function safeNow(): Safe {
  let running = OPENING;
  const movements = mock.moves.map((m) => ({ ...m, balanceAfter: (running = cents(running + m.amount)) })).reverse();
  return {
    openingBalance: OPENING,
    balance: balance(),
    totalIn: cents(mock.moves.filter((m) => m.amount > 0).reduce((s, m) => s + m.amount, 0)),
    totalOut: cents(mock.moves.filter((m) => m.amount < 0).reduce((s, m) => s - m.amount, 0)),
    movements,
  };
}

/**
 * Checks still open on the tables, read from the real floor map (diningApi.map). The mock also leaves
 * out the checks the E6 mock has paid, since the real ones stay Printed until E6 lands.
 */
async function openChecks(): Promise<OpenCheck[]> {
  const map = await diningApi.map();
  return map.tables.flatMap((table) =>
    table.checks
      .filter((c) => c.status !== "Paid" && c.status !== "Voided" && !paymentApi.isPaid(c.orderId))
      .map((c) => ({ orderId: c.orderId, number: c.number, table: table.number, total: c.total })),
  );
}

function ensureOpen() {
  if (mock.closed) throw new ApiError("The day is already closed.", 409, "DAY_ALREADY_CLOSED");
}

export const dayApi = {
  /** Real: GET /pos/safe/today */
  getSafe: async (): Promise<Safe> => {
    await wait();
    return safeNow();
  },
  /** Real: POST /pos/safe/movements */
  addSafeMove: async (input: SafeMoveInput): Promise<Safe> => {
    await wait();
    ensureOpen();
    if (input.kind === "BankDeposit" && input.amount > balance()) throw new ApiError("That's more than the safe holds.", 409, "MORE_THAN_THE_SAFE_HOLDS");
    mock.moves.push({
      id: crypto.randomUUID(), kind: input.kind, amount: input.kind === "BankDeposit" ? -input.amount : input.amount,
      note: input.note?.trim() || null, reference: input.reference?.trim().toUpperCase() || null, byName: me(), atUtc: new Date().toISOString(),
    });
    return safeNow();
  },

  /** Today's expenses, newest first. Real: GET /pos/expenses/today */
  listExpenses: async (): Promise<Expense[]> => {
    await wait();
    return [...mock.expenses].reverse();
  },
  /** The fields and the file go as one form, like the menu picture. Real: POST /pos/expenses (multipart: category, amount, note, file) */
  addExpense: async (input: ExpenseInput, file: File): Promise<Expense> => {
    await wait();
    ensureOpen();
    if (input.amount > balance()) throw new ApiError("That's more than the safe holds.", 409, "MORE_THAN_THE_SAFE_HOLDS");
    const expense: Expense = { id: crypto.randomUUID(), ...input, note: input.note?.trim() || null, fileName: file.name, byName: me(), atUtc: new Date().toISOString() };
    mock.expenses.push(expense);
    mock.moves.push({ id: `m-${expense.id}`, kind: "Expense", amount: -input.amount, note: expense.note, reference: null, byName: expense.byName, atUtc: expense.atUtc });
    return expense;
  },

  /** Real: GET /pos/day-close/today */
  getDayClose: async (): Promise<DayCloseStatus> => {
    const checks = await openChecks();
    return { businessDate: today(), openChecks: checks, shifts: [...mock.shifts], expectedSafe: balance(), closed: mock.closed };
  },
  /** Real: POST /pos/day-close */
  closeDay: async (input: DayCloseInput): Promise<DayClose> => {
    const checks = await openChecks();
    ensureOpen();
    if (checks.length || mock.shifts.some((s) => !s.closedAtUtc)) throw new ApiError("Close the open checks and shifts first.", 409, "DAY_HAS_OPEN_CHECKS_OR_SHIFTS");
    const expected = balance();
    mock.closed = {
      closedAtUtc: new Date().toISOString(), closedByName: me(), safeExpected: expected, safeCounted: input.safeCounted,
      difference: cents(input.safeCounted - expected), reason: input.reason ?? null, note: input.note?.trim() || null,
    };
    return mock.closed;
  },

  /** 404 NO_BUSINESS_DAY when the branch has never opened a business day. Real: GET /pos/day-close/today/report */
  getReport: async (): Promise<DayReport> => {
    await wait();
    const safe = safeNow();
    const countDifference = mock.closed ? mock.closed.difference : null;
    const expenses = mock.expenses.map((e) => ({ category: e.category, amount: e.amount }));
    const shiftDifference = cents(mock.shifts.reduce((s, x) => s + (x.difference ?? 0), 0));
    return {
      businessDate: today(),
      sales: 3398.5, receipts: 5, cancelledReceipts: 1, cancelledAmount: 593.5, discounts: 77.5, tips: 20, cash: 2404, card: 592.5, wallet: 422,
      expenses, expensesTotal: cents(expenses.reduce((s, e) => s + e.amount, 0)),
      shifts: mock.shifts.map((x) => ({ drawerName: x.drawerName, cashierName: x.cashierName, difference: x.difference ?? 0 })),
      safe: { opening: OPENING, totalIn: safe.totalIn, totalOut: safe.totalOut, countDifference, closing: mock.closed ? mock.closed.safeCounted : safe.balance },
      cashDifference: cents(shiftDifference + (countDifference ?? 0)),
      closed: mock.closed ? { closedAtUtc: mock.closed.closedAtUtc, closedByName: mock.closed.closedByName } : null,
    };
  },
  /** Prints the day-close slip on the Cashier printer. Real: POST /pos/day-close/today/print */
  printSlip: async (): Promise<PrintJob> => {
    await wait();
    const at = new Date().toISOString();
    return { id: crypto.randomUUID(), orderId: null, station: "Cashier", printerId: null, status: "Printed", attempts: 1, isCopy: false, copyNumber: 0, originalJobId: null, createdAtUtc: at, printedAtUtc: at, lastError: null };
  },
};

/**
 * Proposed permissions (back end `pos_*` code -> screen code in permissions.ts):
 * pos_safe.read -> day.safe (see the safe)
 * pos_safe.manage -> day.safeManage (record a bank deposit or change)
 * pos_expenses.manage -> day.expenses (see and add expenses)
 * pos_day.close -> day.close (close the day)
 * pos_reports.read -> day.report (the day's totals and slip)
 */
