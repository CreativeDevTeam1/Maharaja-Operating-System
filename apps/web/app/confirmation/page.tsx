import { cookies } from "next/headers";

import { ConfirmationScreen } from "@/components/confirmation-screen";
import { LANGUAGE_COOKIE, parseWebLanguage } from "@/lib/language";

export default async function ConfirmationPage() {
  const cookieStore = await cookies();
  const language = parseWebLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);

  return <ConfirmationScreen language={language} />;
}