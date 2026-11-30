import { cookies } from "next/headers";

import { OrderFlow } from "@/components/order-flow";
import { LANGUAGE_COOKIE, parseWebLanguage } from "@/lib/language";

export default async function HomePage() {
  const cookieStore = await cookies();
  const language = parseWebLanguage(cookieStore.get(LANGUAGE_COOKIE)?.value);

  return <OrderFlow language={language} />;
}
