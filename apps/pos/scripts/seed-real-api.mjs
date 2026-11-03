// Dev-only: creates the POS branch, outlets and demo staff in the real Maharaja API.
// Run: node apps/pos/scripts/seed-real-api.mjs   (API on http://localhost:5087, DatabaseSeed on)
// Safe to run twice: it skips whatever already exists.

const API = process.env.API_URL ?? "http://localhost:5087/api";
const ADMIN = { username: "branch-ops", password: process.env.ADMIN_PASSWORD ?? "P@ssw0rd!2026" };
const PASSWORD = "Maharaja@2026";
const PIN = "1234";

const OUTLETS = [
  { code: "MAIN", name: "Main POS" },
];
const STAFF = [
  { username: "pos.manager", fullName: "Mona Kamal", role: "OutletManager", outlets: OUTLETS.map((o) => o.code), pin: true },
  { username: "pos.cashier", fullName: "Omar Khaled", role: "Cashier", outlets: ["MAIN"] },
];

async function call(method, path, body, token) {
  const res = await fetch(`${API}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...(method !== "GET" ? { "idempotency-key": crypto.randomUUID() } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await res.text();
  const json = text ? JSON.parse(text) : null;
  if (!res.ok) throw new Error(`${method} ${path} -> ${res.status} ${text}`);
  return json;
}

const login = (u, p) => call("POST", "/identity/auth/login", { username: u, password: p });

// The General Manager role is deliberately kept out of POS permissions, so a PosAdmin does the POS setup.
const gm = await login(ADMIN.username, ADMIN.password);
const roleRows = await call("GET", "/identity/users/roles", undefined, gm.token);
const roles = Object.fromEntries(roleRows.map((r) => [r.name, r.id]));
for (const roleName of ["Cashier", "OutletManager"]) {
  const role = roleRows.find((row) => row.name === roleName);
  const permissions = [...new Set([...role.permissions, "pos_menu.read", "pos_settings.read"])];
  if (permissions.length !== role.permissions.length) {
    await call("PUT", `/identity/users/roles/${role.id}/permissions`, { permissions }, gm.token);
    console.info("order permissions granted", roleName);
  }
}
if (!(await call("GET", "/identity/users", undefined, gm.token)).some((u) => u.username === "pos.admin")) {
  await call("POST", "/identity/users", { username: "pos.admin", email: "pos.admin@maharaja.local", fullName: "POS Admin", password: PASSWORD, roleId: roles.PosAdmin }, gm.token);
  console.info("user created pos.admin");
}
const { token, id: adminId } = await login("pos.admin", PASSWORD);

let branches = await call("GET", "/pos/branches", undefined, token);
let branch = branches.find((row) => row.code === "MAIN");
if (!branch) {
  const [location] = await call("GET", "/factory/locations", undefined, token);
  branch = await call("POST", "/pos/branches", { locationId: location.id, code: "MAIN", name: "Maharaja Main Branch", address: "12 Nile Corniche, Cairo", phone: "+20 2 5555 0100", taxRegistrationNumber: "100-200-300" }, token);
  console.info("branch created", branch.code);
  branches = [...branches, branch];
}

const existing = await call("GET", `/pos/branches/${branch.id}/outlets`, undefined, token);
const outlets = Object.fromEntries(existing.map((o) => [o.code, o]));
for (const o of OUTLETS) {
  if (!outlets[o.code]) {
    outlets[o.code] = await call("POST", `/pos/branches/${branch.id}/outlets`, o, token);
    console.info("outlet created", o.code);
  }
}

// The menu, price and settings screens act on the selected outlet's branch, so the admin works every outlet too.
for (const o of Object.values(outlets)) await call("PUT", `/pos/outlets/${o.id}/users`, { userId: adminId, roleId: roles.PosAdmin }, token);

// PosAdmin cannot list identity users; POS users are the ones assigned to an outlet.
const allOutlets = (await Promise.all(branches.map((row) => call("GET", `/pos/branches/${row.id}/outlets`, undefined, token)))).flat();
const assigned = (await Promise.all(allOutlets.map(async (o) =>
  (await call("GET", `/pos/outlets/${o.id}/users`, undefined, token)).map((user) => ({ ...user, outletId: o.id, outletCode: o.code })),
))).flat();
const users = assigned.map((a) => ({ id: a.userId, username: a.username }));
for (const s of STAFF) {
  let user = users.find((u) => u.username === s.username);
  if (!user) {
    try {
      user = await call("POST", "/pos/users", { username: s.username, email: `${s.username}@maharaja.local`, fullName: s.fullName, password: PASSWORD, roleId: roles[s.role] }, token);
      console.info("user created", s.username);
    } catch (error) {
      if (!String(error).includes("ALREADY_EXISTS")) throw error;
      const existingUser = await login(s.username, PASSWORD);
      user = { id: existingUser.id, username: existingUser.username };
    }
  }
  const desiredOutletIds = s.outlets.map((code) => outlets[code].id);
  for (const old of assigned.filter((a) => a.userId === user.id && !desiredOutletIds.includes(a.outletId))) {
    await call("DELETE", `/pos/outlets/${old.outletId}/users/${user.id}`, undefined, token);
    console.info("outlet assignment removed", s.username, old.outletCode);
  }
  for (const code of s.outlets) {
    await call("PUT", `/pos/outlets/${outlets[code].id}/users`, { userId: user.id, roleId: roles[s.role] }, token);
  }
  if (s.pin) {
    const session = await login(s.username, PASSWORD);
    const mine = await call("GET", "/pos/session/outlets", undefined, session.token);
    const scoped = await call("POST", "/pos/session/outlet", { outletId: mine[0].outletId }, session.token);
    await call("PUT", "/pos/pin", { currentPassword: PASSWORD, pin: PIN }, scoped.token);
    console.info("pin set for", s.username);
  }
}
console.info("done. Sign in as pos.manager / pos.cashier (", PASSWORD, "), manager PIN", PIN, "; admin: pos.admin");
