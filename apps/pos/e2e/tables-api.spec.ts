import { expect, request, test } from "@playwright/test";
import { PASSWORD } from "./helpers";

// MOS-50 T-E5-BE-01 on the real API and PostgreSQL. The SQLite integration tests share one
// connection, so only a real database proves the one-active-check-per-table index under a race.
const API = `${process.env.MAHARAJA_API_ORIGIN ?? "http://localhost:8080"}/api`;

async function signIn(username: string) {
  const ctx = await request.newContext();
  const response = await ctx.post(`${API}/identity/auth/login`, { data: { username, password: PASSWORD } });
  expect(response.ok()).toBeTruthy();
  const { token } = await response.json();
  const call = (method: "GET" | "POST" | "PUT", path: string, data?: unknown) =>
    ctx.fetch(`${API}${path}`, {
      method,
      data,
      headers: { authorization: `Bearer ${token}`, ...(method !== "GET" ? { "idempotency-key": crypto.randomUUID() } : {}) },
    });
  return call;
}

test("T-E5-BE-01: of 8 waiters opening one free table at once, exactly one succeeds", async () => {
  const admin = await signIn("pos.admin");
  const cashier = await signIn("pos.cashier");
  // one hidden test section, reused on every run so the real floor map stays clean
  const QA = { nameEn: "QA race", nameAr: "اختبار التزامن", sortOrder: 999, isActive: false };
  const sections = (await (await admin("GET", "/pos/tables")).json()).sections as { id: string; nameEn: string }[];
  const section = sections.find((s) => s.nameEn === QA.nameEn) ?? (await (await admin("POST", "/pos/table-sections", QA)).json());
  await admin("PUT", `/pos/table-sections/${section.id}`, QA);
  const place = { sectionId: section.id, number: `R${Date.now().toString(36)}`, seats: 2, positionX: 0, positionY: 0 };
  const table = await (await admin("POST", "/pos/tables", place)).json();

  const results = await Promise.all(Array.from({ length: 8 }, (_, i) => (i % 2 ? cashier : admin)("POST", `/pos/tables/${table.id}/open`, {})));
  const statuses = results.map((r) => r.status()).sort();

  expect(statuses.filter((s) => s === 200)).toHaveLength(1);
  expect(statuses.filter((s) => s === 409)).toHaveLength(7);

  const map = await (await admin("GET", "/pos/tables")).json();
  const row = map.tables.find((t: { id: string }) => t.id === table.id);
  expect(row.status).toBe("Open");
  expect(row.checks).toHaveLength(1);

  // free the table and retire it
  expect((await admin("POST", `/pos/orders/${row.checks[0].orderId}/cancel-empty`, {})).ok()).toBeTruthy();
  expect((await admin("PUT", `/pos/tables/${table.id}`, { ...place, isActive: false })).ok()).toBeTruthy();
});

type Call = Awaited<ReturnType<typeof signIn>>;

/** A table in the hidden QA section with an open check holding one dine-in priced item. */
async function checkWithOneItem(admin: Call) {
  const sections = (await (await admin("GET", "/pos/tables")).json()).sections as { id: string; nameEn: string }[];
  const section = sections.find((s) => s.nameEn === "QA race")!;
  const table = await (await admin("POST", "/pos/tables", { sectionId: section.id, number: `C${Date.now().toString(36)}`, seats: 2, positionX: 0, positionY: 0 })).json();
  const check = await (await admin("POST", `/pos/tables/${table.id}/open`, {})).json();
  const items = (await (await admin("GET", "/pos/menu/items")).json()) as { id: string; isActive: boolean; sizes: { id: string; isActive: boolean }[] }[];
  for (const item of items.filter((i) => i.isActive)) {
    for (const size of item.sizes.filter((s) => s.isActive)) {
      const added = await admin("POST", `/pos/orders/${check.id}/lines`, { lines: [{ itemId: item.id, sizeId: size.id, quantity: 1 }] });
      if (added.ok()) return { check, line: { itemId: item.id, sizeId: size.id } };
    }
  }
  throw new Error("no dine-in priced item on the menu");
}

test("concurrent changes to one check never lose items from its totals", async () => {
  const admin = await signIn("pos.admin");
  const cashier = await signIn("pos.cashier");
  const { check, line } = await checkWithOneItem(admin);

  const results = await Promise.all(Array.from({ length: 8 }, (_, i) =>
    (i % 2 ? cashier : admin)("POST", `/pos/orders/${check.id}/lines`, { lines: [{ ...line, quantity: 1 }] })));
  const statuses = results.map((r) => r.status());
  // every request either landed or was refused as a clash; none was silently overwritten
  expect(statuses.every((s) => s === 200 || s === 409)).toBeTruthy();

  const after = await (await admin("GET", `/pos/orders/${check.id}`)).json();
  const quantity = after.lines.reduce((s: number, l: { quantity: number }) => s + l.quantity, 0);
  const fromLines = after.lines.reduce((s: number, l: { quantity: number; unitPrice: number }) => s + l.quantity * l.unitPrice, 0);
  expect(quantity).toBe(1 + statuses.filter((s) => s === 200).length);
  expect(Math.round(after.subtotal * 100)).toBe(Math.round(fromLines * 100));
});

test("a sent takeaway order takes no more items through the dine-in endpoint", async () => {
  const cashier = await signIn("pos.cashier");
  const items = (await (await cashier("GET", "/pos/menu/items")).json()) as { id: string; isActive: boolean; sizes: { id: string; isActive: boolean }[] }[];
  for (const item of items.filter((i) => i.isActive)) {
    for (const size of item.sizes.filter((s) => s.isActive)) {
      const order = await cashier("POST", "/pos/orders", { channel: "Takeaway", extraDeliveryFee: 0, lines: [{ itemId: item.id, sizeId: size.id, quantity: 1 }] });
      if (!order.ok()) continue;
      const added = await cashier("POST", `/pos/orders/${(await order.json()).id}/lines`, { lines: [{ itemId: item.id, sizeId: size.id, quantity: 4 }] });
      expect(added.status()).toBe(409);
      return;
    }
  }
  throw new Error("no takeaway priced item on the menu");
});
