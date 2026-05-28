import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { AUTH_SESSION_COOKIE } from "@maharaja/auth/server";

export default async function FactoryRootPage() {
  const cookieStore = await cookies();
  const hasSession = Boolean(cookieStore.get(AUTH_SESSION_COOKIE)?.value);

  redirect(hasSession ? "/dashboard" : "/login");
}
