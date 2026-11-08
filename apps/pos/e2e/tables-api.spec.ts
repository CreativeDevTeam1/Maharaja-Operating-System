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
