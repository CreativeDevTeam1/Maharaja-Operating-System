import { cookies } from "next/headers";

import { CheckoutScreen } from "@/components/checkout-screen";
import { LANGUAGE_COOKIE, parseWebLanguage } from "@/lib/language";

export default async function CheckoutPage() {
  const cookieStore = await cookies();
  const language = parseWebLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);

  return <CheckoutScreen language={language} />;
}