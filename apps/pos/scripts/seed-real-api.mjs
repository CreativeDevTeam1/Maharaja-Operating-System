// Dev-only: creates one POS branch and its demo staff in the real Maharaja API.
// Run: API_URL=http://localhost:8080/api node apps/pos/scripts/seed-real-api.mjs

const API = process.env.API_URL ?? "http://localhost:5087/api";
const ADMIN = { username: "branch-ops", password: process.env.ADMIN_PASSWORD ?? "P@ssw0rd!2026" };
const PASSWORD = "Maharaja@2026";
const PIN = "1234";
const STAFF = [
  { username: "pos.manager", fullName: "Mona Kamal", role: "OutletManager", pin: true },
  { username: "pos.cashier", fullName: "Omar Khaled", role: "Cashier", pin: false },
];

async function call(method, path, body, token) {
  const response = await fetch(`${API}${path}`, {
    method,
    headers: { "content-type": "application/json", ...(token ? { authorization: `Bearer ${token}` } : {}), ...(method !== "GET" ? { "idempotency-key": crypto.randomUUID() } : {}) },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
  const text = await response.text();
  const json = text ? JSON.parse(text) : null;
  if (!response.ok) throw new Error(`${method} ${path} -> ${response.status} ${text}`);
  return json;
}

const login = (username, password) => call("POST", "/identity/auth/login", { username, password });
const gm = await login(ADMIN.username, ADMIN.password);
const roleRows = await call("GET", "/identity/users/roles", undefined, gm.token);
const roles = Object.fromEntries(roleRows.map((role) => [role.name, role.id]));

for (const roleName of ["Cashier", "OutletManager"]) {
  const role = roleRows.find((row) => row.name === roleName);
  const permissions = [...new Set([...role.permissions, "pos_menu.read", "pos_settings.read"])];
  if (permissions.length !== role.permissions.length) {
    await call("PUT", `/identity/users/roles/${role.id}/permissions`, { permissions }, gm.token);
  }
}

const identityUsers = await call("GET", "/identity/users", undefined, gm.token);
if (!identityUsers.some((user) => user.username === "pos.admin")) {
  await call("POST", "/identity/users", {
    username: "pos.admin",
    email: "pos.admin@maharaja.local",
    fullName: "POS Admin",
    password: PASSWORD,
    roleId: roles.PosAdmin,
    permissions: null,
  }, gm.token);
}

let admin = await login("pos.admin", PASSWORD);
const branches = await call("GET", "/pos/branches", undefined, admin.token);
let branch = branches.find((row) => row.code === "MAIN");
if (!branch) {
  const [location] = await call("GET", "/factory/locations", undefined, admin.token);
  branch = await call("POST", "/pos/branches", {
    locationId: location.id,
    code: "MAIN",
    name: "Maharaja Main Branch",
    address: "12 Nile Corniche, Cairo",
    phone: "+20 2 5555 0100",
    taxRegistrationNumber: "100-200-300",
  }, admin.token);
  console.info("branch created", branch.code);
  admin = await login("pos.admin", PASSWORD);
}

const existing = await call("GET", "/pos/users", undefined, admin.token);
for (const staff of STAFF) {
  const user = existing.find((row) => row.username === staff.username);
  if (!user) {
    await call("POST", "/pos/users", {
      username: staff.username,
      email: `${staff.username}@maharaja.local`,
      fullName: staff.fullName,
      password: PASSWORD,
      roleId: roles[staff.role],
    }, admin.token);
    console.info("user created", staff.username);
  } else if (user.roleId !== roles[staff.role]) {
    await call("PUT", `/pos/users/${user.userId}`, { roleId: roles[staff.role] }, admin.token);
  }

  if (staff.pin) {
    const session = await login(staff.username, PASSWORD);
    await call("PUT", "/pos/pin", { currentPassword: PASSWORD, pin: PIN }, session.token);
    console.info("pin set for", staff.username);
  }
}

const printers = await call("GET", "/pos/printers", undefined, admin.token);
let printer = printers.find((row) => row.name === "Development Kitchen Printer");
if (!printer) {
  printer = await call("POST", "/pos/printers", {
    name: "Development Kitchen Printer",
    address: "tcp://127.0.0.1:9100",
    isOnline: true,
    isActive: true,
  }, admin.token);
  console.info("printer created", printer.name);
}
const assignments = await call("GET", "/pos/printer-stations", undefined, admin.token);
for (const station of ["Cashier", "Kitchen", "Bar", "Pickup"]) {
  if (!assignments.some((row) => row.station === station)) {
    await call("PUT", "/pos/printer-stations", { station, printerId: printer.id }, admin.token);
  }
}

// E5: one dine-in area with 12 tables, added once (the API files tables under a section)
const floor = await call("GET", "/pos/tables", undefined, admin.token);
if (!floor.sections.some((row) => row.isActive)) {
  const area = await call("POST", "/pos/table-sections", { nameEn: "Dine-in", nameAr: "الصالة", sortOrder: 0 }, admin.token);
  const seats = [2, 4, 4, 6, 2, 4, 4, 2, 6, 4, 2, 4];
  for (const [i, n] of seats.entries()) {
    await call("POST", "/pos/tables", { sectionId: area.id, number: String(i + 1), seats: n, positionX: 0, positionY: 0 }, admin.token);
  }
  console.info("dine-in tables created: 12");
}

console.info("done. Branch MAIN; sign in as pos.manager / pos.cashier (", PASSWORD, "), manager PIN", PIN, "; admin: pos.admin");
