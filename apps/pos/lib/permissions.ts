import type { RoleId } from "./branch-api";

export const ROLE_IDS: RoleId[] = ["waiter", "cashier", "supervisor", "manager"];

/** Labels for the permission codes the branch server hands out. The server owns who has what. */
export const PERMISSIONS = [
  { code: "order.create", key: "roles.perm.createOrder", group: "roles.group.orders" },
  { code: "order.voidItem", key: "roles.perm.voidItem", group: "roles.group.orders" },
  { code: "order.discount", key: "roles.perm.discount", group: "roles.group.orders" },
  { code: "payment.take", key: "roles.perm.takePayment", group: "roles.group.payments" },
  { code: "payment.refund", key: "roles.perm.refund", group: "roles.group.payments" },
  { code: "payment.reprint", key: "roles.perm.reprint", group: "roles.group.payments" },
  { code: "cash.openDrawer", key: "roles.perm.openDrawer", group: "roles.group.cash" },
  { code: "cash.closeShift", key: "roles.perm.closeShift", group: "roles.group.cash" },
  { code: "admin.users", key: "roles.perm.manageUsers", group: "roles.group.admin" },
  { code: "admin.audit", key: "roles.perm.viewAudit", group: "roles.group.admin" },
  { code: "admin.devices", key: "roles.perm.devices", group: "roles.group.admin" },
  { code: "admin.integrations", key: "roles.perm.integrations", group: "roles.group.admin" },
] as const;

/** A manager can never lose these, or nobody could fix a permission mistake. */
export const MANAGER_PROTECTED = ["admin.users", "admin.audit"];
