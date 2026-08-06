// Three Kitchen Manager accounts for manual QA of the Kitchen module:
// KITCHEN-MAIN, KITCHEN-SPICES, and one deliberately unassigned (null kitchen).
//
//   node apps/factory/scripts/kitchen-qa-accounts.mjs           create/repair + verify
//   node apps/factory/scripts/kitchen-qa-accounts.mjs --verify   report only, no writes
//   node apps/factory/scripts/kitchen-qa-accounts.mjs --teardown deactivate the created account
//
// Idempotent: re-running reports "already correct" and writes nothing.
//
// Everything here goes through the real API except one thing the API cannot do:
// User.AssignedLocationId has no endpoint (CreateUserRequest has no location field and
// there is no assign-kitchen route), so scoping a manager to a kitchen is a direct DB
// UPDATE. That write is announced when it happens. It is only needed if an account's
// kitchen has drifted; normally this script performs zero DB writes.

import { execFileSync } from "node:child_process";

const API = process.env.FACTORY_API_URL ?? "http://localhost:5087";
const PASSWORD = process.env.FACTORY_UAT_PASSWORD ?? "P@ssw0rd!2026";
const ADMIN = process.env.FACTORY_QA_ADMIN ?? "hr-admin"; // a GeneralManager: has users.manage + roles.manage
const KITCHEN_MANAGER_ROLE_ID = "11111111-0000-0000-0000-000000000003";
const DB = ["exec", "maharaja-postgres-dev", "psql", "-U", "maharaja", "-d", "maharaja_dev", "-tAc"];

const mode = process.argv.includes("--teardown") ? "teardown"
  : process.argv.includes("--verify") ? "verify"
  : "apply";

// username -> the kitchen it must be scoped to (null = deliberately unassigned)
const WANTED = [
  { username: "kitchen", locationCode: "KITCHEN-MAIN", label: "Kitchen Manager — Main Kitchen" },
  { username: "kitchen-spices", locationCode: "KITCHEN-SPICES", label: "Kitchen Manager — Spices Kitchen" },
  { username: "kitchen-unassigned", locationCode: null, label: "Kitchen Manager — NO kitchen (edge case)" },
];
// Created by this script; the other two are seeder accounts we only repair, never delete.
const OWNED = "kitchen-unassigned";

const sql = (query) => execFileSync("docker", [...DB, query], { encoding: "utf8" }).trim();

async function api(path, { token, method = "GET", body, expected } = {}) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: {
      Accept: "application/json",
      ...(body ? { "Content-Type": "application/json" } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(method === "GET" ? {} : { "Idempotency-Key": crypto.randomUUID() }),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  const text = await response.text();
  const data = text ? JSON.parse(text) : null;
  if (expected !== undefined && response.status !== expected)
    throw new Error(`${method} ${path}: expected ${expected}, got ${response.status}\n${text}`);
  return { status: response.status, data };
}

const login = (username, password = PASSWORD) =>
  api("/api/factory/auth/login", { method: "POST", body: { username, password } });

console.log(`API ${API} · db maharaja_dev @ maharaja-postgres-dev:5433 · mode ${mode}\n`);

const admin = await login(ADMIN);
if (admin.status !== 200) throw new Error(`Cannot sign in as ${ADMIN} (${admin.status}). Is the seed password still ${PASSWORD}?`);
if (admin.data.role !== "GeneralManager") throw new Error(`${ADMIN} is ${admin.data.role}, not GeneralManager — it cannot manage users.`);
const token = admin.data.token;

const locations = Object.fromEntries(
  sql(`SELECT "Code" || '|' || "Id" FROM "Locations" WHERE "Type"='Kitchen'`)
    .split("\n").filter(Boolean).map((row) => row.split("|")),
);

async function findUser(username) {
  const { data } = await api("/api/factory/users", { token, expected: 200 });
  return data.find((user) => user.username.toLowerCase() === username.toLowerCase()) ?? null;
}

const assignedLocationOf = (username) =>
  sql(`SELECT COALESCE(l."Code",'') FROM "Users" u LEFT JOIN "Locations" l ON l."Id"=u."AssignedLocationId" WHERE u."Username"='${username}'`) || null;

if (mode === "teardown") {
  const user = await findUser(OWNED);
  if (!user) console.log(`- ${OWNED}: not present, nothing to remove`);
  else {
    // No delete endpoint exists, and deleting a user by hand would orphan any request
    // they raised. Deactivating is what the API supports and is enough to block login.
    await api(`/api/factory/users/${user.id}/status`, { token, method: "PUT", body: { isActive: false }, expected: 200 });
    console.log(`- ${OWNED}: deactivated (cannot log in). Re-run without --teardown to restore.`);
  }
  console.log("\nkitchen and kitchen-spices are seeder accounts and were left untouched.");
  process.exit(0);
}

const report = [];

for (const wanted of WANTED) {
  const actions = [];
  let user = await findUser(wanted.username);

  if (!user) {
    if (mode === "verify") { report.push({ ...wanted, state: "MISSING", actions: ["would create"] }); continue; }
    // Same effective permission set as the seeded "kitchen" manager: the KitchenManager
    // role grants the rest, attachments.manage is the only per-user row it carries.
    const created = await api("/api/factory/users", {
      token, method: "POST", expected: 201,
      body: {
        username: wanted.username,
        email: `${wanted.username}@maharaja.local`,
        fullName: "QA Kitchen Manager (unassigned)",
        password: PASSWORD,
        roleId: KITCHEN_MANAGER_ROLE_ID,
        permissions: ["attachments.manage"],
      },
    });
    user = created.data;
    actions.push("created via POST /api/factory/users");
  }

  if (user.role !== "KitchenManager") {
    if (mode === "verify") actions.push(`would change role ${user.role} -> KitchenManager`);
    else {
      await api(`/api/factory/users/${user.id}/role`, { token, method: "PUT", body: { roleId: KITCHEN_MANAGER_ROLE_ID }, expected: 200 });
      actions.push(`role ${user.role} -> KitchenManager via PUT /users/{id}/role`);
    }
  }

  if (!user.isActive) {
    if (mode === "verify") actions.push("would reactivate");
    else {
      await api(`/api/factory/users/${user.id}/status`, { token, method: "PUT", body: { isActive: true }, expected: 200 });
      actions.push("reactivated");
    }
  }

  const current = assignedLocationOf(wanted.username);
  if (current !== wanted.locationCode) {
    const target = wanted.locationCode ? `'${locations[wanted.locationCode]}'` : "NULL";
    if (mode === "verify") actions.push(`would set kitchen ${current ?? "NULL"} -> ${wanted.locationCode ?? "NULL"}`);
    else {
      // The one write the API cannot do — see the header comment.
      sql(`UPDATE "Users" SET "AssignedLocationId"=${target} WHERE "Username"='${wanted.username}'`);
      actions.push(`DIRECT DB WRITE: AssignedLocationId ${current ?? "NULL"} -> ${wanted.locationCode ?? "NULL"}`);
    }
  }

  report.push({ ...wanted, state: actions.length ? "CHANGED" : "already correct", actions });
}

console.log("Result\n------");
for (const row of report) {
  console.log(`${row.username.padEnd(20)} ${row.state}`);
  for (const action of row.actions) console.log(`${" ".repeat(22)}${action}`);
}

console.log("\nVerified by signing in as each account\n--------------------------------------");
let failures = 0;
for (const wanted of WANTED) {
  const { status, data } = await login(wanted.username);
  if (status !== 200) { console.log(`✗ ${wanted.username}: login failed (${status})`); failures += 1; continue; }
  const kitchen = data.kitchenLocationId
    ? Object.entries(locations).find(([, id]) => id === data.kitchenLocationId)?.[0] ?? data.kitchenLocationId
    : "NULL";
  const ok = data.role === "KitchenManager" && kitchen === (wanted.locationCode ?? "NULL");
  if (!ok) failures += 1;
  console.log(`${ok ? "✓" : "✗"} ${wanted.username.padEnd(20)} role=${data.role.padEnd(15)} kitchen=${kitchen.padEnd(15)} perms=${data.permissions.length}`);
}

console.log(failures ? `\n${failures} account(s) not as expected.` : "\nAll three accounts are ready.");
process.exit(failures ? 1 : 0);
