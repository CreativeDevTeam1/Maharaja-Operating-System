"use client";

import Link from "next/link";
import { ChevronLeft, ClipboardX, XCircle } from "lucide-react";
import { PosNavbar } from "@/components/pos-navbar";
import { usePosTranslation } from "@/lib/use-pos-translation";

/*
 * POS-E10 (first part, phase 3 of the branch stock loop): cancelling a sent line or order, Cooked or
 * Not cooked, and the cancelled and wasted report. Free dishes, guests, employee meals and app
 * cancellations (10.3–10.6) come after payment.
 */
const STEPS = [
  { href: "/preview/waste/cancel", icon: XCircle, key: "cancel", states: ["loading", "empty", "error", "denied"] },
  { href: "/preview/waste/report", icon: ClipboardX, key: "report", states: ["loading", "empty", "error", "denied"] },
] as const;

export default function WasteHubPreview() {
  const { t } = usePosTranslation();

  return (
    <main className="min-h-screen bg-primary/[0.02] text-foreground">
      <PosNavbar appName={t("nav.waste")} />
      <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
        <Link href="/preview" className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
          <ChevronLeft className="size-4 rtl:rotate-180" /> {t("common.backToNewOrder")}
        </Link>
        <div className="mt-4">
          <h1 className="!text-lg !leading-normal font-semibold">{t("waste.hub.title")}</h1>
          <p className="text-sm text-muted-foreground">{t("waste.hub.subtitle")}</p>
          <p className="mt-1 text-xs text-muted-foreground">{t("waste.hub.flowNote")}</p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          {STEPS.map(({ href, icon: Icon, key }, index) => (
            <Link
              key={key}
              href={href}
              className="flex flex-col gap-4 rounded-xl border border-border/70 bg-card p-5 shadow-xs transition-[color,background-color,border-color,box-shadow,transform] duration-150 hover:border-primary active:scale-[0.99]"
            >
              <div className="flex items-center justify-between">
                <div className="flex size-9 items-center justify-center rounded-lg bg-primary/[0.08] text-primary">
                  <Icon className="size-4" />
                </div>
                <span className="text-xs font-medium text-muted-foreground">{t("menu.hub.step", { n: index + 1 })}</span>
              </div>
              <div>
                <h2 className="text-sm font-semibold">{t(`waste.hub.${key}`)}</h2>
                <p className="mt-1 text-xs text-muted-foreground">{t(`waste.hub.${key}Desc`)}</p>
              </div>
            </Link>
          ))}
        </div>

        {/* every screen's loading, empty, error and no-permission state, for the client to review */}
        <div className="mt-6 rounded-xl border border-border/70 bg-card p-5">
          <h2 className="text-sm font-semibold">{t("day.hub.statesTitle")}</h2>
          <p className="mt-1 text-xs text-muted-foreground">{t("day.hub.statesDesc")}</p>
          <div className="mt-3 space-y-2">
            {STEPS.map(({ href, key, states }) => (
              <div key={key} className="flex flex-wrap items-center gap-2">
                <span className="min-w-36 text-sm">{t(`waste.hub.${key}`)}</span>
                {states.map((state) => (
                  <Link key={state} href={`${href}?state=${state}`} className="rounded-lg border px-3 py-1.5 text-xs font-medium hover:border-primary">
                    {t(`day.hub.state.${state}`)}
                  </Link>
                ))}
              </div>
            ))}
          </div>
        </div>
      </div>
    </main>
  );
}
