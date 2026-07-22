import type { Metadata } from "next";
import { RoleManagementPage } from "@/features/admin-control/ui/role-management-page";

export const metadata: Metadata = {
  title: "Role Management — Maharaja Factory OS",
};

export default function RoleManagementRoute() {
  return <RoleManagementPage />;
}
