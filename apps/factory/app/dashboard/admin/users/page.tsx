import { redirect } from "next/navigation";

export default function LegacyUsersAdminRoute() {
  redirect("/dashboard/admin/roles");
}
