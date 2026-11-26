import { cookies } from "next/headers";

import { MenuScreen } from "@/components/menu-screen";
import { LANGUAGE_COOKIE, parseWebLanguage } from "@/lib/language";

export default async function MenuPage() {
  const cookieStore = await cookies();
  const language = parseWebLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);

  return <MenuScreen language={language} />;
}