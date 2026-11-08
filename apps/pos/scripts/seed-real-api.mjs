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

// E5: a floor that looks like a small restaurant, added once (positions are cells on the 12 x 8 grid)
const floor = await call("GET", "/pos/tables", undefined, admin.token);
if (!floor.sections.some((row) => row.nameEn === "Main hall")) {
  const layout = [
    { nameEn: "Main hall", nameAr: "الصالة الرئيسية", tables: [["1", 2, 0, 0], ["2", 2, 3, 0], ["3", 2, 6, 0], ["4", 4, 0, 3], ["5", 4, 3, 3], ["6", 4, 6, 3], ["7", 8, 0, 6], ["8", 6, 9, 0], ["9", 4, 9, 4]] },
    { nameEn: "Terrace", nameAr: "التراس", tables: [["T1", 2, 1, 1], ["T2", 2, 5, 1], ["T3", 2, 1, 5], ["T4", 2, 5, 5]] },
    { nameEn: "Family room", nameAr: "القاعة العائلية", tables: [["F1", 6, 1, 1], ["F2", 10, 1, 5]] },
  ];
  for (const [sortOrder, section] of layout.entries()) {
    const saved = await call("POST", "/pos/table-sections", { nameEn: section.nameEn, nameAr: section.nameAr, sortOrder }, admin.token);
    for (const [number, seats, positionX, positionY] of section.tables) {
      await call("POST", "/pos/tables", { sectionId: saved.id, number, seats, positionX, positionY }, admin.token);
    }
  }
  console.info("floor created: 3 sections, 15 tables");
}

console.info("done. Branch MAIN; sign in as pos.manager / pos.cashier (", PASSWORD, "), manager PIN", PIN, "; admin: pos.admin");
