/**
 * The screens ask "can this user do X" with the codes below. The real API hands out its own codes
 * (`pos_users.manage`, `users.read`, ...), so `toScreenCodes` translates once, at sign-in.
 */
export function toScreenCodes(real: string[], hasBranch: boolean) {
  const has = (...codes: string[]) => codes.some((c) => real.includes(c));
  const codes = new Set<string>();
  if (has("pos_users.manage")) codes.add("admin.users");
  if (has("pos_audit.read")) codes.add("admin.audit");
  // ponytail: devices and integrations have no back-end permission yet; branch managers get them.
  if (has("pos_branches.read", "pos_branches.manage")) ["admin.branch", "admin.devices", "admin.integrations"].forEach((c) => codes.add(c));
  if (has("pos_approvals.grant")) codes.add("approval.grant");
  if (has("pos_menu.read", "pos_menu.manage")) codes.add("menu.read");
  if (has("pos_menu.manage")) codes.add("menu.manage");
  if (has("pos_menu.import")) codes.add("menu.import");
  if (has("pos_prices.manage")) codes.add("prices.manage");
  if (has("pos_settings.read", "pos_settings.manage")) codes.add("settings.read");
  if (has("pos_settings.manage")) codes.add("settings.manage");
  if (has("pos_orders.create")) codes.add("order.create");
  if (has("pos_orders.transfer")) codes.add("order.transfer");
  if (has("pos_orders.handover")) codes.add("order.handover");
  if (has("pos_printers.manage")) codes.add("kitchen.printers.manage");
  if (has("pos_print_queue.read")) codes.add("kitchen.queue.read");
  if (has("pos_kitchen.manage")) codes.add("kitchen.manage");
  if (has("pos_print.reprint")) codes.add("kitchen.reprint");
  if (has("users.read", "users.manage")) codes.add("admin.roles");
  // POS-E9: the stock codes come from POS-E9-BE (proposed in lib/stock-api.ts). Until the server sends them, a user
  // assigned to a branch reads its stock, records spoilage and counts; a manager who can approve, or a POS admin, approves.
  if (has("pos_stock.read") || hasBranch) codes.add("stock.read");
  if (has("pos_stock.spoilage") || hasBranch) codes.add("stock.spoilage");
  if (has("pos_stock.spoilage.approve", "pos_approvals.grant", "pos_users.manage")) codes.add("stock.spoilage.approve");
  if (has("pos_stock.count") || hasBranch) codes.add("stock.count");
  if (has("pos_stock.count.approve", "pos_approvals.grant", "pos_users.manage")) codes.add("stock.count.approve");
  // Anyone assigned to a branch may ask for a void or discount; the manager approval API enforces the decision.
  if (hasBranch) ["order.voidItem", "order.discount"].forEach((c) => codes.add(c));
  return [...codes];
}

/** The POS roles the back end seeds, with their fixed ids (PosAdmin cannot list roles, so they are known here). */
export const POS_ROLES = [
  { id: "11111111-0000-0000-0000-000000000005", name: "Cashier" },
  { id: "11111111-0000-0000-0000-000000000006", name: "OutletManager" },
  { id: "11111111-0000-0000-0000-000000000007", name: "PosAdmin" },
] as const;

/** A POS admin can never lose these, or nobody could fix a permission mistake. */
export const ADMIN_PROTECTED = ["pos_users.manage", "pos_audit.read", "pos_branches.manage"];
