"use client";

import { Button } from "@maharaja/ui";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

export default function PosHome() {
  const { t } = usePosTranslation();
  return (
    <main className="min-h-screen bg-background text-foreground">
      <PosNavbar appName={t("landing.title")} />
      <div className="app-shell">
      <section className="workspace-panel">
        <p className="eyebrow">Maharaja</p>
        <h1>{t("landing.title")}</h1>
        <p className="summary">{t("landing.summary")}</p>
        <Button>{t("landing.start")}</Button>
      </section>
      </div>
    </main>
  );
}
