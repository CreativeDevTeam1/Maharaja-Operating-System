"use client";

import { useRouter } from "next/navigation";
import { Button } from "@maharaja/ui";
import { useSession } from "@maharaja/auth";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

/** Where cashiers pick the order type (dine-in / takeaway / delivery). */
const ORDER_ENTRY_PATH = "/preview";

export default function PosHome() {
  const { t } = usePosTranslation();
  const router = useRouter();
  const { status } = useSession();

  // Session is still being restored from storage — wait so we don't bounce a signed-in user to /login.
  const resolving = status !== "authenticated" && status !== "anonymous";

  const startCheckout = () => {
    if (status === "authenticated") {
      router.push(ORDER_ENTRY_PATH);
    } else {
      router.push(`/login?next=${encodeURIComponent(ORDER_ENTRY_PATH)}`);
    }
  };

  return (
    <main className="min-h-screen bg-background text-foreground">
      <PosNavbar appName={t("landing.title")} />
      <div className="app-shell">
      <section className="workspace-panel">
        <p className="eyebrow">Maharaja</p>
        <h1>{t("landing.title")}</h1>
        <p className="summary">{t("landing.summary")}</p>
        <Button onClick={startCheckout} disabled={resolving}>
          {t("landing.start")}
        </Button>
      </section>
      </div>
    </main>
  );
}
